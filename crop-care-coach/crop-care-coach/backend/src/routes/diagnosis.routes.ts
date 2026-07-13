import { Router } from "express";
import multer from "multer";
import { diagnoseImage, listDiagnoses } from "../controllers/diagnosis.controller";
import { requireAuth } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

// Memory storage — image is small (client compresses before send) and we only
// need it transiently to relay to the ML service, not to keep it on disk here.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 1_000_000 }, // 1MB hard cap; ml-service enforces its own tighter limit too
});

router.use(requireAuth);

router.post("/", upload.single("image"), asyncHandler(diagnoseImage));
router.get("/", asyncHandler(listDiagnoses));

export default router;
