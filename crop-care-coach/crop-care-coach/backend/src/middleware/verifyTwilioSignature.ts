import { NextFunction, Request, Response } from "express";
import twilio from "twilio";

/**
 * Voice webhook routes are unauthenticated by necessity (Twilio calls them
 * directly, it can't send our JWT). This is the substitute: verify the
 * request actually came from Twilio using their signed header, computed
 * from the auth token + the exact URL + body Twilio would have sent.
 *
 * Skipped automatically when TWILIO_AUTH_TOKEN isn't set (simulated/dev mode),
 * since there's nothing to verify against and no real calls are happening.
 */
export function verifyTwilioSignature(req: Request, res: Response, next: NextFunction) {
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  if (!authToken) return next();

  const signature = req.headers["x-twilio-signature"] as string | undefined;
  const publicBaseUrl = process.env.PUBLIC_BASE_URL ?? "";
  const fullUrl = `${publicBaseUrl}${req.originalUrl}`;

  const isValid =
    !!signature && twilio.validateRequest(authToken, signature, fullUrl, req.body);

  if (!isValid) {
    return res.status(403).json({ error: "Invalid Twilio signature" });
  }
  next();
}
