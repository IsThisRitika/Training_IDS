
import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";

import {
  listIncidents,
  createIncident,
  updateIncident,
  getIncidentSummary,
} from "../controllers/incidentController.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/", listIncidents);
router.get("/summary", getIncidentSummary);
router.post("/", createIncident);
router.patch("/:id", updateIncident);

export default router;
