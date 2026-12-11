
import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";

import {
  getAssetInventory,
  compareScans,
  updatePortRemediation,
  getScanHistoryForInsights,
} from "../controllers/scanInsightsController.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/assets", getAssetInventory);
router.get("/history", getScanHistoryForInsights);
router.get("/compare", compareScans);
router.patch(
  "/:scanId/ports/:port/remediation",
  updatePortRemediation
);

export default router;
