import { Request, Response, NextFunction } from "express";

// Success response interface
interface SuccessResponse {
  success: boolean;
  message: string;
  data?: any;
  timestamp: string;
  path: string;
  method: string;
}

// Success response middleware
export const successResponse = (
  res: Response,
  data?: any,
  message: string = "Operation completed successfully",
  statusCode: number = 200
): void => {
  const response: SuccessResponse = {
    success: true,
    message,
    timestamp: new Date().toISOString(),
    path: res.req.originalUrl,
    method: res.req.method,
  };

  if (data !== undefined) {
    response.data = data;
  }

  res.status(statusCode).json(response);
};

// Response wrapper middleware for consistent formatting
export const responseWrapper = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // Add success response method to res object
  (res as any).success = (
    data?: any,
    message?: string,
    statusCode?: number
  ) => {
    successResponse(res, data, message, statusCode);
  };

  // Add specific success response methods
  (res as any).created = (data?: any, message?: string) => {
    successResponse(res, data, message || "Resource created successfully", 201);
  };

  (res as any).updated = (data?: any, message?: string) => {
    successResponse(res, data, message || "Resource updated successfully", 200);
  };

  (res as any).deleted = (message?: string) => {
    successResponse(
      res,
      undefined,
      message || "Resource deleted successfully",
      200
    );
  };

  (res as any).found = (data?: any, message?: string) => {
    successResponse(res, data, message || "Resource found successfully", 200);
  };

  next();
};

// Export types for use in other files
export type { SuccessResponse };
