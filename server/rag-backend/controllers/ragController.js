
import path from "node:path";
import mongoose from "mongoose";

import KnowledgeDocument from "../models/KnowledgeDocument.js";
import KnowledgeChunk from "../models/KnowledgeChunk.js";

import {
  extractText,
  splitIntoChunks,
} from "../services/documentProcessor.js";

import {
  generateEmbedding,
} from "../services/embeddingService.js";

export const uploadDocument = async (req, res, next) => {
  let document;

  try {
    if (!req.file) {
      return res.status(400).json({
        message: "Please select a document.",
      });
    }

    const extractedText = await extractText(req.file);
    const chunks = splitIntoChunks(extractedText);

    if (!chunks.length) {
      return res.status(400).json({
        message: "No usable text chunks were extracted.",
      });
    }

    document = await KnowledgeDocument.create({
      fileName: path.basename(req.file.originalname),
      originalName: path.basename(req.file.originalname),
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      uploadedBy: req.user.id,
      uploadedByName: req.user.name || "Administrator",
      chunkCount: chunks.length,
      status: "processing",
    });

    const embeddedChunks = [];

    // Process in small batches to avoid overwhelming the API.
    for (let i = 0; i < chunks.length; i += 4) {
      const batch = chunks.slice(i, i + 4);

      const embeddings = await Promise.all(
        batch.map((chunk) =>
          generateEmbedding(chunk, "RETRIEVAL_DOCUMENT")
        )
      );

      batch.forEach((content, index) => {
        embeddedChunks.push({
          documentId: document._id,
          chunkIndex: i + index,
          content,
          embedding: embeddings[index],
        });
      });
    }

    await KnowledgeChunk.insertMany(embeddedChunks);

    document.status = "ready";
    await document.save();

    return res.status(201).json({
      message: "Document processed and indexed successfully.",
      document: {
        id: String(document._id),
        name: document.originalName,
        chunkCount: document.chunkCount,
        status: document.status,
      },
    });
  } catch (error) {
    if (document?._id) {
      await KnowledgeChunk.deleteMany({
        documentId: document._id,
      }).catch(() => {});

      await KnowledgeDocument.deleteOne({
        _id: document._id,
      }).catch(() => {});
    }

    next(error);
  }
};

export const getDocuments = async (_req, res, next) => {
  try {
    const documents = await KnowledgeDocument.find({
      status: "ready",
    })
      .select(
        "originalName mimeType fileSize uploadedByName chunkCount status createdAt"
      )
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      documents: documents.map((document) => ({
        id: String(document._id),
        name: document.originalName,
        mimeType: document.mimeType,
        fileSize: document.fileSize,
        uploadedBy: document.uploadedByName,
        chunkCount: document.chunkCount,
        status: document.status,
        createdAt: document.createdAt,
      })),
    });
  } catch (error) {
    next(error);
  }
};

export const deleteDocument = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid document ID.",
      });
    }

    const document = await KnowledgeDocument.findById(id);

    if (!document) {
      return res.status(404).json({
        message: "Document not found.",
      });
    }

    await KnowledgeChunk.deleteMany({
      documentId: document._id,
    });

    await document.deleteOne();

    return res.status(200).json({
      message: "Document and its knowledge chunks deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};
