import mongoose, { Schema, Document } from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { IUser, IUserModel } from "../types";

const userSchema = new Schema<IUser>(
  {
    firstName: {
      type: String,
      required: [true, "First name is required"],
      trim: true,
      maxlength: [50, "First name cannot exceed 50 characters"],
    },
    lastName: {
      type: String,
      required: [true, "Last name is required"],
      trim: true,
      maxlength: [50, "Last name cannot exceed 50 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        "Please enter a valid email address",
      ],
    },
    phone: {
      type: String,
      required: [true, "Phone number is required"],
      trim: true,
      match: [
        /^(\+234|0)[789][01]\d{8}$/,
        "Please enter a valid Nigerian phone number",
      ],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters long"],
      select: false, // Don't include password in queries by default
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    isPhoneVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationToken: String,
    emailVerificationExpires: Date,
    phoneVerificationToken: String,
    phoneVerificationExpires: Date,
    passwordResetToken: String,
    passwordResetExpires: Date,
    loginAttempts: {
      type: Number,
      default: 0,
    },
    lockUntil: Date,
    lastLogin: Date,
    isActive: {
      type: Boolean,
      default: true,
    },
    profilePicture: {
      type: String,
      default: null,
    },
    dateOfBirth: {
      type: Date,
      default: null,
    },
    gender: {
      type: String,
      enum: ["male", "female", "other", "prefer-not-to-say"],
      default: "prefer-not-to-say",
    },
    address: {
      street: String,
      city: String,
      state: String,
      country: {
        type: String,
        default: "Nigeria",
      },
      postalCode: String,
    },
    kycStatus: {
      type: String,
      enum: ["pending", "verified", "rejected"],
      default: "pending",
    },
    kycLevel: {
      type: Number,
      default: 1,
      min: 1,
      max: 3,
    },
    kycDocuments: [
      {
        type: {
          type: String,
          required: true,
          enum: [
            "national_id",
            "passport",
            "drivers_license",
            "utility_bill",
            "bank_statement",
            "payslip",
            "tax_document",
            "proof_of_address",
            "selfie",
            "signature",
          ],
        },
        name: {
          type: String,
          required: true,
        },
        url: {
          type: String,
          required: true,
        },
        uploadedAt: {
          type: Date,
          default: Date.now,
        },
        status: {
          type: String,
          enum: ["pending", "approved", "rejected"],
          default: "pending",
        },
        rejectionReason: String,
        verifiedAt: Date,
      },
    ],
    // Investment Profile
    investmentProfile: {
      riskTolerance: {
        type: String,
        enum: ["conservative", "moderate", "aggressive"],
        default: "moderate",
      },
      investmentGoals: [
        {
          type: String,
          enum: [
            "wealth_building",
            "income_generation",
            "diversification",
            "tax_benefits",
            "retirement",
          ],
        },
      ],
      investmentHorizon: {
        type: String,
        enum: ["short_term", "medium_term", "long_term"],
        default: "medium_term",
      },
      monthlyInvestmentCapacity: {
        type: Number,
        default: 0,
      },
      totalInvestmentCapacity: {
        type: Number,
        default: 0,
      },
      preferredPropertyTypes: [
        {
          type: String,
          enum: [
            "residential",
            "commercial",
            "industrial",
            "land",
            "mixed_use",
          ],
        },
      ],
      preferredLocations: [String],
      minimumInvestmentAmount: {
        type: Number,
        default: 50000, // ₦50,000 minimum
      },
    },
    // Banking Details
    bankingDetails: {
      bankName: String,
      accountNumber: String,
      accountName: String,
      bankCode: String,
      isVerified: {
        type: Boolean,
        default: false,
      },
      verificationDate: Date,
      bvn: {
        type: String,
        match: [/^\d{11}$/, "BVN must be exactly 11 digits"],
      },
      bvnVerified: {
        type: Boolean,
        default: false,
      },
    },
    // Wallet & Financial Information
    wallet: {
      balance: {
        type: Number,
        default: 0,
      },
      currency: {
        type: String,
        default: "NGN",
        enum: ["NGN", "USD", "USDC"],
      },
      totalInvested: {
        type: Number,
        default: 0,
      },
      totalEarnings: {
        type: Number,
        default: 0,
      },
      monthlyEarnings: {
        type: Number,
        default: 0,
      },
      propertiesCount: {
        type: Number,
        default: 0,
      },
    },
    // Security Settings
    securitySettings: {
      twoFactorEnabled: {
        type: Boolean,
        default: false,
      },
      twoFactorMethod: {
        type: String,
        enum: ["sms", "email", "authenticator"],
        default: "sms",
      },
      biometricEnabled: {
        type: Boolean,
        default: false,
      },
      loginNotifications: {
        type: Boolean,
        default: true,
      },
      transactionNotifications: {
        type: Boolean,
        default: true,
      },
      suspiciousActivityAlerts: {
        type: Boolean,
        default: true,
      },
      lastPasswordChange: Date,
      passwordChangeRequired: {
        type: Boolean,
        default: false,
      },
    },
    // Enhanced Preferences
    preferences: {
      notifications: {
        email: {
          type: Boolean,
          default: true,
        },
        push: {
          type: Boolean,
          default: true,
        },
        sms: {
          type: Boolean,
          default: false,
        },
        investmentUpdates: {
          type: Boolean,
          default: true,
        },
        marketUpdates: {
          type: Boolean,
          default: true,
        },
        dividendNotifications: {
          type: Boolean,
          default: true,
        },
        propertyListings: {
          type: Boolean,
          default: true,
        },
        securityAlerts: {
          type: Boolean,
          default: true,
        },
      },
      privacy: {
        profileVisibility: {
          type: String,
          enum: ["public", "private", "friends"],
          default: "public",
        },
        showInvestmentAmount: {
          type: Boolean,
          default: false,
        },
        showPortfolioValue: {
          type: Boolean,
          default: true,
        },
        allowContactByInvestors: {
          type: Boolean,
          default: false,
        },
      },
      language: {
        type: String,
        default: "en",
        enum: ["en", "yo", "ig", "ha"],
      },
      currency: {
        type: String,
        default: "NGN",
        enum: ["NGN", "USD", "USDC"],
      },
      timezone: {
        type: String,
        default: "Africa/Lagos",
      },
      dateFormat: {
        type: String,
        default: "DD/MM/YYYY",
        enum: ["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"],
      },
    },
    // Role and Permissions
    role: {
      type: String,
      enum: ["user", "admin", "partner", "moderator"],
      default: "user",
    },
    permissions: [
      {
        type: String,
        enum: [
          "view_properties",
          "invest_in_properties",
          "manage_portfolio",
          "view_analytics",
          "manage_users",
          "manage_properties",
          "manage_transactions",
          "view_reports",
          "manage_kyc",
          "manage_compliance",
        ],
      },
    ],
    // Account Status and Verification
    accountStatus: {
      type: String,
      enum: ["active", "suspended", "pending_verification", "restricted"],
      default: "pending_verification",
    },
    suspensionReason: String,
    suspensionDate: Date,
    suspensionExpiry: Date,
    // Additional Profile Information
    occupation: String,
    employer: String,
    annualIncome: {
      type: String,
      enum: [
        "under_500k",
        "500k_1m",
        "1m_5m",
        "5m_10m",
        "10m_25m",
        "25m_50m",
        "above_50m",
      ],
    },
    sourceOfFunds: {
      type: String,
      enum: ["salary", "business", "investment", "inheritance", "other"],
    },
    taxIdentificationNumber: String,
    // Referral System
    referralCode: {
      type: String,
      unique: true,
      sparse: true,
    },
    referredBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    referralCount: {
      type: Number,
      default: 0,
    },
    referralEarnings: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Virtual for full name
userSchema.virtual("fullName").get(function (this: IUser) {
  return `${this.firstName} ${this.lastName}`;
});

// Virtual for account lock status
userSchema.virtual("isLocked").get(function (this: IUser) {
  return !!(this.lockUntil && this.lockUntil > new Date());
});

// Index for better query performance
userSchema.index({ phone: 1 });
userSchema.index({ createdAt: -1 });

// Pre-save middleware to hash password
userSchema.pre("save", async function (this: IUser, next) {
  if (!this.isModified("password")) return next();

  try {
    const salt = await bcrypt.genSalt(
      parseInt(process.env.BCRYPT_ROUNDS || "12")
    );
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error as Error);
  }
});

// Instance method to compare password
userSchema.methods.comparePassword = async function (
  this: IUser,
  candidatePassword: string
): Promise<boolean> {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Instance method to generate JWT token
userSchema.methods.generateAuthToken = function (this: IUser): string {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error("JWT_SECRET is not defined in environment variables");
  }

  const payload = {
    id: this._id,
    email: this.email,
    isEmailVerified: this.isEmailVerified,
  };

  return jwt.sign(payload, jwtSecret, {
    expiresIn: process.env.JWT_EXPIRE || "7d",
  } as jwt.SignOptions);
};

// Instance method to generate refresh token
userSchema.methods.generateRefreshToken = function (this: IUser): string {
  const jwtRefreshSecret = process.env.JWT_REFRESH_SECRET;
  if (!jwtRefreshSecret) {
    throw new Error(
      "JWT_REFRESH_SECRET is not defined in environment variables"
    );
  }

  const payload = { id: this._id };

  return jwt.sign(payload, jwtRefreshSecret, {
    expiresIn: process.env.JWT_REFRESH_EXPIRE || "30d",
  } as jwt.SignOptions);
};

// Instance method to increment login attempts
userSchema.methods.incLoginAttempts = async function (
  this: IUser
): Promise<void> {
  // If we have a previous lock that has expired, restart at 1
  if (this.lockUntil && this.lockUntil < new Date()) {
    await this.updateOne({
      $unset: { lockUntil: 1 },
      $set: { loginAttempts: 1 },
    });
    return;
  }

  const updates: any = { $inc: { loginAttempts: 1 } };

  // Lock account after 5 failed attempts for 2 hours
  if (this.loginAttempts + 1 >= 5 && !this.isLocked) {
    updates.$set = { lockUntil: new Date(Date.now() + 2 * 60 * 60 * 1000) };
  }

  await this.updateOne(updates);
};

// Instance method to reset login attempts
userSchema.methods.resetLoginAttempts = async function (
  this: IUser
): Promise<void> {
  await this.updateOne({
    $unset: { loginAttempts: 1, lockUntil: 1 },
    $set: { lastLogin: new Date() },
  });
};

// Static method to find user by email
userSchema.statics.findByEmail = function (email: string) {
  return this.findOne({ email: email.toLowerCase() });
};

// Static method to find user by phone
userSchema.statics.findByPhone = function (phone: string) {
  return this.findOne({ phone });
};

export default mongoose.model<IUser, IUserModel>("User", userSchema);
