import { Router } from "express";
import {
  signup,
  login,
  verifyOTP,
  resendOTP,
  forgotPassword,
  resetPassword,
  refreshToken,
  getMe,
  logout,
} from "../../controllers/authController";
import {
  validateSignup,
  validateLogin,
  validateOTPVerification,
  validateResendOTP,
  validateForgotPassword,
  validateResetPassword,
} from "../../middleware/validation";
import { protect } from "../../middleware/auth";

const router = Router();

// Public routes
router.post("/signup", validateSignup, signup);
router.post("/login", validateLogin, login);
router.post("/verify-otp", validateOTPVerification, verifyOTP);
router.post("/resend-otp", validateResendOTP, resendOTP);
router.post("/forgot-password", validateForgotPassword, forgotPassword);
router.post("/reset-password", validateResetPassword, resetPassword);
router.post("/refresh-token", refreshToken);

// Protected routes
router.get("/me", protect, getMe);
router.post("/logout", protect, logout);

export default router;
