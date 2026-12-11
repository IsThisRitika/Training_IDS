
import express from "express";

import upload from "../middleware/upload.js";
import { uploadAssignment } from "../controllers/uploadController.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(authMiddleware);

router.post(
  "/assignment",
  (req, res, next) => {
    upload.single("assignment")(req, res, (error) => {
      if (error) {
        if (error.code === "LIMIT_FILE_SIZE") {
          return res.status(400).json({
            message: "Image must be smaller than 5 MB.",
          });
        }

        return res.status(400).json({
          message: error.message,
        });
      }

      next();
    });
  },
  uploadAssignment
);

export default router;
