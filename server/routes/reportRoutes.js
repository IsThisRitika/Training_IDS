
import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";

import {
  getSecurityReport,
  downloadSecurityReport,
} from "../controllers/reportController.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/", getSecurityReport);
router.get("/download", downloadSecurityReport);

export default router;
