import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

// Custom error classes
export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;
  public errorCode: string;

  constructor(
    message: string,
    statusCode: number = 500,
    errorCode: string = "INTERNAL_SERVER_ERROR",
    isOperational: boolean = true
  ) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.isOperational = isOperational;

    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: any) {
    super(message, 400, "VALIDATION_ERROR");
    this.details = details;
  }
  public details?: any;
}

export class AuthenticationError extends AppError {
  constructor(message: string = "Authentication failed") {
    super(message, 401, "AUTHENTICATION_ERROR");
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string = "Insufficient permissions") {
    super(message, 403, "AUTHORIZATION_ERROR");
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string = "Resource") {
    super(`${resource} not found`, 404, "NOT_FOUND");
  }
}

export class ConflictError extends AppError {
  constructor(message: string = "Resource conflict") {
    super(message, 409, "CONFLICT");
  }
}

export class RateLimitError extends AppError {
  constructor(message: string = "Too many requests") {
    super(message, 429, "RATE_LIMIT_EXCEEDED");
  }
}

// Error handler middleware
export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const errorId = Math.random().toString(36).substring(7);
  const timestamp = new Date().toISOString();

  // Log the error with detailed information
  console.error(`[${timestamp}] [${errorId}] Error Details:`, {
    errorId,
    message: err.message,
    stack: err.stack,
    name: err.name,
    code: err.code,
    statusCode: err.statusCode,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
    userAgent: req.get("User-Agent"),
    body: req.body,
    query: req.query,
    params: req.params,
    headers: {
      authorization: req.get("Authorization") ? "Bearer ***" : "None",
      "content-type": req.get("Content-Type"),
      origin: req.get("Origin"),
    },
  });

  let statusCode = 500;
  let message = "Internal server error";
  let errorCode = "INTERNAL_SERVER_ERROR";
  let details: any = null;

  // Handle different types of errors
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errorCode = err.errorCode;

    if (err instanceof ValidationError && err.details) {
      details = err.details;
    }
  } else if (
    err.name === "ValidationError" &&
    err instanceof mongoose.Error.ValidationError
  ) {
    // Mongoose validation error
    statusCode = 400;
    message = "Validation failed";
    errorCode = "VALIDATION_ERROR";
    details = Object.values(err.errors).map((error: any) => ({
      field: error.path,
      message: error.message,
      value: error.value,
    }));

    console.error(
      `[${timestamp}] [${errorId}] Mongoose Validation Error:`,
      details
    );
  } else if (err.code === 11000) {
    // Mongoose duplicate key error
    statusCode = 409;
    const field = Object.keys(err.keyValue)[0];
    message = `${field} already exists`;
    errorCode = "DUPLICATE_KEY";
    details = {
      field,
      value: err.keyValue[field],
    };

    console.error(`[${timestamp}] [${errorId}] Duplicate Key Error:`, details);
  } else if (err.name === "JsonWebTokenError") {
    // JWT invalid token
    statusCode = 401;
    message = "Invalid token";
    errorCode = "INVALID_TOKEN";

    console.error(`[${timestamp}] [${errorId}] JWT Error: Invalid token`);
  } else if (err.name === "TokenExpiredError") {
    // JWT expired token
    statusCode = 401;
    message = "Token expired";
    errorCode = "TOKEN_EXPIRED";

    console.error(`[${timestamp}] [${errorId}] JWT Error: Token expired`);
  } else if (
    err.name === "CastError" &&
    err instanceof mongoose.Error.CastError
  ) {
    // Mongoose cast error (invalid ObjectId, etc.)
    statusCode = 400;
    message = "Invalid ID format";
    errorCode = "INVALID_ID";
    details = {
      field: err.path,
      value: err.value,
    };

    console.error(`[${timestamp}] [${errorId}] Cast Error:`, details);
  } else if (err.name === "SyntaxError" && err.status === 400) {
    // JSON syntax error
    statusCode = 400;
    message = "Invalid JSON format";
    errorCode = "INVALID_JSON";

    console.error(`[${timestamp}] [${errorId}] JSON Syntax Error`);
  } else if (err.code === "LIMIT_FILE_SIZE") {
    // File upload size limit
    statusCode = 413;
    message = "File too large";
    errorCode = "FILE_TOO_LARGE";

    console.error(`[${timestamp}] [${errorId}] File Size Limit Error`);
  } else if (err.code === "ENOTFOUND") {
    // Network error (DNS lookup failed)
    statusCode = 503;
    message = "Service temporarily unavailable";
    errorCode = "SERVICE_UNAVAILABLE";

    console.error(`[${timestamp}] [${errorId}] Network Error:`, err.message);
  } else if (err.code === "ECONNREFUSED") {
    // Connection refused
    statusCode = 503;
    message = "Service temporarily unavailable";
    errorCode = "SERVICE_UNAVAILABLE";

    console.error(
      `[${timestamp}] [${errorId}] Connection Refused Error:`,
      err.message
    );
  } else if (err.code === "ETIMEDOUT") {
    // Request timeout
    statusCode = 408;
    message = "Request timeout";
    errorCode = "REQUEST_TIMEOUT";

    console.error(`[${timestamp}] [${errorId}] Timeout Error:`, err.message);
  }

  // Prepare error response
  const errorResponse: any = {
    success: false,
    message,
    error: errorCode,
    timestamp,
    path: req.originalUrl,
    method: req.method,
  };

  // Add details if available
  if (details) {
    errorResponse.details = details;
  }

  // Add stack trace in development
  if (process.env.NODE_ENV === "development") {
    errorResponse.stack = err.stack;
    errorResponse.errorId = errorId;
  }

  // Send error response
  res.status(statusCode).json(errorResponse);
};

// Async error wrapper middleware
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// 404 handler middleware
export const notFoundHandler = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const error = new NotFoundError("Route");
  next(error);
};

// Rate limit exceeded handler
export const rateLimitExceededHandler = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const error = new RateLimitError();
  next(error);
};

// Export error classes for use in controllers
export { AppError as Error };
