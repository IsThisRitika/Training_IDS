import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import {
  streamAlerts,
  getSecurityOverview,
  getSecurityEvents,
  ingestSecurityEvent,
  simulateTestScenario,
  updateEventStatus,
} from "../controllers/securityController.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/stream", streamAlerts);
router.get("/overview", getSecurityOverview);
router.get("/events", getSecurityEvents);
router.post("/events", ingestSecurityEvent);
router.post("/simulate", simulateTestScenario);
router.patch("/events/:id/status", updateEventStatus);

export default router;
