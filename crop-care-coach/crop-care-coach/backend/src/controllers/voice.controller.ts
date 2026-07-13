import { Request, Response } from "express";
import twilio from "twilio";
import { prisma } from "../config/prisma";
import { env } from "../config/env";
import { ttsProvider } from "../services/ttsProvider";

const { VoiceResponse } = twilio.twiml;

// Maps our farmer-facing language codes to Twilio's <Say> voice locale codes.
// Twilio's Say voice covers a good range including Hindi and Tamil directly —
// ttsProvider's audio-file path is for languages outside that list, or once
// you want a more natural/localized voice than Twilio's built-in one.
// Cast to `any` at the call site below: the SDK's exported types don't cleanly
// expose the nested SayLanguage union through its public import paths.
const TWILIO_SAY_LOCALE: Record<string, string> = {
  en: "en-IN",
  hi: "hi-IN",
  ta: "ta-IN",
};

/**
 * Twilio calls this when the outbound call connects. Plays/reads the
 * advisory transcript, then offers to connect to a live expert.
 */
export async function advisoryWebhook(req: Request, res: Response) {
  const callLog = await prisma.callLog.findUnique({ where: { id: req.params.callLogId } });
  const twiml = new VoiceResponse();

  if (!callLog || !callLog.transcript) {
    twiml.say("Sorry, we could not find your advisory. Please try again later.");
    twiml.hangup();
    res.type("text/xml").send(twiml.toString());
    return;
  }

  const audioUrl = await ttsProvider.synthesize(callLog.transcript, callLog.language);

  const gather = twiml.gather({
    numDigits: 1,
    action: `/api/voice/connect-expert/${callLog.id}`,
    method: "POST",
    timeout: 8,
  });

  if (audioUrl) {
    gather.play(audioUrl);
  } else {
    gather.say(
      { language: (TWILIO_SAY_LOCALE[callLog.language] ?? "en-IN") as never },
      callLog.transcript
    );
  }

  // Runs only if the farmer doesn't press anything during <Gather>
  twiml.say("Thank you. Goodbye.");
  twiml.hangup();

  res.type("text/xml").send(twiml.toString());
}

/**
 * Twilio calls this after <Gather> collects a keypress from advisoryWebhook.
 */
export async function connectExpertWebhook(req: Request, res: Response) {
  const digits = req.body.Digits;
  const twiml = new VoiceResponse();

  if (digits === "1") {
    const expertNumber = env.EXPERT_FALLBACK_NUMBER;
    if (expertNumber) {
      await prisma.callLog.update({
        where: { id: req.params.callLogId },
        data: { type: "LIVE_EXPERT" },
      });
      twiml.say("Connecting you to an expert now.");
      twiml.dial(expertNumber);
    } else {
      twiml.say("Sorry, no expert is available to connect right now. We will call you back soon.");
      twiml.hangup();
    }
  } else {
    twiml.say("Thank you. Goodbye.");
    twiml.hangup();
  }

  res.type("text/xml").send(twiml.toString());
}

// Twilio's Call Status values -> our internal enum
const STATUS_MAP: Record<string, string> = {
  queued: "QUEUED",
  ringing: "IN_PROGRESS",
  "in-progress": "IN_PROGRESS",
  completed: "COMPLETED",
  busy: "FAILED",
  failed: "FAILED",
  "no-answer": "FAILED",
  canceled: "FAILED",
};

/**
 * Twilio's statusCallback webhook — updates our CallLog as the call
 * progresses through Twilio's lifecycle (queued -> ringing -> completed, etc).
 */
export async function statusWebhook(req: Request, res: Response) {
  const callSid = req.body.CallSid;
  const twilioStatus = req.body.CallStatus;
  const mapped = STATUS_MAP[twilioStatus];

  if (callSid && mapped) {
    await prisma.callLog.updateMany({
      where: { externalCallSid: callSid },
      data: { status: mapped as never },
    });
  }

  res.sendStatus(200);
}
