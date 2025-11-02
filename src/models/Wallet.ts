import mongoose, { Schema, Document } from "mongoose";

// Validation schemas are now handled in controllers using Joi

// Mongoose schemas
const walletTransactionSchema = new Schema(
  {
    type: {
      type: String,
      enum: [
        "deposit",
        "withdrawal",
        "investment",
        "income",
        "refund",
        "fee",
        "transfer",
      ],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      enum: ["NGN", "USD", "USDC"],
      required: true,
    },
    method: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "processing", "completed", "failed", "cancelled"],
      default: "pending",
    },
    reference: {
      type: String,
      required: true,
      unique: true,
    },
    description: String,
    metadata: Schema.Types.Mixed,
    fee: {
      type: Number,
      default: 0,
      min: 0,
    },
    netAmount: {
      type: Number,
      required: true,
    },
    exchangeRate: Number,
    sourceCurrency: {
      type: String,
      enum: ["NGN", "USD", "USDC"],
    },
    destinationCurrency: {
      type: String,
      enum: ["NGN", "USD", "USDC"],
    },
    ipAddress: String,
    userAgent: String,
    location: {
      country: String,
      city: String,
      ip: String,
    },
    riskScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    flagged: {
      type: Boolean,
      default: false,
    },
    flaggedReason: String,
    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    reviewedAt: Date,
  },
  {
    timestamps: true,
  }
);

const walletSecuritySchema = new Schema({
  twoFactorEnabled: {
    type: Boolean,
    default: false,
  },
  biometricEnabled: {
    type: Boolean,
    default: false,
  },
  transactionLimits: {
    daily: {
      type: Number,
      default: 500000, // 500K NGN
    },
    weekly: {
      type: Number,
      default: 2000000, // 2M NGN
    },
    monthly: {
      type: Number,
      default: 5000000, // 5M NGN
    },
    single: {
      type: Number,
      default: 1000000, // 1M NGN
    },
  },
  withdrawalLimits: {
    daily: {
      type: Number,
      default: 200000, // 200K NGN
    },
    weekly: {
      type: Number,
      default: 1000000, // 1M NGN
    },
    monthly: {
      type: Number,
      default: 2000000, // 2M NGN
    },
    single: {
      type: Number,
      default: 500000, // 500K NGN
    },
  },
  allowedPaymentMethods: {
    type: [String],
    default: ["paystack", "flutterwave", "bank_transfer"],
  },
  blockedCountries: {
    type: [String],
    default: [],
  },
  suspiciousActivityAlerts: {
    type: Boolean,
    default: true,
  },
  lastSecurityReview: Date,
  securityScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 50,
  },
});

const walletBalanceSchema = new Schema({
  NGN: {
    type: Number,
    default: 0,
    min: 0,
  },
  USD: {
    type: Number,
    default: 0,
    min: 0,
  },
  USDC: {
    type: Number,
    default: 0,
    min: 0,
  },
  lastUpdated: {
    type: Date,
    default: Date.now,
  },
});

const walletSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    walletId: {
      type: String,
      required: true,
      unique: true,
    },
    balance: {
      type: walletBalanceSchema,
      default: () => ({}),
    },
    security: {
      type: walletSecuritySchema,
      default: () => ({}),
    },
    transactions: [walletTransactionSchema],
    totalDeposits: {
      NGN: { type: Number, default: 0 },
      USD: { type: Number, default: 0 },
      USDC: { type: Number, default: 0 },
    },
    totalWithdrawals: {
      NGN: { type: Number, default: 0 },
      USD: { type: Number, default: 0 },
      USDC: { type: Number, default: 0 },
    },
    totalInvested: {
      NGN: { type: Number, default: 0 },
      USD: { type: Number, default: 0 },
      USDC: { type: Number, default: 0 },
    },
    totalEarnings: {
      NGN: { type: Number, default: 0 },
      USD: { type: Number, default: 0 },
      USDC: { type: Number, default: 0 },
    },
    monthlyEarnings: {
      NGN: { type: Number, default: 0 },
      USD: { type: Number, default: 0 },
      USDC: { type: Number, default: 0 },
    },
    propertiesCount: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isLocked: {
      type: Boolean,
      default: false,
    },
    lockReason: String,
    lockedAt: Date,
    lockedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    lastActivity: {
      type: Date,
      default: Date.now,
    },
    kycLevel: {
      type: Number,
      default: 1,
    },
    kycStatus: {
      type: String,
      enum: ["pending", "verified", "rejected"],
      default: "pending",
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for performance
walletSchema.index({ userId: 1 });
walletSchema.index({ walletId: 1 });
walletSchema.index({ "transactions.reference": 1 });
walletSchema.index({ "transactions.createdAt": -1 });
walletSchema.index({ "transactions.status": 1 });
walletSchema.index({ isActive: 1, isLocked: 1 });

// Instance methods
walletSchema.methods = {
  /**
   * Add funds to wallet
   */
  async addFunds(
    amount: number,
    currency: "NGN" | "USD" | "USDC",
    method: string,
    metadata?: any
  ): Promise<any> {
    if (this.isLocked) {
      throw new Error("Wallet is locked");
    }

    const transaction = {
      type: "deposit" as const,
      amount,
      currency,
      method,
      status: "pending" as const,
      reference: this.generateReference(),
      netAmount: amount,
      metadata,
      createdAt: new Date(),
    };

    this.transactions.push(transaction);
    this.lastActivity = new Date();

    await this.save();
    return transaction;
  },

  /**
   * Withdraw funds from wallet
   */
  async withdrawFunds(
    amount: number,
    currency: "NGN" | "USD" | "USDC",
    method: string,
    metadata?: any
  ): Promise<any> {
    if (this.isLocked) {
      throw new Error("Wallet is locked");
    }

    if (this.balance[currency] < amount) {
      throw new Error("Insufficient balance");
    }

    const transaction = {
      type: "withdrawal" as const,
      amount,
      currency,
      method,
      status: "pending" as const,
      reference: this.generateReference(),
      netAmount: amount,
      metadata,
      createdAt: new Date(),
    };

    this.transactions.push(transaction);
    this.lastActivity = new Date();

    await this.save();
    return transaction;
  },

  /**
   * Update transaction status
   */
  async updateTransactionStatus(
    reference: string,
    status: string,
    metadata?: any
  ): Promise<any> {
    const transaction = this.transactions.find(
      (t) => t.reference === reference
    );
    if (!transaction) {
      throw new Error("Transaction not found");
    }

    const oldStatus = transaction.status;
    transaction.status = status as any;

    if (metadata) {
      transaction.metadata = { ...transaction.metadata, ...metadata };
    }

    // Update balance if transaction is completed
    if (status === "completed" && oldStatus !== "completed") {
      if (transaction.type === "deposit") {
        this.balance[transaction.currency] += transaction.netAmount;
        this.totalDeposits[transaction.currency] += transaction.amount;
      } else if (transaction.type === "withdrawal") {
        this.balance[transaction.currency] -= transaction.netAmount;
        this.totalWithdrawals[transaction.currency] += transaction.amount;
      }
    }

    this.lastActivity = new Date();
    await this.save();
    return transaction;
  },

  /**
   * Generate unique transaction reference
   */
  generateReference(): string {
    const timestamp = Date.now().toString();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `TXN${timestamp}${random}`;
  },

  /**
   * Get transaction history
   */
  getTransactionHistory(limit = 50, offset = 0, filters?: any): any[] {
    let transactions = this.transactions;

    if (filters) {
      if (filters.type) {
        transactions = transactions.filter((t) => t.type === filters.type);
      }
      if (filters.status) {
        transactions = transactions.filter((t) => t.status === filters.status);
      }
      if (filters.currency) {
        transactions = transactions.filter(
          (t) => t.currency === filters.currency
        );
      }
      if (filters.startDate) {
        transactions = transactions.filter(
          (t) => t.createdAt >= new Date(filters.startDate)
        );
      }
      if (filters.endDate) {
        transactions = transactions.filter(
          (t) => t.createdAt <= new Date(filters.endDate)
        );
      }
    }

    return transactions
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .slice(offset, offset + limit);
  },

  /**
   * Calculate wallet statistics
   */
  calculateStats(): any {
    const completedTransactions = this.transactions.filter(
      (t) => t.status === "completed"
    );

    const stats = {
      totalTransactions: this.transactions.length,
      completedTransactions: completedTransactions.length,
      pendingTransactions: this.transactions.filter(
        (t) => t.status === "pending"
      ).length,
      totalVolume: {
        NGN: 0,
        USD: 0,
        USDC: 0,
      },
      monthlyVolume: {
        NGN: 0,
        USD: 0,
        USDC: 0,
      },
    };

    completedTransactions.forEach((t) => {
      stats.totalVolume[t.currency] += t.amount;

      const transactionDate = new Date(t.createdAt);
      const currentDate = new Date();
      if (
        transactionDate.getMonth() === currentDate.getMonth() &&
        transactionDate.getFullYear() === currentDate.getFullYear()
      ) {
        stats.monthlyVolume[t.currency] += t.amount;
      }
    });

    return stats;
  },

  /**
   * Lock wallet
   */
  async lockWallet(reason: string, lockedBy?: string): Promise<void> {
    this.isLocked = true;
    this.lockReason = reason;
    this.lockedAt = new Date();
    if (lockedBy) {
      this.lockedBy = lockedBy as any;
    }
    await this.save();
  },

  /**
   * Unlock wallet
   */
  async unlockWallet(): Promise<void> {
    this.isLocked = false;
    this.lockReason = undefined;
    this.lockedAt = undefined;
    this.lockedBy = undefined;
    await this.save();
  },
};

// Static methods
walletSchema.statics = {
  /**
   * Create wallet for user
   */
  async createWallet(userId: string): Promise<any> {
    const walletId = `WAL${Date.now()}${Math.random()
      .toString(36)
      .substring(2, 8)
      .toUpperCase()}`;

    const wallet = new this({
      userId,
      walletId,
    });

    return await wallet.save();
  },

  /**
   * Get wallet by user ID
   */
  async getWalletByUserId(userId: string): Promise<any> {
    return await this.findOne({ userId, isActive: true });
  },

  /**
   * Get wallet by wallet ID
   */
  async getWalletByWalletId(walletId: string): Promise<any> {
    return await this.findOne({ walletId, isActive: true });
  },

  /**
   * Get transaction by reference
   */
  async getTransactionByReference(reference: string): Promise<any> {
    return await this.findOne({ "transactions.reference": reference });
  },
};

// Pre-save middleware
walletSchema.pre("save", function (next) {
  this.lastActivity = new Date();
  next();
});

// Types
export interface IWalletTransaction {
  type:
    | "deposit"
    | "withdrawal"
    | "investment"
    | "income"
    | "refund"
    | "fee"
    | "transfer";
  amount: number;
  currency: "NGN" | "USD" | "USDC";
  method: string;
  status: "pending" | "processing" | "completed" | "failed" | "cancelled";
  reference: string;
  description?: string;
  metadata?: any;
  fee: number;
  netAmount: number;
  exchangeRate?: number;
  sourceCurrency?: "NGN" | "USD" | "USDC";
  destinationCurrency?: "NGN" | "USD" | "USDC";
  ipAddress?: string;
  userAgent?: string;
  location?: {
    country?: string;
    city?: string;
    ip?: string;
  };
  riskScore: number;
  flagged: boolean;
  flaggedReason?: string;
  reviewedBy?: string;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface IWalletSecurity {
  twoFactorEnabled: boolean;
  biometricEnabled: boolean;
  transactionLimits: {
    daily: number;
    weekly: number;
    monthly: number;
    single: number;
  };
  withdrawalLimits: {
    daily: number;
    weekly: number;
    monthly: number;
    single: number;
  };
  allowedPaymentMethods: string[];
  blockedCountries: string[];
  suspiciousActivityAlerts: boolean;
  lastSecurityReview?: Date;
  securityScore: number;
}

export interface IWalletBalance {
  NGN: number;
  USD: number;
  USDC: number;
  lastUpdated: Date;
}

export interface IWallet extends Document {
  userId: string;
  walletId: string;
  balance: IWalletBalance;
  security: IWalletSecurity;
  transactions: IWalletTransaction[];
  totalDeposits: {
    NGN: number;
    USD: number;
    USDC: number;
  };
  totalWithdrawals: {
    NGN: number;
    USD: number;
    USDC: number;
  };
  totalInvested: {
    NGN: number;
    USD: number;
    USDC: number;
  };
  totalEarnings: {
    NGN: number;
    USD: number;
    USDC: number;
  };
  monthlyEarnings: {
    NGN: number;
    USD: number;
    USDC: number;
  };
  propertiesCount: number;
  isActive: boolean;
  isLocked: boolean;
  lockReason?: string;
  lockedAt?: Date;
  lockedBy?: string;
  lastActivity: Date;
  kycLevel: number;
  kycStatus: "pending" | "verified" | "rejected";
  createdAt: Date;
  updatedAt: Date;

  // Instance methods
  addFunds(
    amount: number,
    currency: "NGN" | "USD" | "USDC",
    method: string,
    metadata?: any
  ): Promise<any>;
  withdrawFunds(
    amount: number,
    currency: "NGN" | "USD" | "USDC",
    method: string,
    metadata?: any
  ): Promise<any>;
  updateTransactionStatus(
    reference: string,
    status: string,
    metadata?: any
  ): Promise<any>;
  generateReference(): string;
  getTransactionHistory(limit?: number, offset?: number, filters?: any): any[];
  calculateStats(): any;
  lockWallet(reason: string, lockedBy?: string): Promise<void>;
  unlockWallet(): Promise<void>;
}

export interface IWalletModel {
  createWallet(userId: string): Promise<IWallet>;
  getWalletByUserId(userId: string): Promise<IWallet | null>;
  getWalletByWalletId(walletId: string): Promise<IWallet | null>;
  getTransactionByReference(reference: string): Promise<IWallet | null>;
}

const Wallet = mongoose.model<IWallet, IWalletModel>("Wallet", walletSchema);

export default Wallet;
