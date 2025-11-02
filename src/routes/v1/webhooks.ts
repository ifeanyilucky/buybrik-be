import express from "express";
import {
  handlePaystackWebhook,
  handleFlutterwaveWebhook,
  handleCryptoWebhook,
} from "../../controllers/webhookController";

const router = express.Router();

// Webhook endpoints for payment providers
router.post("/paystack", handlePaystackWebhook);
router.post("/flutterwave", handleFlutterwaveWebhook);
router.post("/crypto", handleCryptoWebhook);

export default router;
