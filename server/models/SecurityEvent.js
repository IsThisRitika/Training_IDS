import mongoose from "mongoose";

const securityEventSchema = new mongoose.Schema(
  {
    eventType: {
      type: String,
      enum: [
        "AUTH_FAILURE",
        "AUTH_SUCCESS",
        "BRUTE_FORCE",
        "SUSPICIOUS_LOGIN",
        "SUSPICIOUS_IP",
        "PORT_SCAN",
        "SQL_INJECTION",
        "XSS_ATTEMPT",
        "PRIVILEGE_ESCALATION",
        "ANOMALOUS_TRAFFIC",
        "RATE_LIMIT_EXCEEDED",
      ],
      required: true,
      index: true,
    },

    severity: {
      type: String,
      enum: ["Low", "Medium", "High", "Critical"],
      default: "Low",
      required: true,
      index: true,
    },

    sourceIp: {
      type: String,
      required: true,
      trim: true,
      maxlength: 64,
      index: true,
    },

    destinationIp: {
      type: String,
      trim: true,
      maxlength: 64,
      default: "10.0.0.10",
    },

    targetResource: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "/api/users/login",
    },

    actorEmail: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 254,
      default: "",
    },

    protocol: {
      type: String,
      enum: ["HTTP", "HTTPS", "TCP", "UDP", "SSH", "DNS", "AUTH"],
      default: "HTTP",
    },

    status: {
      type: String,
      enum: ["Open", "Investigating", "Mitigated", "Dismissed"],
      default: "Open",
      index: true,
    },

    summary: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },

    rawPayload: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    source: {
      type: String,
      enum: ["live_auth", "api_ingest", "test_simulation"],
      default: "live_auth",
      index: true,
    },

    isTest: {
      type: Boolean,
      default: false,
      index: true,
    },

    ruleTriggered: {
      type: String,
      trim: true,
      maxlength: 64,
      default: "",
    },

    acknowledgedBy: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

securityEventSchema.index({ createdAt: -1 });
securityEventSchema.index({ sourceIp: 1, eventType: 1, createdAt: -1 });

const SecurityEvent = mongoose.model("SecurityEvent", securityEventSchema);

export default SecurityEvent;
