import express from "express";
import cors from "cors";
import { env } from "./config/env";
import { errorHandler } from "./middleware/errorHandler";
import authRoutes from "./routes/auth.routes";
import diaryRoutes from "./routes/diary.routes";
import diagnosisRoutes from "./routes/diagnosis.routes";
import callRoutes from "./routes/call.routes";
import voiceRoutes from "./routes/voice.routes";
import adminRoutes from "./routes/admin.routes";

export const app = express();

app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});
app.use(cors({ origin: env.FRONTEND_ORIGIN }));
app.use(express.json());

app.get("/health", (_req, res) => res.json({ status: "ok" }));

app.use("/api/auth", authRoutes);
app.use("/api/diary", diaryRoutes);
app.use("/api/diagnosis", diagnosisRoutes);
app.use("/api/calls", callRoutes);
app.use("/api/voice", voiceRoutes);
app.use("/api/admin", adminRoutes);

// Must be registered last — Express calls this for any error passed to next()
app.use(errorHandler);
