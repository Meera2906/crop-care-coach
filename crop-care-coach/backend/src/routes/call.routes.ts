import { Router } from "express";
import { triggerCall, listCalls } from "../controllers/call.controller";
import { requireAuth } from "../middleware/auth";
import { createRateLimiter } from "../middleware/rateLimit";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

router.use(requireAuth);

// Per-authenticated-user limit to prevent call spamming / Twilio cost spikes.
const triggerCallLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 5,
  keyPrefix: "calls-trigger",
  keyGenerator: (req) => req.user?.userId ?? req.socket.remoteAddress ?? "unknown",
  message: "Too many call requests. Please wait a few minutes before trying again.",
});

router.post("/trigger", triggerCallLimiter, asyncHandler(triggerCall));
router.get("/", asyncHandler(listCalls));

export default router;
