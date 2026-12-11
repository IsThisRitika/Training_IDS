import mongoose from "mongoose";
import NetworkScan from "../models/NetworkScan.js";
import { logAuditEvent } from "../utils/auditLogger.js";
import { getClientIp } from "./securityController.js";

const isPrivateIpv4 = (value) => {
  const parts = String(value || "").split(".").map(Number);

  if (
    parts.length !== 4 ||
    parts.some(
      (number) =>
        !Number.isInteger(number) || number < 0 || number > 255
    )
  ) {
    return false;
  }

  const [first, second] = parts;

  return (
    first === 10 ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 168)
  );
};

export const importLocalScanResults = async (req, res, next) => {
  try {
    const {
      subnet,
      hosts,
      scannedAt,
      durationMs,
    } = req.body || {};

    const subnetAddress = String(subnet || "").split("/")[0];

    if (
      !isPrivateIpv4(subnetAddress) ||
      !Array.isArray(hosts) ||
      hosts.length > 254
    ) {
      return res.status(400).json({
        message: "Invalid local network scan payload.",
      });
    }

    const safeHosts = hosts
      .filter((host) => isPrivateIpv4(host?.target))
      .map((host) => ({
        target: host.target,
        profile: "quick",
        initiatedBy:
          req.user?.email || req.user?.name || "Operator",
        portsScanned: Math.min(
          Number(host.portsScanned) || 0,
          8
        ),
        openPortsCount: Math.min(
          Number(host.openPortsCount) || 0,
          8
        ),
        suspiciousCount: Math.min(
          Number(host.suspiciousCount) || 0,
          8
        ),
        exposedCount: Math.min(
          Number(host.exposedCount) || 0,
          8
        ),
        durationMs: Math.max(0, Number(durationMs) || 0),
        openPorts: (
          Array.isArray(host.openPorts) ? host.openPorts : []
        )
          .slice(0, 8)
          .map((port) => ({
            port: Math.min(
              65535,
              Math.max(1, Number(port.port) || 1)
            ),
            protocol: "TCP",
            service: String(
              port.service || "TCP service"
            ).slice(0, 80),
            state: "open",
            risk:
              port.risk === "High"
                ? "Suspicious"
                : port.risk === "Medium"
                  ? "Exposed"
                  : "Normal",
            exposure: "LocalNetwork",
            recommendation: String(
              port.recommendation ||
                "Review whether this service is required."
            ).slice(0, 300),
          })),
      }));

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        message:
          "Database is unavailable; scan results were not saved.",
      });
    }

    const saved = safeHosts.length
      ? await NetworkScan.insertMany(safeHosts, {
          ordered: false,
        })
      : [];

    await logAuditEvent({
      action: "LOCAL_NETWORK_SCAN_IMPORTED",
      category: "scanner",
      severity: safeHosts.some(
        (host) => host.suspiciousCount > 0
      )
        ? "warning"
        : "info",
      actorId: req.user?.id,
      actorEmail: req.user?.email,
      actorName: req.user?.name,
      actorRole: req.user?.role,
      target: String(subnet).slice(0, 64),
      ipAddress: getClientIp(req),
      details:
        `Imported ${saved.length} discovered host record(s) ` +
        `from an authenticated local scanner agent. ` +
        `Scan timestamp: ${String(scannedAt || "unknown")}.`,
    });

    return res.status(201).json({
      savedCount: saved.length,
      message: "Local scan results saved to scan history.",
    });
  } catch (error) {
    next(error);
  }
};