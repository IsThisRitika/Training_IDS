
import express from "express";

import authMiddleware from "../../middleware/authMiddleware.js";
import authorizeRoles from "../../middleware/roleMiddleware.js";

import upload from "../middleware/upload.js";

import {
  uploadDocument,
  getDocuments,
  deleteDocument,
} from "../controllers/ragController.js";

const router = express.Router();

router.use(authMiddleware);

const handleDocumentUpload = (req, res, next) => {
  upload.single("document")(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        message:
          error.code === "LIMIT_FILE_SIZE"
            ? "Document must be smaller than 10 MB."
            : error.message,
      });
    }

    next();
  });
};

// Only administrators can upload knowledge documents.
router.post(
  "/documents",
  authorizeRoles("admin"),
  handleDocumentUpload,
  uploadDocument
);

// Only administrators can view the document management list.
router.get(
  "/documents",
  authorizeRoles("admin"),
  getDocuments
);

// Only administrators can delete knowledge documents.
router.delete(
  "/documents/:id",
  authorizeRoles("admin"),
  deleteDocument
);

export default router;
