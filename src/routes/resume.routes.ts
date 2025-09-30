import { Router } from "express";
import upload from "../middlewares/uploads";
import { uploadResumeAI } from "../controllers/resume.controller";

const router = Router();

router.post("/parse", upload.single("file"), uploadResumeAI);

export default router;
