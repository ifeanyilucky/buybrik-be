import mongoose, { Schema, Document } from "mongoose";
import { z } from "zod";

// Zod schema for validation
export const TransactionSchema = z.object({
  walletId: z.string(),
  userId: z.string(),
  type: z.enum([
    "deposit",
    "withdrawal",
    "investment",
    "income",
    "refund",
    "fee",
    "transfer",
  ]),
  amount: z.number().positive(),
  currency: z.enum(["NGN", "USD", "USDC"]),
  method: z.string(),
  status: z.enum(["pending", "processing", "completed", "failed", "cancelled"]),
  reference: z.string(),
  description: z.string().optional(),
  metadata: z.record(z.any()).optional(),
  fee: z.number().default(0),
  netAmount: z.number(),
  exchangeRate: z.number().optional(),
  sourceCurrency: z.enum(["NGN", "USD", "USDC"]).optional(),
  destinationCurrency: z.enum(["NGN", "USD", "USDC"]).optional(),
  ipAddress: z.string().optional(),
  userAgent: z.string().optional(),
  location: z
    .object({
      country: z.string().optional(),
      city: z.string().optional(),
      ip: z.string().optional(),
    })
    .optional(),
  riskScore: z.number().min(0).max(100).default(0),
  flagged: z.boolean().default(false),
  flaggedReason: z.string().optional(),
  reviewedBy: z.string().optional(),
  reviewedAt: z.date().optional(),
  paymentProvider: z.string().optional(),
  paymentProviderReference: z.string().optional(),
  paymentProviderResponse: z.record(z.any()).optional(),
  webhookData: z.record(z.any()).optional(),
  retryCount: z.number().default(0),
  maxRetries: z.number().default(3),
  nextRetryAt: z.date().optional(),
  errorMessage: z.string().optional(),
  errorCode: z.string().optional(),
  stackTrace: z.string().optional(),
});

const transactionSchema = new Schema(
  {
    walletId: {
      type: String,
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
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
      index: true,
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
      index: true,
    },
    method: {
      type: String,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["pending", "processing", "completed", "failed", "cancelled"],
      default: "pending",
      index: true,
    },
    reference: {
      type: String,
      required: true,
      unique: true,
      index: true,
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
      index: true,
    },
    flaggedReason: String,
    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    reviewedAt: Date,
    paymentProvider: {
      type: String,
      index: true,
    },
    paymentProviderReference: {
      type: String,
      index: true,
    },
    paymentProviderResponse: Schema.Types.Mixed,
    webhookData: Schema.Types.Mixed,
    retryCount: {
      type: Number,
      default: 0,
    },
    maxRetries: {
      type: Number,
      default: 3,
    },
    nextRetryAt: Date,
    errorMessage: String,
    errorCode: String,
    stackTrace: String,
  },
  {
    timestamps: true,
  }
);

// Indexes for performance
transactionSchema.index({ createdAt: -1 });
transactionSchema.index({ userId: 1, createdAt: -1 });
transactionSchema.index({ walletId: 1, createdAt: -1 });
transactionSchema.index({ status: 1, createdAt: -1 });
transactionSchema.index({ type: 1, createdAt: -1 });
transactionSchema.index({ currency: 1, createdAt: -1 });
transactionSchema.index({ paymentProvider: 1, paymentProviderReference: 1 });
transactionSchema.index({ flagged: 1, createdAt: -1 });

