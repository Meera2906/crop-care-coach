/**
 * Protected CLI script to create or promote an ADMIN account.
 * Public registration NEVER accepts ADMIN/EXPERT roles.
 *
 * Usage (from backend/):
 *   $env:ADMIN_PHONE="9999000001"
 *   $env:ADMIN_PASSWORD="your-strong-password"
 *   $env:ADMIN_NAME="Operations Admin"
 *   npx ts-node prisma/seed-admin.ts
 */
import "dotenv/config";
import { prisma } from "../src/config/prisma";
import { hashPassword } from "../src/utils/password";

async function main() {
  const phone = process.env.ADMIN_PHONE?.trim();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || "Operations Admin";

  if (!phone || !password || password.length < 8) {
    console.error("ERROR: Set ADMIN_PHONE and ADMIN_PASSWORD (min 8 chars) in environment.");
    process.exit(1);
  }

  const passwordHash = await hashPassword(password);
  const admin = await prisma.user.upsert({
    where: { phone },
    update: { name, passwordHash, role: "ADMIN" },
    create: { name, phone, passwordHash, preferredLanguage: "en", role: "ADMIN" },
    select: { id: true, name: true, phone: true, role: true },
  });

  console.log("Admin account ready:", admin);
}

main()
  .catch((err) => {
    console.error("Failed to seed admin:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
