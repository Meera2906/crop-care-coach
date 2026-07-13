import { Router } from "express";
import express from "express";
import { advisoryWebhook, connectExpertWebhook, statusWebhook } from "../controllers/voice.controller";
import { verifyTwilioSignature } from "../middleware/verifyTwilioSignature";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

// Twilio posts application/x-www-form-urlencoded, not JSON — scoped here
// rather than globally since the rest of the API is JSON-only.
router.use(express.urlencoded({ extended: false }));
router.use(verifyTwilioSignature);

router.post("/advisory/:callLogId", asyncHandler(advisoryWebhook));
router.post("/connect-expert/:callLogId", asyncHandler(connectExpertWebhook));
router.post("/status", asyncHandler(statusWebhook));

export default router;
