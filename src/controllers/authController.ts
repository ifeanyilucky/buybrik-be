import { Response } from "express";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import {
  AuthRequest,
  SignupData,
  LoginData,
  OTPVerificationData,
  ResendOTPData,
  ForgotPasswordData,
  ResetPasswordData,
  IUserModel,
  IOTPModel,
} from "../types";
import User from "../models/User";
import OTP from "../models/OTP";
import emailService from "../services/emailService";
import {
  asyncHandler,
  ConflictError,
  AuthenticationError,
  NotFoundError,
  ValidationError,
} from "../middleware";

// @desc    Register user
// @route   POST /api/v1/auth/signup
// @access  Public
export const signup = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const { firstName, lastName, email, phone, password }: SignupData =
      req.body;

    // Check if user already exists
    const existingUser = await (User as IUserModel).findByEmail(email);
    if (existingUser) {
      throw new ConflictError("User already exists with this email");
    }

    // Create user
    const user = await User.create({
      firstName,
      lastName,
      email,
      phone,
      password,
    });

    // Generate OTP for email verification
    const otp = await (OTP as IOTPModel).createEmailOTP(
      email,
      "email_verification",
      req.ip,
      req.get("User-Agent")
    );

    // Send verification email
    const emailSent = await emailService.sendOTPEmail(
      email,
      otp.otp,
      "email_verification"
    );
    if (!emailSent) {
      console.error("Failed to send OTP email to:", email);
      // Don't fail the signup, just log the error
    }

    (res as any).created(
      {
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          phone: user.phone,
          isEmailVerified: user.isEmailVerified,
          isPhoneVerified: user.isPhoneVerified,
        },
      },
      "User registered successfully. Please check your email for verification."
    );
  }
);

// @desc    Login user
// @route   POST /api/v1/auth/login
// @access  Public
export const login = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const { email, password }: LoginData = req.body;

    // Check if user exists
    const user = await (User as IUserModel).findByEmail(email);
    if (!user) {
      throw new AuthenticationError("Invalid credentials");
    }

    // Get user with password for comparison
    const userWithPassword = await User.findById(user._id).select("+password");
    if (!userWithPassword) {
      throw new AuthenticationError("Invalid credentials");
    }

    // Check if account is active
    if (!userWithPassword.isActive) {
      throw new AuthenticationError("Account has been deactivated");
    }

    // Check if account is locked
    if (userWithPassword.isLocked) {
      throw new AuthenticationError(
        "Account is temporarily locked due to too many failed login attempts"
      );
    }

    // Check password
    const isPasswordValid = await userWithPassword.comparePassword(password);
    if (!isPasswordValid) {
      await userWithPassword.incLoginAttempts();
      throw new AuthenticationError("Invalid credentials");
    }

    // Reset login attempts on successful login
    await userWithPassword.resetLoginAttempts();

    // Generate OTP for login verification
    const otp = await (OTP as IOTPModel).createEmailOTP(
      email,
      "login",
      req.ip,
      req.get("User-Agent")
    );

    // Send verification email
    const emailSent = await emailService.sendOTPEmail(email, otp.otp, "login");
    if (!emailSent) {
      console.error("Failed to send OTP email to:", email);
      // Don't fail the login, just log the error and continue
      // The user can request a resend if needed
    }

    (res as any).success(
      {
        email: userWithPassword.email,
        requiresVerification: true,
      },
      "Login verification code sent to your email"
    );
  }
);

// @desc    Verify OTP
// @route   POST /api/v1/auth/verify-otp
// @access  Public
export const verifyOTP = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const {
      email,
      otp,
      type = "email_verification",
    }: OTPVerificationData = req.body;

    // Verify OTP
    const result = await (OTP as IOTPModel).verifyOTP(email, null, otp, type);

    if (!result.isValid) {
      throw new ValidationError(result.message);
    }

    // Find user
    const user = await (User as IUserModel).findByEmail(email);
    if (!user) {
      throw new NotFoundError("User");
    }

    // Update user verification status based on OTP type
    if (type === "email_verification") {
      user.isEmailVerified = true;
      await user.save();
    } else if (type === "phone_verification") {
      user.isPhoneVerified = true;
      await user.save();
    }

    // Generate tokens
    const accessToken = user.generateAuthToken();
    const refreshToken = user.generateRefreshToken();

    (res as any).success(
      {
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          phone: user.phone,
          isEmailVerified: user.isEmailVerified,
          isPhoneVerified: user.isPhoneVerified,
          kycStatus: user.kycStatus,
        },
        token: accessToken,
        refreshToken: refreshToken,
        requiresVerification: false,
      },
      "OTP verified successfully"
    );
  }
);

