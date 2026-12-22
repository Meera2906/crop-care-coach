import { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { HttpError } from "../middleware/errorHandler";

const updateCallStatusSchema = z.object({
  status: z.enum(["QUEUED", "IN_PROGRESS", "COMPLETED", "FAILED"]),
});

export async function getAdminOverview(_req: Request, res: Response) {
  const [
    totalUsers,
    farmerCount,
    totalDiagnoses,
    lowConfidenceDiagnoses,
    totalDiaryEntries,
    totalCalls,
    liveExpertCalls,
    pendingCalls,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { role: "FARMER" } }),
    prisma.diagnosis.count(),
    prisma.diagnosis.count({ where: { lowConfidence: true } }),
    prisma.diaryEntry.count(),
    prisma.callLog.count(),
    prisma.callLog.count({ where: { type: "LIVE_EXPERT" } }),
    prisma.callLog.count({ where: { status: { in: ["QUEUED", "IN_PROGRESS"] } } }),
  ]);

  res.json({
    users: totalUsers,
    farmers: farmerCount,
    diagnoses: totalDiagnoses,
    lowConfidenceDiagnoses,
    diaryEntries: totalDiaryEntries,
    calls: totalCalls,
    liveExpertCalls,
    pendingCalls,
  });
}

export async function listAdminUsers(_req: Request, res: Response) {
  // Never select or return passwordHash.
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      phone: true,
      preferredLanguage: true,
      role: true,
      createdAt: true,
      _count: {
        select: { diagnoses: true, diaryEntries: true, callLogs: true },
      },
    },
  });
  res.json(users);
}

export async function listAdminDiagnoses(req: Request, res: Response) {
  const lowConfidenceOnly = req.query.lowConfidence === "true";
  const diagnoses = await prisma.diagnosis.findMany({
    where: lowConfidenceOnly ? { lowConfidence: true } : undefined,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      user: { select: { id: true, name: true, phone: true, preferredLanguage: true } },
    },
  });
  res.json(diagnoses);
}

export async function listAdminCalls(req: Request, res: Response) {
  const statusFilter =
    typeof req.query.status === "string" &&
    ["QUEUED", "IN_PROGRESS", "COMPLETED", "FAILED"].includes(req.query.status)
      ? (req.query.status as "QUEUED" | "IN_PROGRESS" | "COMPLETED" | "FAILED")
      : undefined;

  const calls = await prisma.callLog.findMany({
    where: statusFilter ? { status: statusFilter } : undefined,
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      user: { select: { id: true, name: true, phone: true, preferredLanguage: true } },
      diagnosis: {
        select: { id: true, crop: true, condition: true, confidence: true, lowConfidence: true },
      },
    },
  });
  res.json(calls);
}

export async function updateAdminCallStatus(req: Request, res: Response) {
  const parsed = updateCallStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new HttpError(400, parsed.error.issues.map((i) => i.message).join(", "));
  }

  const existing = await prisma.callLog.findUnique({ where: { id: req.params.id } });
  if (!existing) throw new HttpError(404, "Call log not found");

  const updated = await prisma.callLog.update({
    where: { id: req.params.id },
    data: { status: parsed.data.status },
    include: {
      user: { select: { id: true, name: true, phone: true, preferredLanguage: true } },
      diagnosis: {
        select: { id: true, crop: true, condition: true, confidence: true, lowConfidence: true },
      },
    },
  });
  res.json(updated);
}