// Instance methods
transactionSchema.methods = {
  /**
   * Update transaction status
   */
  async updateStatus(status: string, metadata?: any): Promise<void> {
    this.status = status as any;

    if (metadata) {
      this.metadata = { ...this.metadata, ...metadata };
    }

    if (status === "failed" && this.errorMessage) {
      this.retryCount += 1;
      if (this.retryCount < this.maxRetries) {
        this.nextRetryAt = new Date(
          Date.now() + Math.pow(2, this.retryCount) * 60000
        ); // Exponential backoff
      }
    }

    await this.save();
  },

  /**
   * Flag transaction for review
   */
  async flagForReview(reason: string): Promise<void> {
    this.flagged = true;
    this.flaggedReason = reason;
    await this.save();
  },

  /**
   * Mark transaction as reviewed
   */
  async markAsReviewed(reviewedBy: string): Promise<void> {
    this.reviewedBy = reviewedBy as any;
    this.reviewedAt = new Date();
    await this.save();
  },

  /**
   * Add payment provider response
   */
  async addPaymentProviderResponse(
    provider: string,
    reference: string,
    response: any
  ): Promise<void> {
    this.paymentProvider = provider;
    this.paymentProviderReference = reference;
    this.paymentProviderResponse = response;
    await this.save();
  },

  /**
   * Add webhook data
   */
  async addWebhookData(data: any): Promise<void> {
    this.webhookData = data;
    await this.save();
  },

  /**
   * Set error information
   */
  async setError(error: Error, code?: string): Promise<void> {
    this.errorMessage = error.message;
    this.errorCode = code;
    this.stackTrace = error.stack;
    await this.save();
  },
};

// Static methods
transactionSchema.statics = {
  /**
   * Create transaction
   */
  async createTransaction(data: any): Promise<any> {
    const transaction = new this(data);
    return await transaction.save();
  },

  /**
   * Get transaction by reference
   */
  async getByReference(reference: string): Promise<any> {
    return await this.findOne({ reference });
  },

  /**
   * Get transactions by wallet ID
   */
  async getByWalletId(
    walletId: string,
    limit = 50,
    offset = 0,
    filters?: any
  ): Promise<any[]> {
    const query: any = { walletId };

    if (filters) {
      if (filters.type) query.type = filters.type;
      if (filters.status) query.status = filters.status;
      if (filters.currency) query.currency = filters.currency;
      if (filters.startDate)
        query.createdAt = { $gte: new Date(filters.startDate) };
      if (filters.endDate) {
        if (query.createdAt) {
          query.createdAt.$lte = new Date(filters.endDate);
        } else {
          query.createdAt = { $lte: new Date(filters.endDate) };
        }
      }
    }

    return await this.find(query)
      .sort({ createdAt: -1 })
      .skip(offset)
      .limit(limit)
      .populate("userId", "firstName lastName email");
  },

  /**
   * Get transactions by user ID
   */
  async getByUserId(
    userId: string,
    limit = 50,
    offset = 0,
    filters?: any
  ): Promise<any[]> {
    const query: any = { userId };

    if (filters) {
      if (filters.type) query.type = filters.type;
      if (filters.status) query.status = filters.status;
      if (filters.currency) query.currency = filters.currency;
      if (filters.startDate)
        query.createdAt = { $gte: new Date(filters.startDate) };
      if (filters.endDate) {
        if (query.createdAt) {
          query.createdAt.$lte = new Date(filters.endDate);
        } else {
          query.createdAt = { $lte: new Date(filters.endDate) };
        }
      }
    }

    return await this.find(query)
      .sort({ createdAt: -1 })
      .skip(offset)
      .limit(limit);
  },

  /**
   * Get pending transactions that need retry
   */
  async getPendingRetries(): Promise<any[]> {
    return await this.find({
      status: "pending",
      retryCount: { $lt: 3 },
      $or: [
        { nextRetryAt: { $lte: new Date() } },
        { nextRetryAt: { $exists: false } },
      ],
    });
  },

  /**
   * Get flagged transactions
   */
  async getFlaggedTransactions(limit = 50, offset = 0): Promise<any[]> {
    return await this.find({ flagged: true })
      .sort({ createdAt: -1 })
      .skip(offset)
      .limit(limit)
      .populate("userId", "firstName lastName email");
  },

  /**
   * Get transaction statistics
   */
  async getStats(
    userId?: string,
    walletId?: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<any> {
    const match: any = {};

    if (userId) match.userId = userId;
    if (walletId) match.walletId = walletId;
    if (startDate || endDate) {
      match.createdAt = {};
      if (startDate) match.createdAt.$gte = startDate;
      if (endDate) match.createdAt.$lte = endDate;
    }

    const stats = await this.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            type: "$type",
            status: "$status",
            currency: "$currency",
          },
          count: { $sum: 1 },
          totalAmount: { $sum: "$amount" },
          totalNetAmount: { $sum: "$netAmount" },
          totalFees: { $sum: "$fee" },
        },
      },
    ]);

    return stats;
  },

  /**
   * Count documents with filters
   */
  async countDocuments(filters: any): Promise<number> {
    return await this.find(filters).countDocuments();
  },

  /**
   * Get transaction volume by period
   */
  async getVolumeByPeriod(
    period: "daily" | "weekly" | "monthly",
    userId?: string,
    walletId?: string
  ): Promise<any[]> {
    const match: any = { status: "completed" };
    if (userId) match.userId = userId;
    if (walletId) match.walletId = walletId;

    let dateFormat: string;
    let groupBy: any;

    switch (period) {
      case "daily":
        dateFormat = "%Y-%m-%d";
        groupBy = {
          year: { $year: "$createdAt" },
          month: { $month: "$createdAt" },
          day: { $dayOfMonth: "$createdAt" },
        };
        break;
      case "weekly":
        dateFormat = "%Y-%U";
        groupBy = {
          year: { $year: "$createdAt" },
          week: { $week: "$createdAt" },
        };
        break;
      case "monthly":
        dateFormat = "%Y-%m";
        groupBy = {
          year: { $year: "$createdAt" },
          month: { $month: "$createdAt" },
        };
        break;
    }

    return await this.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            ...groupBy,
            currency: "$currency",
            type: "$type",
          },
          count: { $sum: 1 },
          totalAmount: { $sum: "$amount" },
          totalNetAmount: { $sum: "$netAmount" },
          totalFees: { $sum: "$fee" },
        },
      },
      { $sort: { "_id.year": -1, "_id.month": -1, "_id.day": -1 } },
    ]);
  },
};

