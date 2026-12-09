import mongoose from "mongoose";
import AuditLog from "../models/AuditLog.js";
import ChatMessage from "../models/ChatMessage.js";
import { logAuditEvent, toAuditDto } from "../utils/auditLogger.js";
import { getClientIp } from "./securityController.js";

const toChatDto = (doc) => ({
  id: String(doc._id),
  room: doc.room,
  senderId: doc.senderId,
  senderName: doc.senderName,
  senderEmail: doc.senderEmail,
  senderRole: doc.senderRole,
  senderTeam: doc.senderTeam,
  message: doc.message,
  createdAt: doc.createdAt,
});

export const getActivityFeed = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json({
        logs: [],
        dbAvailable: false,
      });
    }

    const { category = "", severity = "", limit = "40" } = req.query;
    const filter = {};

    if (
      category &&
      ["auth", "security", "incident", "admin", "scanner", "chat"].includes(
        category
      )
    ) {
      filter.category = category;
    }

    if (severity && ["info", "warning", "critical"].includes(severity)) {
      filter.severity = severity;
    }

    const parsedLimit = Math.min(Math.max(parseInt(limit, 10) || 40, 1), 100);
    const logs = await AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .limit(parsedLimit);

    res.json({
      dbAvailable: true,
      logs: logs.map(toAuditDto),
    });
  } catch (error) {
    next(error);
  }
};

export const getChatHistory = async (req, res, next) => {
  try {
    const room = req.query.room === "admin" ? "admin" : "workspace";

    if (room === "admin" && req.user?.role !== "admin") {
      await logAuditEvent({
        action: "UNAUTHORIZED_ROOM_ACCESS",
        category: "chat",
        severity: "warning",
        actorId: req.user?.id,
        actorEmail: req.user?.email,
        actorName: req.user?.name,
        actorRole: req.user?.role,
        target: "chat:admin",
        ipAddress: getClientIp(req),
        details: "Non-admin user attempted to read private admin chat history.",
      });
      return res.status(403).json({
        message: "Access denied. Admin role required for private admin channel.",
      });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.json({
        messages: [],
        dbAvailable: false,
      });
    }

    const messages = await ChatMessage.find({ room })
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({
      dbAvailable: true,
      messages: messages.reverse().map(toChatDto),
    });
  } catch (error) {
    next(error);
  }
};

export const postChatMessage = async (req, res, next) => {
  try {
    const room = req.body?.room === "admin" ? "admin" : "workspace";
    const text = typeof req.body?.message === "string" ? req.body.message.trim() : "";

    if (!text || text.length > 1000) {
      return res.status(400).json({
        message: "Message must be between 1 and 1000 characters.",
      });
    }

    if (room === "admin" && req.user?.role !== "admin") {
      await logAuditEvent({
        action: "UNAUTHORIZED_ROOM_ACCESS",
        category: "chat",
        severity: "warning",
        actorId: req.user?.id,
        actorEmail: req.user?.email,
        actorName: req.user?.name,
        actorRole: req.user?.role,
        target: "chat:admin",
        ipAddress: getClientIp(req),
        details: "Non-admin user attempted to post in private admin chat.",
      });
      return res.status(403).json({
        message: "Access denied. Admin role required.",
      });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        message: "Database temporarily unavailable.",
      });
    }

    const created = await ChatMessage.create({
      room,
      senderId: req.user.id,
      senderName: req.user.name,
      senderEmail: req.user.email,
      senderRole: req.user.role,
      senderTeam: req.user.house || "SOC",
      message: text,
    });

    res.status(201).json({
      message: toChatDto(created),
    });
  } catch (error) {
    next(error);
  }
};
