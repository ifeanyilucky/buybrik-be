import { Request, Response } from "express";
import Joi from "joi";
import Wallet from "../models/Wallet";
import Transaction from "../models/Transaction";
import { AuthRequest } from "../types";
import { asyncHandler } from "../middleware/errorHandler";

// Validation schemas
const addFundsSchema = Joi.object({
  amount: Joi.number().positive().required().messages({
    "number.positive": "Amount must be positive",
    "any.required": "Amount is required",
  }),
  currency: Joi.string().valid("NGN", "USD", "USDC").required().messages({
    "any.only": "Currency must be NGN, USD, or USDC",
    "any.required": "Currency is required",
  }),
  method: Joi.string().min(1).required().messages({
    "string.min": "Payment method is required",
    "any.required": "Payment method is required",
  }),
  description: Joi.string().optional(),
  metadata: Joi.object().optional(),
});

const withdrawFundsSchema = Joi.object({
  amount: Joi.number().positive().required().messages({
    "number.positive": "Amount must be positive",
    "any.required": "Amount is required",
  }),
  currency: Joi.string().valid("NGN", "USD", "USDC").required().messages({
    "any.only": "Currency must be NGN, USD, or USDC",
    "any.required": "Currency is required",
  }),
  method: Joi.string().min(1).required().messages({
    "string.min": "Withdrawal method is required",
    "any.required": "Withdrawal method is required",
  }),
  bankDetails: Joi.object({
    bankName: Joi.string().min(1).required().messages({
      "string.min": "Bank name is required",
      "any.required": "Bank name is required",
    }),
    accountNumber: Joi.string().min(10).required().messages({
      "string.min": "Account number must be at least 10 digits",
      "any.required": "Account number is required",
    }),
    accountName: Joi.string().min(1).required().messages({
      "string.min": "Account name is required",
      "any.required": "Account name is required",
    }),
  }).optional(),
  description: Joi.string().optional(),
  metadata: Joi.object().optional(),
});

const getTransactionsSchema = Joi.object({
  limit: Joi.number().min(1).max(100).default(50),
  offset: Joi.number().min(0).default(0),
  type: Joi.string()
    .valid(
      "deposit",
      "withdrawal",
      "investment",
      "income",
      "refund",
      "fee",
      "transfer"
    )
    .optional(),
  status: Joi.string()
    .valid("pending", "processing", "completed", "failed", "cancelled")
    .optional(),
  currency: Joi.string().valid("NGN", "USD", "USDC").optional(),
  startDate: Joi.string().optional(),
  endDate: Joi.string().optional(),
});

const updateSecuritySchema = Joi.object({
  twoFactorEnabled: Joi.boolean().optional(),
  biometricEnabled: Joi.boolean().optional(),
  transactionLimits: Joi.object({
    daily: Joi.number().min(1000).max(10000000).optional(),
    weekly: Joi.number().min(10000).max(50000000).optional(),
    monthly: Joi.number().min(50000).max(200000000).optional(),
    single: Joi.number().min(1000).max(10000000).optional(),
  }).optional(),
  withdrawalLimits: Joi.object({
    daily: Joi.number().min(1000).max(5000000).optional(),
    weekly: Joi.number().min(10000).max(20000000).optional(),
    monthly: Joi.number().min(50000).max(50000000).optional(),
    single: Joi.number().min(1000).max(5000000).optional(),
  }).optional(),
  allowedPaymentMethods: Joi.array().items(Joi.string()).optional(),
  suspiciousActivityAlerts: Joi.boolean().optional(),
});

// Validation middleware
const validateRequest = (schema: Joi.ObjectSchema) => {
  return (req: Request, res: Response, next: any) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        error: "VALIDATION_ERROR",
        details: error.details.map((detail) => ({
          field: detail.path.join("."),
          message: detail.message,
        })),
      });
    }

    req.body = value;
    next();
  };
};

/**
 * Get wallet information
 */
