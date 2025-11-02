import { Request, Response, NextFunction } from "express";
import Joi from "joi";
import { ValidationError } from "../types";

// Validation schemas
const signupSchema = Joi.object({
  firstName: Joi.string().min(2).max(50).required().messages({
    "string.min": "First name must be at least 2 characters long",
    "string.max": "First name cannot exceed 50 characters",
    "any.required": "First name is required",
  }),
  lastName: Joi.string().min(2).max(50).required().messages({
    "string.min": "Last name must be at least 2 characters long",
    "string.max": "Last name cannot exceed 50 characters",
    "any.required": "Last name is required",
  }),
  email: Joi.string().email().required().messages({
    "string.email": "Please enter a valid email address",
    "any.required": "Email is required",
  }),
  phone: Joi.string()
    .pattern(/^(\+234|0)[789][01]\d{8}$/)
    .required()
    .messages({
      "string.pattern.base": "Please enter a valid Nigerian phone number",
      "any.required": "Phone number is required",
    }),
  password: Joi.string()
    .min(8)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .required()
    .messages({
      "string.min": "Password must be at least 8 characters long",
      "string.pattern.base":
        "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character",
      "any.required": "Password is required",
    }),
  confirmPassword: Joi.string().valid(Joi.ref("password")).required().messages({
    "any.only": "Passwords do not match",
    "any.required": "Please confirm your password",
  }),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required().messages({
    "string.email": "Please enter a valid email address",
    "any.required": "Email is required",
  }),
  password: Joi.string().required().messages({
    "any.required": "Password is required",
  }),
});

const otpVerificationSchema = Joi.object({
  email: Joi.string().email().required().messages({
    "string.email": "Please enter a valid email address",
    "any.required": "Email is required",
  }),
  otp: Joi.string()
    .length(4)
    .pattern(/^\d{4}$/)
    .required()
    .messages({
      "string.length": "OTP must be exactly 4 digits",
      "string.pattern.base": "OTP must contain only numbers",
      "any.required": "OTP is required",
    }),
  type: Joi.string()
    .valid(
      "email_verification",
      "phone_verification",
      "password_reset",
      "login"
    )
    .required()
    .messages({
      "any.only": "Invalid OTP type",
      "any.required": "OTP type is required",
    }),
});

const resendOTPSchema = Joi.object({
  email: Joi.string().email().required().messages({
    "string.email": "Please enter a valid email address",
    "any.required": "Email is required",
  }),
  type: Joi.string()
    .valid(
      "email_verification",
      "phone_verification",
      "password_reset",
      "login"
    )
    .required()
    .messages({
      "any.only": "Invalid OTP type",
      "any.required": "OTP type is required",
    }),
});

const forgotPasswordSchema = Joi.object({
  email: Joi.string().email().required().messages({
    "string.email": "Please enter a valid email address",
    "any.required": "Email is required",
  }),
});

const resetPasswordSchema = Joi.object({
  token: Joi.string().required().messages({
    "any.required": "Reset token is required",
  }),
  password: Joi.string()
    .min(8)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .required()
    .messages({
      "string.min": "Password must be at least 8 characters long",
      "string.pattern.base":
        "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character",
      "any.required": "Password is required",
    }),
  confirmPassword: Joi.string().valid(Joi.ref("password")).required().messages({
    "any.only": "Passwords do not match",
    "any.required": "Please confirm your password",
  }),
});

// Validation schemas map
const schemas: { [key: string]: Joi.ObjectSchema } = {
  signup: signupSchema,
  login: loginSchema,
  otpVerification: otpVerificationSchema,
  resendOTP: resendOTPSchema,
  forgotPassword: forgotPasswordSchema,
  resetPassword: resetPasswordSchema,
};

// Validation middleware factory
export const validate = (schemaName: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const schema = schemas[schemaName];

    if (!schema) {
      return res.status(500).json({
        success: false,
        message: "Validation schema not found",
        error: "VALIDATION_SCHEMA_NOT_FOUND",
      });
    }

    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const validationErrors: ValidationError[] = error.details.map(
        (detail) => ({
          field: detail.path.join("."),
          message: detail.message,
        })
      );

      return res.status(400).json({
        success: false,
        message: "Validation failed",
        error: "VALIDATION_ERROR",
        details: validationErrors,
      });
    }

    // Replace req.body with validated data
    req.body = value;
    next();
  };
};

// Export individual validation middlewares
export const validateSignup = validate("signup");
export const validateLogin = validate("login");
export const validateOTPVerification = validate("otpVerification");
export const validateResendOTP = validate("resendOTP");
export const validateForgotPassword = validate("forgotPassword");
export const validateResetPassword = validate("resetPassword");
