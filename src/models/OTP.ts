import mongoose, { Schema } from "mongoose";
import crypto from "crypto";
import { IOTP, IOTPModel } from "../types";

const otpSchema = new Schema<IOTP>(
  {
    email: {
      type: String,
      required: function (this: IOTP) {
        return !this.phone; // Either email or phone is required
      },
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: function (this: IOTP) {
        return !this.email; // Either email or phone is required
      },
      trim: true,
    },
    otp: {
      type: String,
      required: true,
      length: 4,
    },
    type: {
      type: String,
      enum: [
        "email_verification",
        "phone_verification",
        "password_reset",
        "login",
      ],
      required: true,
    },
    isUsed: {
      type: Boolean,
      default: false,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expireAfterSeconds: 0 }, // Automatically delete expired documents
    },
    attempts: {
      type: Number,
      default: 0,
    },
    maxAttempts: {
      type: Number,
      default: 3,
    },
    ipAddress: String,
    userAgent: String,
  },
  {
    timestamps: true,
  }
);

// Index for better query performance
otpSchema.index({ email: 1, type: 1, createdAt: -1 });
otpSchema.index({ phone: 1, type: 1, createdAt: -1 });

// Static method to generate OTP
otpSchema.statics.generateOTP = function (): string {
  return Math.floor(1000 + Math.random() * 9000).toString();
};

// Static method to create OTP for email verification
otpSchema.statics.createEmailOTP = async function (
  email: string,
  type:
    | "email_verification"
    | "phone_verification"
    | "password_reset"
    | "login" = "email_verification",
  ipAddress: string | null = null,
  userAgent: string | null = null
) {
  // Delete any existing unused OTPs for this email and type
  await this.deleteMany({
    email,
    type,
    isUsed: false,
  });

  const otp = Math.floor(1000 + Math.random() * 9000).toString();
  const expiresAt = new Date(
    Date.now() + parseInt(process.env["OTP_EXPIRE_MINUTES"] || "10") * 60 * 1000
  );

  return this.create({
    email,
    otp,
    type,
    expiresAt,
    ipAddress,
    userAgent,
  });
};

// Static method to create OTP for phone verification
otpSchema.statics.createPhoneOTP = async function (
  phone: string,
  type:
    | "email_verification"
    | "phone_verification"
    | "password_reset"
    | "login" = "phone_verification",
  ipAddress: string | null = null,
  userAgent: string | null = null
) {
  // Delete any existing unused OTPs for this phone and type
  await this.deleteMany({
    phone,
    type,
    isUsed: false,
  });

  const otp = Math.floor(1000 + Math.random() * 9000).toString();
  const expiresAt = new Date(
    Date.now() + parseInt(process.env["OTP_EXPIRE_MINUTES"] || "10") * 60 * 1000
  );

  return this.create({
    phone,
    otp,
    type,
    expiresAt,
    ipAddress,
    userAgent,
  });
};

// Static method to verify OTP
otpSchema.statics.verifyOTP = async function (
  email: string | null,
  phone: string | null,
  otp: string,
  type: "email_verification" | "phone_verification" | "password_reset" | "login"
) {
  const query: any = { otp, type, isUsed: false };

  if (email) {
    query.email = email.toLowerCase();
  } else if (phone) {
    query.phone = phone;
  } else {
    throw new Error("Either email or phone is required");
  }

  const otpDoc = await this.findOne(query);

  if (!otpDoc) {
    return { isValid: false, message: "Invalid OTP" };
  }

  if (otpDoc.isExpired()) {
    return { isValid: false, message: "OTP has expired" };
  }

  if (!otpDoc.canBeUsed()) {
    return { isValid: false, message: "OTP has exceeded maximum attempts" };
  }

  // Increment attempts
  otpDoc.attempts += 1;
  await otpDoc.save();

  if (otpDoc.attempts > otpDoc.maxAttempts) {
    return { isValid: false, message: "OTP has exceeded maximum attempts" };
  }

  // Mark as used
  otpDoc.isUsed = true;
  await otpDoc.save();

  return { isValid: true, message: "OTP verified successfully" };
};

// Static method to check if OTP can be requested
otpSchema.statics.canRequestOTP = async function (
  email: string | null,
  phone: string | null,
  type: "email_verification" | "phone_verification" | "password_reset" | "login"
) {
  const query: any = { type, isUsed: false };

  if (email) {
    query.email = email.toLowerCase();
  } else if (phone) {
    query.phone = phone;
  } else {
    return false;
  }

  const recentOTP = await this.findOne(query).sort({ createdAt: -1 });

  if (!recentOTP) {
    return true;
  }

  // Check if enough time has passed (1 minute)
  const timeDiff = Date.now() - recentOTP.createdAt.getTime();
  return timeDiff > 60 * 1000; // 1 minute
};

// Instance method to check if OTP is expired
otpSchema.methods.isExpired = function (this: IOTP): boolean {
  return this.expiresAt < new Date();
};

// Instance method to check if OTP can be used
otpSchema.methods.canBeUsed = function (this: IOTP): boolean {
  return !this.isUsed && !this.isExpired() && this.attempts < this.maxAttempts;
};

export default mongoose.model<IOTP, IOTPModel>("OTP", otpSchema);
