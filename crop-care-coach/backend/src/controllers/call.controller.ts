import { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { env } from "../config/env";
import { HttpError } from "../middleware/errorHandler";
import { isTwilioConfigured, twilioClient } from "../services/twilioClient";
import { buildAdvisoryScript } from "../services/advisoryScript";
import { translationProvider } from "../services/translationProvider";

const triggerCallSchema = z
  .object({
    diagnosisId: z.string().uuid().optional(),
    // Defaults to AUTOMATED_ADVISORY; caller can request LIVE_EXPERT directly
    // (e.g. the farmer taps "talk to an expert now" or the global SOS button).
    callType: z.enum(["AUTOMATED_ADVISORY", "LIVE_EXPERT"]).default("AUTOMATED_ADVISORY"),
  })
  .refine((data) => data.callType === "LIVE_EXPERT" || Boolean(data.diagnosisId), {
    message: "diagnosisId is required for AUTOMATED_ADVISORY calls",
    path: ["diagnosisId"],
  });

export async function triggerCall(req: Request, res: Response) {
  const parsed = triggerCallSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new HttpError(400, parsed.error.issues.map((i) => i.message).join(", "));
  }
  const { diagnosisId, callType } = parsed.data;

  const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
  if (!user) throw new HttpError(401, "User not found");

  let diagnosis = null;
  if (diagnosisId) {
    diagnosis = await prisma.diagnosis.findFirst({
      where: { id: diagnosisId, userId: user.id },
    });
    if (!diagnosis) throw new HttpError(404, "Diagnosis not found");
  }

  const englishScript = diagnosis
    ? buildAdvisoryScript({
        crop: diagnosis.crop,
        condition: diagnosis.condition,
        confidence: diagnosis.confidence,
        lowConfidence: diagnosis.lowConfidence,
      })
    : "You requested an emergency call with an agriculture expert. Press 1 now to connect, or we will call you back shortly.";
  const transcript = await translationProvider.translate(englishScript, user.preferredLanguage);

  // Effective call type: force LIVE_EXPERT if the model wasn't confident or no
  // diagnosis was attached, regardless of what the caller asked for — this is
  // a safety floor, not a suggestion.
  const effectiveType = !diagnosis || diagnosis.lowConfidence ? "LIVE_EXPERT" : callType;

  const callLog = await prisma.callLog.create({
    data: {
      userId: user.id,
      diagnosisId: diagnosis?.id,
      type: effectiveType,
      language: user.preferredLanguage,
      transcript,
      status: "QUEUED",
      simulated: !isTwilioConfigured,
    },
  });

  if (!isTwilioConfigured || !twilioClient) {
    console.log(
      `[SIMULATED CALL] to=${user.phone} lang=${user.preferredLanguage} type=${effectiveType}\n` +
        `transcript: ${transcript}`
    );
    const updated = await prisma.callLog.update({
      where: { id: callLog.id },
      data: { status: "COMPLETED" },
    });
    return res.status(201).json({ callLog: updated, simulated: true });
  }

  try {
    const call = await twilioClient.calls.create({
      to: user.phone,
      from: env.TWILIO_PHONE_NUMBER!,
      url: `${env.PUBLIC_BASE_URL}/api/voice/advisory/${callLog.id}`,
      statusCallback: `${env.PUBLIC_BASE_URL}/api/voice/status`,
      statusCallbackEvent: ["initiated", "ringing", "answered", "completed"],
    });

    const updated = await prisma.callLog.update({
      where: { id: callLog.id },
      data: { externalCallSid: call.sid, status: "IN_PROGRESS" },
    });
    res.status(201).json({ callLog: updated, simulated: false });
  } catch (err) {
    await prisma.callLog.update({ where: { id: callLog.id }, data: { status: "FAILED" } });
    console.error("Twilio call creation failed:", err);
    throw new HttpError(502, "Could not place the call — see server logs");
  }
}

export async function listCalls(req: Request, res: Response) {
  const calls = await prisma.callLog.findMany({
    where: { userId: req.user!.userId },
    orderBy: { createdAt: "desc" },
    include: { diagnosis: true },
  });
  res.json(calls);
}
