
import express from "express";

import authMiddleware from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/roleMiddleware.js";

import {
  overview,
  students,
  assignments,
  getAnnouncements,
  createAnnouncement,
  deleteAnnouncement,
} from "../controllers/adminController.js";

const router = express.Router();

router.use(authMiddleware);
router.use(authorizeRoles("admin"));

router.get("/overview", overview);
router.get("/students", students);
router.get("/assignments", assignments);

router.get("/announcements", getAnnouncements);
router.post("/announcements", createAnnouncement);
router.delete("/announcements/:id", deleteAnnouncement);

export default router;
