import { Router } from "express";
import {
  listEntries,
  getEntry,
  createEntry,
  updateEntry,
  deleteEntry,
} from "../controllers/diary.controller";
import { requireAuth } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

router.use(requireAuth);

router.get("/", asyncHandler(listEntries));
router.get("/:id", asyncHandler(getEntry));
router.post("/", asyncHandler(createEntry));
router.patch("/:id", asyncHandler(updateEntry));
router.delete("/:id", asyncHandler(deleteEntry));

export default router;