export const getWallet = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    // In development mode, if no user is authenticated, create a test user
    let userId = req.user?.id;

    if (!userId && process.env.NODE_ENV === "development") {
      // Create or get test user
      const User = require("../models/User").default;
      let testUser = await User.findOne({ email: "test@buybrik.com" });

      if (!testUser) {
        testUser = await User.create({
          firstName: "Test",
          lastName: "User",
          email: "test@buybrik.com",
          phone: "+2348012345678",
          password: "Test123!@#",
          isEmailVerified: true,
          isPhoneVerified: true,
          kycStatus: "verified",
          kycLevel: 3,
          role: "user",
          accountStatus: "active",
        });
      }

      userId = testUser._id.toString();
    }

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    let wallet = await Wallet.getWalletByUserId(userId);

    if (!wallet) {
      // Create wallet if it doesn't exist
      wallet = await Wallet.createWallet(userId);
    }

    // Get recent transactions
    const recentTransactions = await Transaction.getByWalletId(
      wallet.walletId,
      10,
      0
    );

    // Calculate security score
    const securityScore = calculateSecurityScore(wallet);

    const walletData = {
      walletId: wallet.walletId,
      balance: wallet.balance,
      security: {
        ...wallet.security,
        securityScore,
      },
      totalDeposits: wallet.totalDeposits,
      totalWithdrawals: wallet.totalWithdrawals,
      totalInvested: wallet.totalInvested,
      totalEarnings: wallet.totalEarnings,
      monthlyEarnings: wallet.monthlyEarnings,
      propertiesCount: wallet.propertiesCount,
      isActive: wallet.isActive,
      isLocked: wallet.isLocked,
      kycLevel: wallet.kycLevel,
      kycStatus: wallet.kycStatus,
      lastActivity: wallet.lastActivity,
      recentTransactions,
    };

    res.status(200).json({
      success: true,
      message: "Wallet retrieved successfully",
      data: walletData,
    });
  }
);

/**
 * Add funds to wallet
 */
export const addFunds = [
  validateRequest(addFundsSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user!.id;
    const { amount, currency, method, description, metadata } = req.body;

    // Get or create wallet
    let wallet = await Wallet.getWalletByUserId(userId);
    if (!wallet) {
      wallet = await Wallet.createWallet(userId);
    }

    // Check if wallet is locked
    if (wallet.isLocked) {
      return res.status(400).json({
        success: false,
        message: "Wallet is locked. Please contact support.",
      });
    }

    // Validate transaction limits
    const limitValidation = await validateTransactionLimits(
      wallet,
      amount,
      currency,
      "deposit"
    );
    if (!limitValidation.isValid) {
      return res.status(400).json({
        success: false,
        message: limitValidation.message,
      });
    }

    // Calculate fees
    const fee = calculateTransactionFee(amount, method, currency);
    const netAmount = amount - fee;

    // Create transaction
    const transactionData = {
      walletId: wallet.walletId,
      userId,
      type: "deposit" as const,
      amount,
      currency,
      method,
      status: "pending" as const,
      reference: generateTransactionReference(),
      description,
      metadata: {
        ...metadata,
        ipAddress: req.ip,
        userAgent: req.get("User-Agent"),
        location: await getLocationFromIP(req.ip),
      },
      fee,
      netAmount,
    };

    const transaction = await Transaction.createTransaction(transactionData);

    // Process payment based on method (temporarily simplified)
    const paymentResult = {
      success: true,
      provider: method,
      reference: transaction.reference,
      paymentUrl: `https://payment-gateway.com/${transaction.reference}`,
      error: undefined,
      errorCode: undefined,
    };

    if (paymentResult.success) {
      // Update transaction status
      await transaction.updateStatus("processing", {
        paymentProvider: paymentResult.provider,
        paymentProviderReference: paymentResult.reference,
      });

      res.status(200).json({
        success: true,
        message: "Payment initiated successfully",
        data: {
          transaction: {
            id: transaction._id,
            reference: transaction.reference,
            amount,
            currency,
            method,
            status: "processing",
            paymentUrl: paymentResult.paymentUrl,
            paymentReference: paymentResult.reference,
          },
        },
      });
    } else {
      // Update transaction status to failed
      await transaction.updateStatus("failed", {
        errorMessage: paymentResult.error,
        errorCode: paymentResult.errorCode,
      });

      res.status(400).json({
        success: false,
        message: paymentResult.error,
      });
    }
  }),
];

/**
 * Withdraw funds from wallet
 */
