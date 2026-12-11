
import mongoose from "mongoose";

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
    },
    description: {
      type: String,
      default: "",
      maxlength: 5000,
    },
    severity: {
      type: String,
      enum: ["Critical", "High", "Medium", "Low"],
      default: "Medium",
    },
    status: {
      type: String,
      enum: [
        "Open",
        "Investigating",
        "Contained",
        "Resolved",
        "Closed",
      ],
      default: "Open",
    },
    category: {
      type: String,
      default: "Security Event",
    },
    source: {
      type: String,
      default: "Manual",
    },
    sourceEventId: {
      type: String,
      default: "",
    },
    assignedTo: {
      type: String,
      default: "",
    },
    createdBy: {
      type: String,
      required: true,
    },
    affectedAsset: {
      type: String,
      default: "",
    },
    isTest: {
      type: Boolean,
      default: false,
    },
    mitreTechniques: [
      {
        techniqueId: String,
        techniqueName: String,
        tactic: String,
        confidence: String,
      },
    ],
    timeline: [
      {
        action: String,
        details: String,
        actor: String,
        timestamp: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    remediation: {
      type: String,
      default: "",
      maxlength: 5000,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

incidentSchema.index({ status: 1, severity: 1, createdAt: -1 });
incidentSchema.index({ assignedTo: 1 });

export default mongoose.model("Incident", incidentSchema);
