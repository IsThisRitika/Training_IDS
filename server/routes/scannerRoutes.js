import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";

import {
  getScannerTargets,
  runNetworkScan,
  getScanHistory,
} from "../controllers/scannerController.js";

import {
  importLocalScanResults,
} from "../controllers/scanImportController.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/targets", getScannerTargets);
router.get("/history", getScanHistory);
router.post("/scan", runNetworkScan);
router.post("/import", importLocalScanResults);

export default router;