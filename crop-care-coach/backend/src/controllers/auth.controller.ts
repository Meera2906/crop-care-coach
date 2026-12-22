import { Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { hashPassword, comparePassword } from "../utils/password";
import { signToken } from "../utils/jwt";
import { HttpError } from "../middleware/errorHandler";

export const registerSchema = z.object({
  name: z.string().min(1),
  phone: z.string().min(8).max(15),
  password: z.string().min(6),
  preferredLanguage: z.string().default("en"),
});

export const loginSchema = z.object({
  phone: z.string().min(8).max(15),
  password: z.string().min(1),
});

export async function register(req: Request, res: Response) {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new HttpError(400, parsed.error.issues.map((i) => i.message).join(", "));
  }
  const { name, phone, password, preferredLanguage } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { phone } });
  if (existing) {
    throw new HttpError(409, "An account with this phone number already exists");
  }

  const passwordHash = await hashPassword(password);
  // Public registration must always assign FARMER — never trust client-supplied role.
  const user = await prisma.user.create({
    data: { name, phone, passwordHash, preferredLanguage, role: "FARMER" },
  });

  const token = signToken({ userId: user.id, role: user.role });
  res.status(201).json({
    token,
    user: { id: user.id, name: user.name, phone: user.phone, role: user.role },
  });
}

export async function login(req: Request, res: Response) {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new HttpError(400, parsed.error.issues.map((i) => i.message).join(", "));
  }
  const { phone, password } = parsed.data;

  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user || !(await comparePassword(password, user.passwordHash))) {
    throw new HttpError(401, "Invalid phone number or password");
  }

  const token = signToken({ userId: user.id, role: user.role });
  res.json({
    token,
    user: { id: user.id, name: user.name, phone: user.phone, role: user.role },
  });
}
