import { Router } from "express";
import { triggerCall, listCalls } from "../controllers/call.controller";
import { requireAuth } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

router.use(requireAuth);

router.post("/trigger", asyncHandler(triggerCall));
router.get("/", asyncHandler(listCalls));

export default router;