// Types
export interface ITransaction extends Document {
  walletId: string;
  userId: string;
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
  paymentProvider?: string;
  paymentProviderReference?: string;
  paymentProviderResponse?: any;
  webhookData?: any;
  retryCount: number;
  maxRetries: number;
  nextRetryAt?: Date;
  errorMessage?: string;
  errorCode?: string;
  stackTrace?: string;
  createdAt: Date;
  updatedAt: Date;

  // Instance methods
  updateStatus(status: string, metadata?: any): Promise<void>;
  flagForReview(reason: string): Promise<void>;
  markAsReviewed(reviewedBy: string): Promise<void>;
  addPaymentProviderResponse(
    provider: string,
    reference: string,
    response: any
  ): Promise<void>;
  addWebhookData(data: any): Promise<void>;
  setError(error: Error, code?: string): Promise<void>;
}

export interface ITransactionModel {
  createTransaction(data: any): Promise<ITransaction>;
  getByReference(reference: string): Promise<ITransaction | null>;
  getByWalletId(
    walletId: string,
    limit?: number,
    offset?: number,
    filters?: any
  ): Promise<ITransaction[]>;
  getByUserId(
    userId: string,
    limit?: number,
    offset?: number,
    filters?: any
  ): Promise<ITransaction[]>;
  getPendingRetries(): Promise<ITransaction[]>;
  getFlaggedTransactions(
    limit?: number,
    offset?: number
  ): Promise<ITransaction[]>;
  getStats(
    userId?: string,
    walletId?: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<any>;
  getVolumeByPeriod(
    period: "daily" | "weekly" | "monthly",
    userId?: string,
    walletId?: string
  ): Promise<any[]>;
  countDocuments(filters: any): Promise<number>;
}

const Transaction = mongoose.model<ITransaction, ITransactionModel>(
  "Transaction",
  transactionSchema
);

export default Transaction;
