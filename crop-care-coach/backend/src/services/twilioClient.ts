import twilio from "twilio";

/**
 * Twilio credentials are optional at boot on purpose: this lets you build,
 * demo, and test the entire call-orchestration flow (trigger -> TwiML ->
 * status updates) without a funded Twilio account. When credentials are
 * absent, `isTwilioConfigured` is false and callers should log + mark the
 * CallLog as simulated instead of hitting the real API.
 */

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;

export const isTwilioConfigured = Boolean(accountSid && authToken);

export const twilioClient = isTwilioConfigured ? twilio(accountSid, authToken) : null;
