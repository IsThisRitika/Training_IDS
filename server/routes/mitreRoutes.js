
import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import { getMitreCatalog } from "../utils/mitreMapper.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/techniques", (_req, res) => {
  res.json({
    count: getMitreCatalog().length,
    techniques: getMitreCatalog(),
  });
});

export default router;
