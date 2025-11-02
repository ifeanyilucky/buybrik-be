import { Request, Response, NextFunction } from "express";
import { Document, Model } from "mongoose";

// User related types
export interface IUser extends Document {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  emailVerificationToken?: string;
  emailVerificationExpires?: Date;
  phoneVerificationToken?: string;
  phoneVerificationExpires?: Date;
  passwordResetToken?: string | null;
  passwordResetExpires?: Date | null;
  loginAttempts: number;
  lockUntil?: Date;
  lastLogin?: Date;
  isActive: boolean;
  profilePicture?: string;
  dateOfBirth?: Date;
  gender: "male" | "female" | "other" | "prefer-not-to-say";
  address?: {
    street?: string;
    city?: string;
    state?: string;
    country: string;
    postalCode?: string;
  };
  kycStatus: "pending" | "verified" | "rejected";
  kycLevel: number;
  kycDocuments?: Array<{
    type: string;
    name: string;
    url: string;
    uploadedAt: Date;
    status: "pending" | "approved" | "rejected";
    rejectionReason?: string;
    verifiedAt?: Date;
  }>;
  // Investment Profile
  investmentProfile?: {
    riskTolerance: "conservative" | "moderate" | "aggressive";
    investmentGoals: string[];
    investmentHorizon: "short_term" | "medium_term" | "long_term";
    monthlyInvestmentCapacity: number;
    totalInvestmentCapacity: number;
    preferredPropertyTypes: string[];
    preferredLocations: string[];
    minimumInvestmentAmount: number;
  };
  // Banking Details
  bankingDetails?: {
    bankName?: string;
    accountNumber?: string;
    accountName?: string;
    bankCode?: string;
    isVerified: boolean;
    verificationDate?: Date;
    bvn?: string;
    bvnVerified: boolean;
  };
  // Wallet & Financial Information
  wallet?: {
    balance: number;
    currency: "NGN" | "USD" | "USDC";
    totalInvested: number;
    totalEarnings: number;
    monthlyEarnings: number;
    propertiesCount: number;
  };
  // Security Settings
  securitySettings?: {
    twoFactorEnabled: boolean;
    twoFactorMethod: "sms" | "email" | "authenticator";
    biometricEnabled: boolean;
    loginNotifications: boolean;
    transactionNotifications: boolean;
    suspiciousActivityAlerts: boolean;
    lastPasswordChange?: Date;
    passwordChangeRequired: boolean;
  };
  // Enhanced Preferences
  preferences?: {
    notifications: {
      email: boolean;
      push: boolean;
      sms: boolean;
      investmentUpdates: boolean;
      marketUpdates: boolean;
      dividendNotifications: boolean;
      propertyListings: boolean;
      securityAlerts: boolean;
    };
    privacy: {
      profileVisibility: "public" | "private" | "friends";
      showInvestmentAmount: boolean;
      showPortfolioValue: boolean;
      allowContactByInvestors: boolean;
    };
    language: "en" | "yo" | "ig" | "ha";
    currency: "NGN" | "USD" | "USDC";
    timezone: string;
    dateFormat: "DD/MM/YYYY" | "MM/DD/YYYY" | "YYYY-MM-DD";
  };
  // Role and Permissions
  role: "user" | "admin" | "partner" | "moderator";
  permissions: string[];
  // Account Status and Verification
  accountStatus: "active" | "suspended" | "pending_verification" | "restricted";
  suspensionReason?: string;
  suspensionDate?: Date;
  suspensionExpiry?: Date;
  // Additional Profile Information
  occupation?: string;
  employer?: string;
  annualIncome?:
    | "under_500k"
    | "500k_1m"
    | "1m_5m"
    | "5m_10m"
    | "10m_25m"
    | "25m_50m"
    | "above_50m";
  sourceOfFunds?:
    | "salary"
    | "business"
    | "investment"
    | "inheritance"
    | "other";
  taxIdentificationNumber?: string;
  // Referral System
  referralCode?: string;
  referredBy?: any;
  referralCount: number;
  referralEarnings: number;
  fullName: string;
  isLocked: boolean;
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
  generateAuthToken(): string;
  generateRefreshToken(): string;
  incLoginAttempts(): Promise<void>;
  resetLoginAttempts(): Promise<void>;
}

// User Model interface with static methods
export interface IUserModel extends Model<IUser> {
  findByEmail(email: string): Promise<IUser | null>;
  findByPhone(phone: string): Promise<IUser | null>;
}

// OTP related types
export interface IOTP extends Document {
  email?: string;
  phone?: string;
  otp: string;
  type:
    | "email_verification"
    | "phone_verification"
    | "password_reset"
    | "login";
  isUsed: boolean;
  expiresAt: Date;
  attempts: number;
  maxAttempts: number;
  ipAddress?: string;
  userAgent?: string;
  isExpired(): boolean;
  canBeUsed(): boolean;
}

// OTP Model interface with static methods
export interface IOTPModel extends Model<IOTP> {
  generateOTP(): string;
  createEmailOTP(
    email: string,
    type?:
      | "email_verification"
      | "phone_verification"
      | "password_reset"
      | "login",
    ipAddress?: string | null,
    userAgent?: string | null
  ): Promise<IOTP>;
  createPhoneOTP(
    phone: string,
    type?:
      | "email_verification"
      | "phone_verification"
      | "password_reset"
      | "login",
    ipAddress?: string | null,
    userAgent?: string | null
  ): Promise<IOTP>;
  verifyOTP(
    email: string | null,
    phone: string | null,
    otp: string,
    type:
      | "email_verification"
      | "phone_verification"
      | "password_reset"
      | "login"
  ): Promise<{ isValid: boolean; message: string }>;
  canRequestOTP(
    email: string | null,
    phone: string | null,
    type:
      | "email_verification"
      | "phone_verification"
      | "password_reset"
      | "login"
  ): Promise<boolean>;
}

// Request types
export interface AuthRequest extends Request {
  user?: IUser;
}

// Response types
export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
  details?: any;
  field?: string;
  path?: string;
  stack?: string;
}

// Validation types
export interface ValidationError {
  field: string;
  message: string;
}

// Email types
export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
}

// JWT payload types
export interface JWTPayload {
  id: string;
  email: string;
  isEmailVerified: boolean;
}

export interface RefreshTokenPayload {
  id: string;
}

// Form data types
export interface SignupData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface OTPVerificationData {
  email: string;
  otp: string;
  type?:
    | "email_verification"
    | "phone_verification"
    | "password_reset"
    | "login";
}

export interface ResendOTPData {
  email: string;
  type:
    | "email_verification"
    | "phone_verification"
    | "password_reset"
    | "login";
}

export interface ForgotPasswordData {
  email: string;
}

export interface ResetPasswordData {
  token: string;
  password: string;
  confirmPassword: string;
}

// Middleware types
export interface AuthMiddleware {
  (req: AuthRequest, res: Response, next: NextFunction): void;
}

// Controller types
export interface ControllerFunction {
  (req: AuthRequest, res: Response): Promise<void>;
}

// Service types
export interface EmailServiceInterface {
  sendOTPEmail(email: string, otp: string, type: string): Promise<boolean>;
  sendPasswordResetEmail(email: string, resetToken: string): Promise<boolean>;
  testConnection(): Promise<boolean>;
}
