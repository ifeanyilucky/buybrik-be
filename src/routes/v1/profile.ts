import { Router } from "express";
import {
  getProfile,
  updateProfile,
  updateInvestmentProfile,
  updateBankingDetails,
  updateSecuritySettings,
  updatePreferences,
  uploadProfilePicture,
  getUserStats,
} from "../../controllers/profileController";
import { protect } from "../../middleware/auth";

const router = Router();

// All routes require authentication
router.use(protect);

// Profile routes
router.get("/", getProfile);
router.put("/", updateProfile);
router.put("/investment", updateInvestmentProfile);
router.put("/banking", updateBankingDetails);
router.put("/security", updateSecuritySettings);
router.put("/preferences", updatePreferences);
router.post("/picture", uploadProfilePicture);
router.get("/stats", getUserStats);

export default router;