// @desc    Resend OTP
// @route   POST /api/v1/auth/resend-otp
// @access  Public
export const resendOTP = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const { email, type }: ResendOTPData = req.body;

    // Check if user exists
    const user = await (User as IUserModel).findByEmail(email);
    if (!user) {
      throw new NotFoundError("User");
    }

    // Check if OTP can be requested
    const canRequest = await (OTP as IOTPModel).canRequestOTP(
      email,
      null,
      type
    );
    if (!canRequest) {
      throw new Error("Please wait before requesting another code");
    }

    // Generate new OTP
    const otp = await (OTP as IOTPModel).createEmailOTP(
      email,
      type,
      req.ip,
      req.get("User-Agent")
    );

    // Send verification email
    const emailSent = await emailService.sendOTPEmail(email, otp.otp, type);
    if (!emailSent) {
      console.error("Failed to send OTP email to:", email);
      // Don't fail the resend request, just log the error
      // The user can try again later
    }

    (res as any).success(undefined, "Verification code sent successfully");
  }
);

// @desc    Forgot password
// @route   POST /api/v1/auth/forgot-password
// @access  Public
export const forgotPassword = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const { email }: ForgotPasswordData = req.body;

    // Check if user exists
    const user = await (User as IUserModel).findByEmail(email);
    if (!user) {
      throw new NotFoundError("User");
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetTokenExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    user.passwordResetToken = resetToken;
    user.passwordResetExpires = resetTokenExpiry;
    await user.save();

    // Send reset email
    const emailSent = await emailService.sendPasswordResetEmail(
      email,
      resetToken
    );
    if (!emailSent) {
      console.error("Failed to send password reset email to:", email);
      // Don't fail the password reset request, just log the error
      // The user can try again later
    }

    (res as any).success(undefined, "Password reset email sent successfully");
  }
);

// @desc    Reset password
// @route   POST /api/v1/auth/reset-password
// @access  Public
export const resetPassword = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const { token, password }: ResetPasswordData = req.body;

    // Find user by reset token
    const user = await (User as IUserModel).findOne({
      passwordResetToken: token,
      passwordResetExpires: { $gt: new Date() },
    });

    if (!user) {
      throw new ValidationError("Invalid or expired reset token");
    }

    // Update password
    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    (res as any).success(undefined, "Password reset successfully");
  }
);

// @desc    Refresh token
// @route   POST /api/v1/auth/refresh-token
// @access  Public
export const refreshToken = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      throw new ValidationError("Refresh token is required");
    }

    try {
      // Verify refresh token
      const decoded = jwt.verify(
        refreshToken,
        process.env["JWT_REFRESH_SECRET"]!
      ) as { id: string };

      // Find user
      const user = await (User as IUserModel).findById(decoded.id);
      if (!user || !user.isActive) {
        throw new AuthenticationError("Invalid refresh token");
      }

      // Generate new tokens
      const newAccessToken = user.generateAuthToken();
      const newRefreshToken = user.generateRefreshToken();

      (res as any).success(
        {
          tokens: {
            accessToken: newAccessToken,
            refreshToken: newRefreshToken,
          },
        },
        "Token refreshed successfully"
      );
    } catch (error) {
      throw new AuthenticationError("Invalid refresh token");
    }
  }
);

// @desc    Get current user
// @route   GET /api/v1/auth/me
// @access  Private
export const getMe = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AuthenticationError("Not authorized");
    }

    (res as any).success(
      {
        id: req.user._id,
        firstName: req.user.firstName,
        lastName: req.user.lastName,
        email: req.user.email,
        phone: req.user.phone,
        isEmailVerified: req.user.isEmailVerified,
        isPhoneVerified: req.user.isPhoneVerified,
        kycStatus: req.user.kycStatus,
        profilePicture: req.user.profilePicture,
        dateOfBirth: req.user.dateOfBirth,
        gender: req.user.gender,
        address: req.user.address,
        preferences: req.user.preferences,
        createdAt: req.user.createdAt,
        updatedAt: req.user.updatedAt,
      },

      "User profile fetched successfully"
    );
  }
);

// @desc    Logout user
// @route   POST /api/v1/auth/logout
// @access  Private
export const logout = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    // In a stateless JWT setup, logout is handled client-side by removing tokens
    // You could implement a blacklist for tokens if needed

    (res as any).success(undefined, "Logged out successfully");
  }
);