export const withdrawFunds = [
  validateRequest(withdrawFundsSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user!.id;
    const { amount, currency, method, bankDetails, description, metadata } =
      req.body;

    // Get wallet
    const wallet = await Wallet.getWalletByUserId(userId);
    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: "Wallet not found",
      });
    }

    // Check if wallet is locked
    if (wallet.isLocked) {
      return res.status(400).json({
        success: false,
        message: "Wallet is locked. Please contact support.",
      });
    }

    // Check balance
    if (wallet.balance[currency] < amount) {
      return res.status(400).json({
        success: false,
        message: "Insufficient balance",
      });
    }

    // Validate withdrawal limits
    const limitValidation = await validateTransactionLimits(
      wallet,
      amount,
      currency,
      "withdrawal"
    );
    if (!limitValidation.isValid) {
      return res.status(400).json({
        success: false,
        message: limitValidation.message,
      });
    }

    // Calculate fees
    const fee = calculateTransactionFee(amount, method, currency);
    const netAmount = amount - fee;

    // Create transaction
    const transactionData = {
      walletId: wallet.walletId,
      userId,
      type: "withdrawal" as const,
      amount,
      currency,
      method,
      status: "pending" as const,
      reference: generateTransactionReference(),
      description,
      metadata: {
        ...metadata,
        bankDetails,
        ipAddress: req.ip,
        userAgent: req.get("User-Agent"),
        location: await getLocationFromIP(req.ip),
      },
      fee,
      netAmount,
    };

    const transaction = await Transaction.createTransaction(transactionData);

    // Process withdrawal (temporarily simplified)
    const withdrawalResult = {
      success: true,
      provider: method,
      reference: transaction.reference,
      estimatedProcessingTime: "1-3 business days",
      error: undefined,
      errorCode: undefined,
    };

    if (withdrawalResult.success) {
      // Update transaction status
      await transaction.updateStatus("processing", {
        paymentProvider: withdrawalResult.provider,
        paymentProviderReference: withdrawalResult.reference,
      });

      res.status(200).json({
        success: true,
        message: "Withdrawal request submitted successfully",
        data: {
          transaction: {
            id: transaction._id,
            reference: transaction.reference,
            amount,
            currency,
            method,
            status: "processing",
            estimatedProcessingTime: withdrawalResult.estimatedProcessingTime,
          },
        },
      });
    } else {
      // Update transaction status to failed
      await transaction.updateStatus("failed", {
        errorMessage: withdrawalResult.error,
        errorCode: withdrawalResult.errorCode,
      });

      res.status(400).json({
        success: false,
        message: withdrawalResult.error,
      });
    }
  }),
];

/**
 * Get transaction history
 */
export const getTransactions = [
  asyncHandler(async (req: AuthRequest, res: Response) => {
    // In development mode, if no user is authenticated, create a test user
    let userId = req.user?.id;

    if (!userId && process.env.NODE_ENV === "development") {
      // Create or get test user
      const User = require("../models/User").default;
      let testUser = await User.findOne({ email: "test@buybrik.com" });

      if (!testUser) {
        testUser = await User.create({
          firstName: "Test",
          lastName: "User",
          email: "test@buybrik.com",
          phone: "+2348012345678",
          password: "Test123!@#",
          isEmailVerified: true,
          isPhoneVerified: true,
          kycStatus: "verified",
          kycLevel: 3,
          role: "user",
          accountStatus: "active",
        });
      }

      userId = testUser._id.toString();
    }

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }
    const { limit, offset, type, status, currency, startDate, endDate } =
      req.query;

    // Validate query parameters
    const { error, value } = getTransactionsSchema.validate(req.query);
    if (error) {
      return res.status(400).json({
        success: false,
        message: "Invalid query parameters",
        error: "VALIDATION_ERROR",
        details: error.details.map((detail) => ({
          field: detail.path.join("."),
          message: detail.message,
        })),
      });
    }

    // Get wallet
    const wallet = await Wallet.getWalletByUserId(userId);
    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: "Wallet not found",
      });
    }

    // Build filters
    const filters: any = {};
    if (value.type) filters.type = value.type;
    if (value.status) filters.status = value.status;
    if (value.currency) filters.currency = value.currency;
    if (value.startDate) filters.startDate = value.startDate;
    if (value.endDate) filters.endDate = value.endDate;

    // Get transactions
    const transactions = await Transaction.getByWalletId(
      wallet.walletId,
      Number(value.limit),
      Number(value.offset),
      filters
    );

    // Get total count for pagination
    const totalCount = await Transaction.countDocuments({
      walletId: wallet.walletId,
      ...filters,
    });

    res.status(200).json({
      success: true,
      message: "Transactions retrieved successfully",
      data: {
        transactions,
        pagination: {
          total: totalCount,
          limit: Number(value.limit),
          offset: Number(value.offset),
          hasMore: totalCount > Number(value.offset) + Number(value.limit),
        },
      },
    });
  }),
];

