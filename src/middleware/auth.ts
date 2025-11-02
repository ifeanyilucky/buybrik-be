import { Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { AuthRequest, IUser, JWTPayload, RefreshTokenPayload } from "../types";
import User from "../models/User";

// Protect routes - require authentication
export const protect = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    let token: string | undefined;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      res.status(401).json({
        success: false,
        message: "Not authorized to access this route",
        error: "NO_TOKEN",
      });
      return;
    }

    try {
      // Verify token
      const decoded = jwt.verify(
        token,
        process.env["JWT_SECRET"]!
      ) as JWTPayload;

      // Get user from token
      const user = await User.findById(decoded.id).select("-password");

      if (!user) {
        res.status(401).json({
          success: false,
          message: "User not found",
          error: "USER_NOT_FOUND",
        });
        return;
      }

      if (!user.isActive) {
        res.status(401).json({
          success: false,
          message: "Account has been deactivated",
          error: "ACCOUNT_DEACTIVATED",
        });
        return;
      }

      req.user = user;
      next();
    } catch (error) {
      res.status(401).json({
        success: false,
        message: "Not authorized to access this route",
        error: "INVALID_TOKEN",
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: "INTERNAL_SERVER_ERROR",
    });
  }
};

// Optional authentication - attach user if token is present
export const optionalAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    let token: string | undefined;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (token) {
      try {
        const decoded = jwt.verify(
          token,
          process.env["JWT_SECRET"]!
        ) as JWTPayload;
        const user = await User.findById(decoded.id).select("-password");

        if (user && user.isActive) {
          req.user = user;
        }
      } catch (error) {
        // Token is invalid, but we don't block the request
        console.log("Invalid token in optional auth:", error);
      }
    }

    next();
  } catch (error) {
    next();
  }
};

// Require email verification
export const requireEmailVerification = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: "Authentication required",
      error: "AUTHENTICATION_REQUIRED",
    });
    return;
  }

  if (!req.user.isEmailVerified) {
    res.status(403).json({
      success: false,
      message: "Email verification required",
      error: "EMAIL_VERIFICATION_REQUIRED",
    });
    return;
  }

  next();
};

// Require phone verification
export const requirePhoneVerification = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: "Authentication required",
      error: "AUTHENTICATION_REQUIRED",
    });
    return;
  }

  if (!req.user.isPhoneVerified) {
    res.status(403).json({
      success: false,
      message: "Phone verification required",
      error: "PHONE_VERIFICATION_REQUIRED",
    });
    return;
  }

  next();
};

// Require KYC verification
export const requireKYCVerification = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: "Authentication required",
      error: "AUTHENTICATION_REQUIRED",
    });
    return;
  }

  if (req.user.kycStatus !== "verified") {
    res.status(403).json({
      success: false,
      message: "KYC verification required",
      error: "KYC_VERIFICATION_REQUIRED",
      kycStatus: req.user.kycStatus,
    });
    return;
  }

  next();
};

// Role-based authorization
export const authorize = (...roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
        error: "AUTHENTICATION_REQUIRED",
      });
      return;
    }

    if (!roles.includes(req.user.role || "user")) {
      res.status(403).json({
        success: false,
        message: "Insufficient permissions",
        error: "INSUFFICIENT_PERMISSIONS",
      });
      return;
    }

    next();
  };
};
