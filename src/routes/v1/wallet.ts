import express from "express";
import {
  getWallet,
  addFunds,
  withdrawFunds,
  getTransactions,
  getTransaction,
  updateSecurity,
  getWalletStats,
} from "../../controllers/walletController";
import User from "../../models/User";
import Wallet from "../../models/Wallet";
import { protect, optionalAuth } from "../../middleware/auth";
import { rateLimit } from "express-rate-limit";

const router = express.Router();

// Rate limiting for wallet operations
const walletLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: {
    success: false,
    message: "Too many wallet requests, please try again later.",
  },
});

const transactionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // limit each IP to 50 transaction requests per windowMs
  message: {
    success: false,
    message: "Too many transaction requests, please try again later.",
  },
});

// Apply authentication to all wallet routes
// Temporarily disabled for testing
// if (process.env.NODE_ENV === "development") {
//   router.use(optionalAuth); // Optional auth in development
// } else {
//   router.use(protect); // Required auth in production
// }

// Development route to create test user and wallet
if (process.env.NODE_ENV === "development") {
  router.get("/dev-setup", async (req, res) => {
    try {
      // Create a test user if it doesn't exist
      let testUser = await User.findOne({ email: "test@buybrik.com" });

      if (!testUser) {
        testUser = await User.create({
          firstName: "Test",
          lastName: "User",
          email: "test@buybrik.com",
          phone: "+2348012345678",
          password: "Test123!@#",
          isEmailVerified: true,
          isPhoneVerified: true,
          kycStatus: "verified",
          kycLevel: 3,
          role: "user",
          accountStatus: "active",
        });
      }

      // Create a test wallet if it doesn't exist
      let testWallet = await Wallet.getWalletByUserId(testUser._id.toString());

      if (!testWallet) {
        testWallet = await Wallet.createWallet(testUser._id.toString());
      }

      res.json({
        success: true,
        message: "Test user and wallet created successfully",
        data: {
          user: {
            id: testUser._id,
            email: testUser.email,
            firstName: testUser.firstName,
            lastName: testUser.lastName,
          },
          wallet: {
            walletId: testWallet.walletId,
            balance: testWallet.balance,
          },
        },
      });
    } catch (error) {
      console.error("Error creating test user/wallet:", error);
      res.status(500).json({
        success: false,
        message: "Failed to create test user and wallet",
        error: error.message,
      });
    }
  });
}

// Get wallet information
router.get("/", walletLimiter, getWallet);

// Get wallet statistics
router.get("/stats", walletLimiter, getWalletStats);

// Add funds to wallet
router.post("/add-funds", transactionLimiter, addFunds);

// Withdraw funds from wallet
router.post("/withdraw", transactionLimiter, withdrawFunds);

// Get transaction history
router.get("/transactions", walletLimiter, getTransactions);

// Get specific transaction
router.get("/transactions/:reference", walletLimiter, getTransaction);

// Update wallet security settings
router.put("/security", walletLimiter, updateSecurity);

export default router;
