import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import {
  getScannerTargets,
  runNetworkScan,
  getScanHistory,
} from "../controllers/scannerController.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/targets", getScannerTargets);
router.get("/history", getScanHistory);
router.post("/scan", runNetworkScan);

export default router;
