import { PrismaClient } from "@prisma/client";

// Avoids exhausting DB connections from hot-reload in dev (ts-node-dev restarts).
declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

export const prisma = global.__prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  global.__prisma = prisma;
}
