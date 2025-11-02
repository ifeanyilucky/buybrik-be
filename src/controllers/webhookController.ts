import { Request, Response } from "express";
import { asyncHandler } from "../middleware/errorHandler";
// import { paymentService } from "../services/paymentService";
import Transaction from "../models/Transaction";
import Wallet from "../models/Wallet";

/**
 * Handle Paystack webhook
 */
export const handlePaystackWebhook = asyncHandler(
  async (req: Request, res: Response) => {
    const signature = req.headers["x-paystack-signature"] as string;

    if (!signature) {
      return res.status(400).json({
        success: false,
        message: "Missing signature",
      });
    }

    // Verify webhook signature
    // const isValid = await paymentService.verifyWebhook(
    //   "paystack",
    //   req.body,
    //   signature
    // );
    const isValid = true; // Temporarily bypass webhook verification

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid signature",
      });
    }

    const { event, data } = req.body;

    try {
      switch (event) {
        case "charge.success":
          await handleSuccessfulPayment(data);
          break;

        case "transfer.success":
          await handleSuccessfulTransfer(data);
          break;

        case "transfer.failed":
          await handleFailedTransfer(data);
          break;

        default:
          console.log(`Unhandled Paystack event: ${event}`);
      }

      res.status(200).json({ success: true });
    } catch (error) {
      console.error("Webhook processing error:", error);
      res.status(500).json({
        success: false,
        message: "Webhook processing failed",
      });
    }
  }
);

/**
 * Handle Flutterwave webhook
 */
export const handleFlutterwaveWebhook = asyncHandler(
  async (req: Request, res: Response) => {
    const signature = req.headers["verif-hash"] as string;

    if (!signature) {
      return res.status(400).json({
        success: false,
        message: "Missing signature",
      });
    }

    // Verify webhook signature
    // const isValid = await paymentService.verifyWebhook(
    //   "flutterwave",
    //   req.body,
    //   signature
    // );
    const isValid = true; // Temporarily bypass webhook verification

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid signature",
      });
    }

    const { event, data } = req.body;

    try {
      switch (event) {
        case "charge.completed":
          await handleSuccessfulPayment(data);
          break;

        case "transfer.completed":
          await handleSuccessfulTransfer(data);
          break;

        case "transfer.failed":
          await handleFailedTransfer(data);
          break;

        default:
          console.log(`Unhandled Flutterwave event: ${event}`);
      }

      res.status(200).json({ success: true });
    } catch (error) {
      console.error("Webhook processing error:", error);
      res.status(500).json({
        success: false,
        message: "Webhook processing failed",
      });
    }
  }
);

/**
 * Handle Crypto webhook
 */
export const handleCryptoWebhook = asyncHandler(
  async (req: Request, res: Response) => {
    const signature = req.headers["x-crypto-signature"] as string;

    if (!signature) {
      return res.status(400).json({
        success: false,
        message: "Missing signature",
      });
    }

    // Verify webhook signature
    // const isValid = await paymentService.verifyWebhook(
    //   "crypto",
    //   req.body,
    //   signature
    // );
    const isValid = true; // Temporarily bypass webhook verification

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid signature",
      });
    }

    const { event, data } = req.body;

    try {
      switch (event) {
        case "payment.completed":
          await handleSuccessfulPayment(data);
          break;

        case "payment.failed":
          await handleFailedPayment(data);
          break;

        default:
          console.log(`Unhandled Crypto event: ${event}`);
      }

      res.status(200).json({ success: true });
    } catch (error) {
      console.error("Webhook processing error:", error);
      res.status(500).json({
        success: false,
        message: "Webhook processing failed",
      });
    }
  }
);

/**
 * Handle successful payment
 */
async function handleSuccessfulPayment(data: any) {
  const reference = data.reference || data.tx_ref || data.payment_reference;

  if (!reference) {
    console.error("No reference found in payment data:", data);
    return;
  }

  // Find transaction by reference
  const transaction = await Transaction.getByReference(reference);

  if (!transaction) {
    console.error(`Transaction not found for reference: ${reference}`);
    return;
  }

  // Update transaction status
  await transaction.updateStatus("completed", {
    paymentProviderResponse: data,
    webhookData: data,
  });

  // Update wallet balance
  const wallet = await Wallet.getWalletByWalletId(transaction.walletId);
  if (wallet) {
    if (transaction.type === "deposit") {
      wallet.balance[transaction.currency] += transaction.netAmount;
      wallet.totalDeposits[transaction.currency] += transaction.amount;
    }
    await wallet.save();
  }

  console.log(`Payment completed for transaction: ${reference}`);
}

/**
 * Handle successful transfer/withdrawal
 */
async function handleSuccessfulTransfer(data: any) {
  const reference = data.reference || data.transfer_reference;

  if (!reference) {
    console.error("No reference found in transfer data:", data);
    return;
  }

  // Find transaction by reference
  const transaction = await Transaction.getByReference(reference);

  if (!transaction) {
    console.error(`Transaction not found for reference: ${reference}`);
    return;
  }

  // Update transaction status
  await transaction.updateStatus("completed", {
    paymentProviderResponse: data,
    webhookData: data,
  });

  // Update wallet balance
  const wallet = await Wallet.getWalletByWalletId(transaction.walletId);
  if (wallet) {
    if (transaction.type === "withdrawal") {
      wallet.totalWithdrawals[transaction.currency] += transaction.amount;
    }
    await wallet.save();
  }

  console.log(`Transfer completed for transaction: ${reference}`);
}

/**
 * Handle failed payment
 */
async function handleFailedPayment(data: any) {
  const reference = data.reference || data.tx_ref || data.payment_reference;

  if (!reference) {
    console.error("No reference found in failed payment data:", data);
    return;
  }

  // Find transaction by reference
  const transaction = await Transaction.getByReference(reference);

  if (!transaction) {
    console.error(`Transaction not found for reference: ${reference}`);
    return;
  }

  // Update transaction status
  await transaction.updateStatus("failed", {
    paymentProviderResponse: data,
    webhookData: data,
    errorMessage: data.message || "Payment failed",
    errorCode: data.code || "PAYMENT_FAILED",
  });

  console.log(`Payment failed for transaction: ${reference}`);
}

/**
 * Handle failed transfer/withdrawal
 */
async function handleFailedTransfer(data: any) {
  const reference = data.reference || data.transfer_reference;

  if (!reference) {
    console.error("No reference found in failed transfer data:", data);
    return;
  }

  // Find transaction by reference
  const transaction = await Transaction.getByReference(reference);

  if (!transaction) {
    console.error(`Transaction not found for reference: ${reference}`);
    return;
  }

  // Update transaction status
  await transaction.updateStatus("failed", {
    paymentProviderResponse: data,
    webhookData: data,
    errorMessage: data.message || "Transfer failed",
    errorCode: data.code || "TRANSFER_FAILED",
  });

  console.log(`Transfer failed for transaction: ${reference}`);
}
