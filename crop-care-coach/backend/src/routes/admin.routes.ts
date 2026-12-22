import { Router } from "express";
import {
  getAdminOverview,
  listAdminCalls,
  listAdminDiagnoses,
  listAdminUsers,
  updateAdminCallStatus,
} from "../controllers/admin.controller";
import { requireAuth, requireRole } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

// Every admin route requires a valid JWT AND role === "ADMIN".
router.use(requireAuth, requireRole("ADMIN"));

router.get("/overview", asyncHandler(getAdminOverview));
router.get("/users", asyncHandler(listAdminUsers));
router.get("/diagnoses", asyncHandler(listAdminDiagnoses));
router.get("/calls", asyncHandler(listAdminCalls));
router.patch("/calls/:id/status", asyncHandler(updateAdminCallStatus));

export default router;
