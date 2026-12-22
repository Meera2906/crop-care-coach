const test = require("node:test");
const assert = require("node:assert/strict");

// Ensure required env vars exist before importing dist modules that validate env at boot.
process.env.DATABASE_URL = process.env.DATABASE_URL || "postgresql://user:pass@localhost:5432/ccc_test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-key-at-least-16-chars";

const { register, registerSchema } = require("../dist/controllers/auth.controller");
const { prisma } = require("../dist/config/prisma");

test("registerSchema ignores client-supplied role field", () => {
  const expertAttempt = registerSchema.safeParse({
    name: "Attacker",
    phone: "9876543210",
    password: "password123",
    role: "EXPERT",
  });
  assert.equal(expertAttempt.success, true);
  assert.equal("role" in expertAttempt.data, false);

  const adminAttempt = registerSchema.safeParse({
    name: "Attacker",
    phone: "9876543210",
    password: "password123",
    role: "ADMIN",
  });
  assert.equal(adminAttempt.success, true);
  assert.equal("role" in adminAttempt.data, false);
});

for (const attemptedRole of ["EXPERT", "ADMIN"]) {
  test(`register() always assigns FARMER when caller sends role=${attemptedRole}`, async () => {
    const origFindUnique = prisma.user.findUnique;
    const origCreate = prisma.user.create;

    let capturedData = null;
    prisma.user.findUnique = async () => null;
    prisma.user.create = async ({ data }) => {
      capturedData = data;
      return {
        id: "00000000-0000-0000-0000-000000000001",
        name: data.name,
        phone: data.phone,
        role: data.role,
      };
    };

    try {
      const req = {
        body: {
          name: "Test User",
          phone: "9876543210",
          password: "password123",
          preferredLanguage: "hi",
          role: attemptedRole,
        },
      };

      let statusCode = null;
      let jsonBody = null;
      const res = {
        status(code) {
          statusCode = code;
          return this;
        },
        json(body) {
          jsonBody = body;
          return this;
        },
      };

      await register(req, res);

      assert.equal(statusCode, 201);
      assert.equal(capturedData.role, "FARMER");
      assert.equal(jsonBody.user.role, "FARMER");
    } finally {
      prisma.user.findUnique = origFindUnique;
      prisma.user.create = origCreate;
    }
  });
}
