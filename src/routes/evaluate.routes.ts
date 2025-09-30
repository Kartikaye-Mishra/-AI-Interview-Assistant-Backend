import { Router } from "express";
import { evaluateAnswers } from "../controllers/evaluate.controller";

const router = Router();

router.post("/", evaluateAnswers);

export default router;
