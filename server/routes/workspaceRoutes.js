import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import {
  getActivityFeed,
  getChatHistory,
  postChatMessage,
} from "../controllers/workspaceController.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/activity", getActivityFeed);
router.get("/chat", getChatHistory);
router.post("/chat", postChatMessage);

export default router;
