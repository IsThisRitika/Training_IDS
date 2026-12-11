import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
      index: true,
    },
    category: {
      type: String,
      enum: ["auth", "security", "incident", "admin", "scanner", "chat"],
      default: "security",
      index: true,
    },
    severity: {
      type: String,
      enum: ["info", "warning", "critical"],
      default: "info",
      index: true,
    },
    actorId: {
      type: String,
      default: "",
    },
    actorEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },
    actorName: {
      type: String,
      trim: true,
      default: "System",
    },
    actorRole: {
      type: String,
      default: "system",
    },
    target: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },
    ipAddress: {
      type: String,
      trim: true,
      maxlength: 64,
      default: "",
    },
    details: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    isTest: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });

const AuditLog = mongoose.model("AuditLog", auditLogSchema);

export default AuditLog;
