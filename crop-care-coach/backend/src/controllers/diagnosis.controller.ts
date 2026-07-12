import { Request, Response } from "express";
import axios from "axios";
import FormData from "form-data";
import { prisma } from "../config/prisma";
import { env } from "../config/env";
import { HttpError } from "../middleware/errorHandler";

/**
 * Accepts a multipart image (via multer, req.file), forwards it to the
 * ml-service /predict endpoint, and stores the diagnosis linked to the
 * requesting user. The heavy compression is expected to already have
 * happened client-side — this just relays what it receives.
 */
export async function diagnoseImage(req: Request, res: Response) {
  if (!req.file) {
    throw new HttpError(400, "No image file provided (expected field name 'image')");
  }

  const form = new FormData();
  form.append("image", req.file.buffer, {
    filename: req.file.originalname || "upload.jpg",
    contentType: req.file.mimetype,
  });

  let mlResponse;
  try {
    mlResponse = await axios.post(`${env.ML_SERVICE_URL}/predict`, form, {
      headers: form.getHeaders(),
      timeout: 15_000,
    });
  } catch (err) {
    if (axios.isAxiosError(err) && err.response) {
      throw new HttpError(
        err.response.status,
        err.response.data?.detail ?? "ML service rejected the image"
      );
    }
    throw new HttpError(502, "Could not reach the diagnosis model service");
  }

  const { prediction, low_confidence, advisory_key } = mlResponse.data;

  const diagnosis = await prisma.diagnosis.create({
    data: {
      userId: req.user!.userId,
      label: prediction.label,
      crop: prediction.crop,
      condition: prediction.condition,
      confidence: prediction.confidence,
      lowConfidence: low_confidence,
      advisoryKey: advisory_key,
    },
  });

  res.status(201).json({
    diagnosis,
    // Surfaced directly so the frontend/call-orchestration layer can decide
    // immediately whether to trigger an automated call or route to a live expert.
    routeToExpert: low_confidence,
  });
}

export async function listDiagnoses(req: Request, res: Response) {
  const diagnoses = await prisma.diagnosis.findMany({
    where: { userId: req.user!.userId },
    orderBy: { createdAt: "desc" },
  });
  res.json(diagnoses);
}
