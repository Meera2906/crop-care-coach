import { Router } from "express";
import { register, login } from "../controllers/auth.controller";
import { createRateLimiter } from "../middleware/rateLimit";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

// Per-IP limits for auth endpoints (15-minute window).
const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  keyPrefix: "auth-login",
  message: "Too many login attempts. Please try again later.",
});

const registerLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  keyPrefix: "auth-register",
  message: "Too many registration attempts. Please try again later.",
});

router.post("/register", registerLimiter, asyncHandler(register));
router.post("/login", loginLimiter, asyncHandler(login));

export default router;
