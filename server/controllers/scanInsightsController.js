
import mongoose from "mongoose";
import NetworkScan from "../models/NetworkScan.js";
import { logAuditEvent } from "../utils/auditLogger.js";

const calculateAssetRisk = (ports = []) => {
  let score = 0;

  for (const port of ports) {
    if (port.risk === "Suspicious") score += 20;
    else if (port.risk === "Exposed") score += 8;

    if ([23, 2375, 4444, 5555].includes(port.port)) score += 15;
    if ([445, 3389, 5900, 6379, 9200, 27017].includes(port.port)) {
      score += 10;
    }
  }

  return Math.min(100, score);
};

const getRiskLevel = (score) => {
  if (score >= 70) return "Critical";
  if (score >= 40) return "High";
  if (score >= 20) return "Medium";
  return "Low";
};

export const getAssetInventory = async (req, res, next) => {
  try {
    const scans = await NetworkScan.find()
      .sort({ createdAt: -1 })
      .limit(500)
      .lean();

    const assets = new Map();

    for (const scan of scans) {
      if (assets.has(scan.target)) continue;

      const ports = scan.openPorts || [];
      const riskScore = calculateAssetRisk(ports);

      assets.set(scan.target, {
        assetId: scan.target,
        target: scan.target,
        latestScanId: String(scan._id),
        lastSeen: scan.createdAt,
        profile: scan.profile,
        portsScanned: scan.portsScanned,
        openPortsCount: ports.length,
        suspiciousCount: ports.filter(
          (p) => p.risk === "Suspicious"
        ).length,
        exposedCount: ports.filter(
          (p) => p.risk === "Exposed"
        ).length,
        riskScore,
        riskLevel: getRiskLevel(riskScore),
        openPorts: ports,
      });
    }

    res.json({
      count: assets.size,
      assets: [...assets.values()],
    });
  } catch (error) {
    next(error);
  }
};

export const compareScans = async (req, res, next) => {
  try {
    const { firstScanId, secondScanId } = req.query;

    if (
      !mongoose.isValidObjectId(firstScanId) ||
      !mongoose.isValidObjectId(secondScanId)
    ) {
      return res.status(400).json({
        message: "Two valid scan IDs are required.",
      });
    }

    if (firstScanId === secondScanId) {
      return res.status(400).json({
        message: "Choose two different scans.",
      });
    }

    const [first, second] = await Promise.all([
      NetworkScan.findById(firstScanId).lean(),
      NetworkScan.findById(secondScanId).lean(),
    ]);

    if (!first || !second) {
      return res.status(404).json({
        message: "One or both scans were not found.",
      });
    }

    if (first.target !== second.target) {
      return res.status(400).json({
        message: "Scans must belong to the same target.",
      });
    }

    const makeMap = (ports = []) =>
      new Map(
        ports.map((p) => [
          `${p.protocol}/${p.port}`,
          p,
        ])
      );

    const oldPorts = makeMap(first.openPorts);
    const newPortsMap = makeMap(second.openPorts);

    const newPorts = [];
    const closedPorts = [];
    const unchangedPorts = [];

    for (const [key, port] of newPortsMap) {
      if (!oldPorts.has(key)) {
        newPorts.push(port);
      } else {
        unchangedPorts.push(port);
      }
    }

    for (const [key, port] of oldPorts) {
      if (!newPortsMap.has(key)) {
        closedPorts.push(port);
      }
    }

    const firstRisk = calculateAssetRisk(first.openPorts);
    const secondRisk = calculateAssetRisk(second.openPorts);

    res.json({
      target: first.target,
      firstScan: {
        id: String(first._id),
        date: first.createdAt,
        riskScore: firstRisk,
        riskLevel: getRiskLevel(firstRisk),
      },
      secondScan: {
        id: String(second._id),
        date: second.createdAt,
        riskScore: secondRisk,
        riskLevel: getRiskLevel(secondRisk),
      },
      riskScoreChange: secondRisk - firstRisk,
      summary: {
        newPorts: newPorts.length,
        closedPorts: closedPorts.length,
        unchangedPorts: unchangedPorts.length,
      },
      newPorts,
      closedPorts,
      unchangedPorts,
    });
  } catch (error) {
    next(error);
  }
};

export const updatePortRemediation = async (req, res, next) => {
  try {
    const { scanId, port } = req.params;
    const { status, notes = "" } = req.body || {};

    const allowedStatuses = [
      "Not Started",
      "In Progress",
      "Resolved",
    ];

    const portNumber = Number(port);

    if (!mongoose.isValidObjectId(scanId)) {
      return res.status(400).json({
        message: "Invalid scan ID.",
      });
    }

    if (
      !Number.isInteger(portNumber) ||
      portNumber < 1 ||
      portNumber > 65535
    ) {
      return res.status(400).json({
        message: "Invalid port number.",
      });
    }

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid remediation status.",
      });
    }

    if (
      typeof notes !== "string" ||
      notes.length > 1000
    ) {
      return res.status(400).json({
        message: "Notes must be under 1000 characters.",
      });
    }

    const actorEmail =
      req.user?.email ||
      req.user?.studentEmail ||
      "Unknown user";

    const scan = await NetworkScan.findOneAndUpdate(
      {
        _id: scanId,
        "openPorts.port": portNumber,
      },
      {
        $set: {
          "openPorts.$.remediationStatus": status,
          "openPorts.$.remediationNotes": notes.trim(),
          "openPorts.$.remediationUpdatedBy": actorEmail,
          "openPorts.$.remediationUpdatedAt": new Date(),
        },
      },
      { new: true, runValidators: true }
    );

    if (!scan) {
      return res.status(404).json({
        message: "Scan or matching port not found.",
      });
    }

    await logAuditEvent({
      action: "PORT_REMEDIATION_UPDATED",
      category: "security",
      severity: status === "Resolved" ? "info" : "warning",
      actorEmail,
      target: `${scan.target}:${portNumber}`,
      details: `Remediation status changed to ${status}.`,
    });

    const updatedPort = scan.openPorts.find(
      (item) => item.port === portNumber
    );

    res.json({
      message: "Remediation updated.",
      port: updatedPort,
    });
  } catch (error) {
    next(error);
  }
};

export const getScanHistoryForInsights = async (req, res, next) => {
  try {
    const scans = await NetworkScan.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    res.json({
      count: scans.length,
      scans: scans.map((scan) => {
        const riskScore = calculateAssetRisk(
          scan.openPorts || []
        );

        return {
          ...scan,
          riskScore,
          riskLevel: getRiskLevel(riskScore),
        };
      }),
    });
  } catch (error) {
    next(error);
  }
};

export { calculateAssetRisk, getRiskLevel };
