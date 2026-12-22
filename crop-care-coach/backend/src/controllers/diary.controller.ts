import { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { HttpError } from "../middleware/errorHandler";

const createEntrySchema = z.object({
  cropName: z.string().min(1),
  note: z.string().min(1),
  imageUrl: z.string().url().optional(),
  diagnosisId: z.string().uuid().optional(),
});

const updateEntrySchema = createEntrySchema.partial();

export async function listEntries(req: Request, res: Response) {
  const entries = await prisma.diaryEntry.findMany({
    where: { userId: req.user!.userId },
    orderBy: { createdAt: "desc" },
    include: { diagnosis: true },
  });
  res.json(entries);
}

export async function getEntry(req: Request, res: Response) {
  const entry = await prisma.diaryEntry.findFirst({
    where: { id: req.params.id, userId: req.user!.userId },
    include: { diagnosis: true },
  });
  if (!entry) throw new HttpError(404, "Diary entry not found");
  res.json(entry);
}

export async function createEntry(req: Request, res: Response) {
  const parsed = createEntrySchema.safeParse(req.body);
  if (!parsed.success) {
    throw new HttpError(400, parsed.error.issues.map((i) => i.message).join(", "));
  }

  if (parsed.data.diagnosisId) {
    const diagnosis = await prisma.diagnosis.findFirst({
      where: { id: parsed.data.diagnosisId, userId: req.user!.userId },
    });
    if (!diagnosis) throw new HttpError(404, "Diagnosis not found");
  }

  const entry = await prisma.diaryEntry.create({
    data: { ...parsed.data, userId: req.user!.userId },
  });
  res.status(201).json(entry);
}

export async function updateEntry(req: Request, res: Response) {
  const parsed = updateEntrySchema.safeParse(req.body);
  if (!parsed.success) {
    throw new HttpError(400, parsed.error.issues.map((i) => i.message).join(", "));
  }

  const existing = await prisma.diaryEntry.findFirst({
    where: { id: req.params.id, userId: req.user!.userId },
  });
  if (!existing) throw new HttpError(404, "Diary entry not found");

  if (parsed.data.diagnosisId) {
    const diagnosis = await prisma.diagnosis.findFirst({
      where: { id: parsed.data.diagnosisId, userId: req.user!.userId },
    });
    if (!diagnosis) throw new HttpError(404, "Diagnosis not found");
  }

  const entry = await prisma.diaryEntry.update({
    where: { id: req.params.id },
    data: parsed.data,
  });
  res.json(entry);
}

export async function deleteEntry(req: Request, res: Response) {
  const existing = await prisma.diaryEntry.findFirst({
    where: { id: req.params.id, userId: req.user!.userId },
  });
  if (!existing) throw new HttpError(404, "Diary entry not found");

  await prisma.diaryEntry.delete({ where: { id: req.params.id } });
  res.status(204).send();
}
