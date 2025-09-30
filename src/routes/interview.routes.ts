import { Router } from "express";
import { generateQuestions } from "../controllers/interview.controller";

const router = Router();

router.get("/questions", generateQuestions);

export default router;
