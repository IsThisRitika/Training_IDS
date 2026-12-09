import mongoose from "mongoose";

const openPortSchema = new mongoose.Schema(
  {
    port: { type: Number, required: true },
    protocol: { type: String, default: "TCP" },
    service: { type: String, required: true },
    state: { type: String, default: "open" },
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
    banner: { type: String, default: "", maxlength: 200 },
    recommendation: { type: String, default: "" },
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

const NetworkScan = mongoose.model("NetworkScan", networkScanSchema);

export default NetworkScan;