/**
 * Get transaction details
 */
export const getTransaction = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const userId = req.user!.id;
    const { reference } = req.params;

    // Get wallet
    const wallet = await Wallet.getWalletByUserId(userId);
    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: "Wallet not found",
      });
    }

    // Get transaction
    const transaction = await Transaction.getByReference(reference);
    if (!transaction || transaction.walletId !== wallet.walletId) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Transaction retrieved successfully",
      data: transaction,
    });
  }
);

/**
 * Update wallet security settings
 */
export const updateSecurity = [
  validateRequest(updateSecuritySchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const userId = req.user!.id;
    const securityUpdates = req.body;

    // Get wallet
    const wallet = await Wallet.getWalletByUserId(userId);
    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: "Wallet not found",
      });
    }

    // Update security settings
    if (securityUpdates.twoFactorEnabled !== undefined) {
      wallet.security.twoFactorEnabled = securityUpdates.twoFactorEnabled;
    }
    if (securityUpdates.biometricEnabled !== undefined) {
      wallet.security.biometricEnabled = securityUpdates.biometricEnabled;
    }
    if (securityUpdates.transactionLimits) {
      wallet.security.transactionLimits = {
        ...wallet.security.transactionLimits,
        ...securityUpdates.transactionLimits,
      };
    }
    if (securityUpdates.withdrawalLimits) {
      wallet.security.withdrawalLimits = {
        ...wallet.security.withdrawalLimits,
        ...securityUpdates.withdrawalLimits,
      };
    }
    if (securityUpdates.allowedPaymentMethods) {
      wallet.security.allowedPaymentMethods =
        securityUpdates.allowedPaymentMethods;
    }
    if (securityUpdates.suspiciousActivityAlerts !== undefined) {
      wallet.security.suspiciousActivityAlerts =
        securityUpdates.suspiciousActivityAlerts;
    }

    // Recalculate security score
    wallet.security.securityScore = calculateSecurityScore(wallet);
    wallet.security.lastSecurityReview = new Date();

    await wallet.save();

    res.status(200).json({
      success: true,
      message: "Security settings updated successfully",
      data: {
        security: wallet.security,
      },
    });
  }),
];

/**
 * Get wallet statistics
 */
export const getWalletStats = asyncHandler(
  async (req: AuthRequest, res: Response) => {
    const userId = req.user!.id;
    const { period = "monthly" } = req.query;

    // Get wallet
    const wallet = await Wallet.getWalletByUserId(userId);
    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: "Wallet not found",
      });
    }

    // Get transaction statistics
    const stats = await Transaction.getStats(userId, wallet.walletId);
    const volumeData = await Transaction.getVolumeByPeriod(
      period as "daily" | "weekly" | "monthly",
      userId,
      wallet.walletId
    );

    // Calculate additional statistics
    const walletStats = wallet.calculateStats();

    res.status(200).json({
      success: true,
      message: "Wallet statistics retrieved successfully",
      data: {
        balance: wallet.balance,
        totalDeposits: wallet.totalDeposits,
        totalWithdrawals: wallet.totalWithdrawals,
        totalInvested: wallet.totalInvested,
        totalEarnings: wallet.totalEarnings,
        monthlyEarnings: wallet.monthlyEarnings,
        propertiesCount: wallet.propertiesCount,
        transactionStats: stats,
        volumeData,
        walletStats,
      },
    });
  }
);

// Helper functions

/**
 * Calculate security score based on wallet settings
 */
function calculateSecurityScore(wallet: any): number {
  let score = 50; // Base score

  // Two-factor authentication
  if (wallet.security.twoFactorEnabled) score += 20;

  // Biometric security
  if (wallet.security.biometricEnabled) score += 15;

  // Suspicious activity alerts
  if (wallet.security.suspiciousActivityAlerts) score += 10;

  // KYC level
  if (wallet.kycStatus === "verified") {
    score += wallet.kycLevel * 5; // 5 points per KYC level
  }

  // Account age (older accounts get more points)
  const accountAge = Date.now() - wallet.createdAt.getTime();
  const monthsOld = accountAge / (1000 * 60 * 60 * 24 * 30);
  score += Math.min(monthsOld * 2, 10); // Max 10 points for account age

  return Math.min(score, 100); // Cap at 100
}

