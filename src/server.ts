import express, { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";

import authRoutes from "./routes/v1/auth";
import profileRoutes from "./routes/v1/profile";
import walletRoutes from "./routes/v1/wallet";
// import webhookRoutes from "./routes/v1/webhooks";
import {
  errorHandler,
  notFoundHandler,
  rateLimitExceededHandler,
  responseWrapper,
} from "./middleware";

// Load environment variables
dotenv.config();

const app = express();

// Security middleware
app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin:
      process.env.NODE_ENV === "production"
        ? ["https://yourdomain.com", "https://mobile.yourdomain.com"]
        : [
            "http://localhost:3000",
            "http://localhost:8081",
            "exp://localhost:8081",
          ],
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  })
);

// Request logging middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  const startTime = Date.now();
  const requestId = Math.random().toString(36).substring(7);

  console.log(
    `[${new Date().toISOString()}] [${requestId}] ${req.method} ${
      req.originalUrl
    } - Started`
  );
  console.log(`[${new Date().toISOString()}] [${requestId}] Headers:`, {
    "user-agent": req.get("User-Agent"),
    "content-type": req.get("Content-Type"),
    authorization: req.get("Authorization") ? "Bearer ***" : "None",
    origin: req.get("Origin"),
    referer: req.get("Referer"),
  });

  if (req.body && Object.keys(req.body).length > 0) {
    console.log(
      `[${new Date().toISOString()}] [${requestId}] Request Body:`,
      req.body
    );
  }

  if (req.query && Object.keys(req.query).length > 0) {
    console.log(
      `[${new Date().toISOString()}] [${requestId}] Query Params:`,
      req.query
    );
  }

  // Override res.end to log response
  const originalEnd = res.end;
  res.end = function (chunk?: any, encoding?: any, cb?: () => void) {
    const duration = Date.now() - startTime;
    const statusCode = res.statusCode;
    const statusText = res.statusMessage || "";

    console.log(
      `[${new Date().toISOString()}] [${requestId}] ${req.method} ${
        req.originalUrl
      } - ${statusCode} ${statusText} - ${duration}ms`
    );

    if (statusCode >= 400) {
      console.error(
        `[${new Date().toISOString()}] [${requestId}] Error Response:`,
        {
          statusCode,
          statusText,
          duration,
          url: req.originalUrl,
          method: req.method,
          ip: req.ip,
          userAgent: req.get("User-Agent"),
        }
      );
    }

    return originalEnd.call(this, chunk, encoding, cb);
  };

  next();
});

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env["RATE_LIMIT_WINDOW_MS"] || "900000"), // 15 minutes
  max: parseInt(process.env["RATE_LIMIT_MAX_REQUESTS"] || "100"), // limit each IP to 100 requests per windowMs
  handler: rateLimitExceededHandler,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(limiter);

// Body parsing middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Response wrapper middleware
app.use(responseWrapper);

// Health check endpoint
app.get("/health", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Server is running",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
});

// API Routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/profile", profileRoutes);
app.use("/api/v1/wallet", walletRoutes);
// app.use("/api/v1/webhooks", webhookRoutes);

// 404 handler
app.use("*", notFoundHandler);

// Global error handler
app.use(errorHandler);

// Database connection
const connectDB = async (): Promise<void> => {
  try {
    console.log(
      `[${new Date().toISOString()}] Attempting to connect to MongoDB...`
    );
    const conn = await mongoose.connect(
      process.env.NODE_ENV === "production"
        ? process.env["MONGODB_URI_PROD"]!
        : process.env["MONGODB_URI"]!
    );

    console.log(
      `[${new Date().toISOString()}] MongoDB Connected: ${conn.connection.host}`
    );
  } catch (error) {
    console.error(
      `[${new Date().toISOString()}] Database connection error:`,
      error
    );
    process.exit(1);
  }
};

// Start server
const PORT = process.env.PORT || 5000;

const startServer = async (): Promise<void> => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(
      `[${new Date().toISOString()}] Server running on port ${PORT} in ${
        process.env.NODE_ENV
      } mode`
    );
  });
};

// Handle uncaught exceptions
process.on("uncaughtException", (error) => {
  console.error(`[${new Date().toISOString()}] Uncaught Exception:`, error);
  process.exit(1);
});

// Handle unhandled promise rejections
process.on("unhandledRejection", (reason, promise) => {
  console.error(
    `[${new Date().toISOString()}] Unhandled Rejection at:`,
    promise,
    "reason:",
    reason
  );
  process.exit(1);
});

startServer();

export default app;
