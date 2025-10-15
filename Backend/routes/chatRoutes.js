import express from "express";
import { analyzeEmotion } from "../controllers/chatController.js";

const router = express.Router();

router.post("/analyze", analyzeEmotion);

export default router;