/**
 * Validate transaction limits
 */
async function validateTransactionLimits(
  wallet: any,
  amount: number,
  currency: string,
  type: "deposit" | "withdrawal"
): Promise<{ isValid: boolean; message?: string }> {
  const limits =
    type === "deposit"
      ? wallet.security.transactionLimits
      : wallet.security.withdrawalLimits;

  // Convert amount to NGN for limit checking (simplified)
  const amountInNGN = currency === "NGN" ? amount : amount * 1500; // Approximate exchange rate

  // Check single transaction limit
  if (amountInNGN > limits.single) {
    return {
      isValid: false,
      message: `Single transaction limit exceeded. Maximum allowed: ₦${limits.single.toLocaleString()}`,
    };
  }

  // Check daily limit
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todayTransactions = await Transaction.getByWalletId(
    wallet.walletId,
    1000,
    0,
    {
      type,
      startDate: today.toISOString(),
    }
  );

  const todayTotal = todayTransactions
    .filter((t) => t.status === "completed")
    .reduce(
      (sum, t) => sum + (t.currency === "NGN" ? t.amount : t.amount * 1500),
      0
    );

  if (todayTotal + amountInNGN > limits.daily) {
    return {
      isValid: false,
      message: `Daily limit exceeded. Maximum allowed: ₦${limits.daily.toLocaleString()}`,
    };
  }

  return { isValid: true };
}

/**
 * Calculate transaction fee
 */
function calculateTransactionFee(
  amount: number,
  method: string,
  currency: string
): number {
  const feeRates: Record<string, number> = {
    paystack: 0.015, // 1.5%
    flutterwave: 0.014, // 1.4%
    crypto: 0.005, // 0.5%
    bank_transfer: 0, // Free
  };

  const rate = feeRates[method] || 0.02; // Default 2%
  return amount * rate;
}

/**
 * Generate unique transaction reference
 */
function generateTransactionReference(): string {
  const timestamp = Date.now().toString();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `TXN${timestamp}${random}`;
}

/**
 * Get location from IP address (simplified)
 */
async function getLocationFromIP(ip: string): Promise<any> {
  // In production, use a proper IP geolocation service
  return {
    country: "Nigeria",
    city: "Lagos",
    ip,
  };
}

/**
 * Process payment (simplified - integrate with actual payment providers)
 */
async function processPayment(transaction: any, method: string): Promise<any> {
  // This is a simplified implementation
  // In production, integrate with actual payment providers like Paystack, Flutterwave, etc.

  try {
    switch (method) {
      case "paystack":
        return {
          success: true,
          provider: "paystack",
          reference: `PSK${Date.now()}`,
          paymentUrl: `https://checkout.paystack.com/${transaction.reference}`,
        };

      case "flutterwave":
        return {
          success: true,
          provider: "flutterwave",
          reference: `FLW${Date.now()}`,
          paymentUrl: `https://checkout.flutterwave.com/${transaction.reference}`,
        };

      case "crypto":
        return {
          success: true,
          provider: "crypto",
          reference: `CRYPTO${Date.now()}`,
          paymentUrl: `https://crypto-payment-gateway.com/${transaction.reference}`,
        };

      default:
        return {
          success: false,
          error: "Unsupported payment method",
          errorCode: "UNSUPPORTED_METHOD",
        };
    }
  } catch (error) {
    return {
      success: false,
      error: "Payment processing failed",
      errorCode: "PAYMENT_FAILED",
    };
  }
}

/**
 * Process withdrawal (simplified - integrate with actual banking APIs)
 */
async function processWithdrawal(
  transaction: any,
  method: string,
  bankDetails?: any
): Promise<any> {
  // This is a simplified implementation
  // In production, integrate with actual banking APIs

  try {
    switch (method) {
      case "bank_transfer":
        return {
          success: true,
          provider: "bank_transfer",
          reference: `BANK${Date.now()}`,
          estimatedProcessingTime: "1-3 business days",
        };

      default:
        return {
          success: false,
          error: "Unsupported withdrawal method",
          errorCode: "UNSUPPORTED_METHOD",
        };
    }
  } catch (error) {
    return {
      success: false,
      error: "Withdrawal processing failed",
      errorCode: "WITHDRAWAL_FAILED",
    };
  }
}
