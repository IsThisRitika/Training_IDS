import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import winston from "winston";
import AuditLog from "../models/AuditLog.js";

const logDir = path.resolve(process.cwd(), "logs");
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

export const winstonAuditLogger = winston.createLogger({
  level: "info",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  defaultMeta: { service: "sentinel-ids" },
  transports: [
    new winston.transports.File({
      filename: path.join(logDir, "audit.log"),
      maxsize: 5 * 1024 * 1024,
      maxFiles: 3,
    }),
  ],
});

if (process.env.NODE_ENV !== "test") {
  winstonAuditLogger.add(
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.timestamp({ format: "HH:mm:ss" }),
        winston.format.printf(
          ({ timestamp, level, action, actorEmail, details }) =>
            `[${timestamp}] AUDIT ${level.toUpperCase()} ${action || "EVENT"} ${
              actorEmail ? `(${actorEmail})` : ""
            } - ${details || ""}`
        )
      ),
    })
  );
}

let socketBroadcaster = null;

export const registerActivityBroadcaster = (fn) => {
  socketBroadcaster = typeof fn === "function" ? fn : null;
};

export const toAuditDto = (doc) => ({
  id: String(doc._id || doc.id || `${Date.now()}-${Math.random()}`),
  action: doc.action,
  category: doc.category,
  severity: doc.severity,
  actorId: doc.actorId || "",
  actorEmail: doc.actorEmail || "",
  actorName: doc.actorName || "System",
  actorRole: doc.actorRole || "system",
  target: doc.target || "",
  ipAddress: doc.ipAddress || "",
  details: doc.details || "",
  isTest: Boolean(doc.isTest),
  createdAt: doc.createdAt || new Date().toISOString(),
});

/**
 * Writes a structured audit record to Winston, MongoDB (if connected),
 * and emits real-time workspace activity via Socket.IO.
 */
export const logAuditEvent = async (entry) => {
  const normalized = {
    action: entry.action || "UNKNOWN_ACTION",
    category: entry.category || "security",
    severity: entry.severity || "info",
    actorId: entry.actorId ? String(entry.actorId) : "",
    actorEmail: (entry.actorEmail || "").toLowerCase(),
    actorName: entry.actorName || "System",
    actorRole: entry.actorRole || "system",
    target: entry.target || "",
    ipAddress: entry.ipAddress || "",
    details: entry.details || "",
    isTest: Boolean(entry.isTest),
  };

  winstonAuditLogger.info(normalized);

  let savedDto = toAuditDto({
    ...normalized,
    createdAt: new Date().toISOString(),
  });

  if (mongoose.connection.readyState === 1) {
    try {
      const created = await AuditLog.create(normalized);
      savedDto = toAuditDto(created);
    } catch (err) {
      winstonAuditLogger.error({
        action: "AUDIT_DB_PERSIST_FAILED",
        details: err.message,
      });
    }
  }

  if (socketBroadcaster) {
    try {
      socketBroadcaster(savedDto);
    } catch {
      // Non-blocking broadcast
    }
  }

  return savedDto;
};
