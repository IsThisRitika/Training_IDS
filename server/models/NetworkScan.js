
import mongoose from "mongoose";

const openPortSchema = new mongoose.Schema(
  {
    port: {
      type: Number,
      required: true,
    },
    protocol: {
      type: String,
      default: "TCP",
    },
    service: {
      type: String,
      required: true,
    },
    state: {
      type: String,
      default: "open",
    },
    risk: {
      type: String,
      enum: ["Normal", "Exposed", "Suspicious"],
      default: "Normal",
    },
    exposure: {
      type: String,
      enum: ["Loopback", "LocalNetwork"],
      default: "Loopback",
    },
    banner: {
      type: String,
      default: "",
      maxlength: 200,
    },
    recommendation: {
      type: String,
      default: "",
    },
    remediationStatus: {
      type: String,
      enum: ["Not Started", "In Progress", "Resolved"],
      default: "Not Started",
    },
    remediationNotes: {
      type: String,
      default: "",
      maxlength: 1000,
    },
    remediationUpdatedBy: {
      type: String,
      default: "",
    },
    remediationUpdatedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false }
);

const networkScanSchema = new mongoose.Schema(
  {
    target: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    profile: {
      type: String,
      enum: ["quick", "standard", "custom"],
      default: "quick",
    },
    initiatedBy: {
      type: String,
      required: true,
      trim: true,
    },
    portsScanned: {
      type: Number,
      required: true,
    },
    openPortsCount: {
      type: Number,
      default: 0,
    },
    suspiciousCount: {
      type: Number,
      default: 0,
    },
    exposedCount: {
      type: Number,
      default: 0,
    },
    durationMs: {
      type: Number,
      default: 0,
    },
    openPorts: {
      type: [openPortSchema],
      default: [],
    },
  },
  { timestamps: true }
);

networkScanSchema.index({ createdAt: -1 });
networkScanSchema.index({ target: 1, createdAt: -1 });

export default mongoose.model("NetworkScan", networkScanSchema);
