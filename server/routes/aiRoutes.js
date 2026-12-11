
import express from "express";

import { chatWithAI } from "../controllers/aiController.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

// Only authenticated users can access Gemini AI.
router.post("/chat", authMiddleware, chatWithAI);



export default router;
