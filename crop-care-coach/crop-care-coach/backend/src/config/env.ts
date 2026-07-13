import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.string().default("4000"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  JWT_SECRET: z.string().min(16, "JWT_SECRET should be at least 16 characters"),
  JWT_EXPIRES_IN: z.string().default("7d"),
  ML_SERVICE_URL: z.string().url().default("http://localhost:8000"),
  FRONTEND_ORIGIN: z.string().default("http://localhost:5173"),

  // Twilio — all optional. Absent credentials => simulated call mode (see
  // services/twilioClient.ts), useful for building/demoing without a funded account.
  TWILIO_ACCOUNT_SID: z.string().optional(),
  TWILIO_AUTH_TOKEN: z.string().optional(),
  TWILIO_PHONE_NUMBER: z.string().optional(),
  // Publicly reachable base URL for this server (e.g. an ngrok tunnel in dev,
  // your Render URL in prod) — Twilio needs this to call back into our webhooks.
  PUBLIC_BASE_URL: z.string().url().optional(),
  // Phone number a "press 1" keypress dials to reach a live human expert.
  EXPERT_FALLBACK_NUMBER: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment configuration:");
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
