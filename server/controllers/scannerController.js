import net from "node:net";
import os from "node:os";
import mongoose from "mongoose";
import NetworkScan from "../models/NetworkScan.js";
import { logAuditEvent } from "../utils/auditLogger.js";
import { getClientIp } from "./securityController.js";

const PORT_PROFILES = {
  quick: [
    21, 22, 23, 25, 53, 80, 110, 135, 139, 443, 445,
    1433, 3000, 3306, 3389, 5000, 5173, 5432, 5900, 6379, 8080, 27017,
  ],
  standard: [
    20, 21, 22, 23, 25, 53, 80, 110, 111, 135, 139, 143, 443, 445,
    465, 587, 993, 995, 1433, 1521, 2049, 2375, 3000, 3306, 3389,
    4444, 5000, 5173, 5432, 5555, 5900, 6379, 8000, 8080, 8443, 9000, 9200, 27017,
  ],
};

const SERVICE_CATALOG = {
  20: { service: "FTP-Data", suspicious: true, note: "Unencrypted legacy file transfer port." },
  21: { service: "FTP", suspicious: true, note: "Plaintext FTP credentials risk; prefer SFTP." },
  22: { service: "SSH", suspicious: false, note: "Ensure key-based auth and no root login." },
  23: { service: "Telnet", suspicious: true, note: "Insecure plaintext remote shell; disable immediately." },
  25: { service: "SMTP", suspicious: false, note: "Verify relay restrictions." },
  53: { service: "DNS", suspicious: false, note: "Confirm local resolver binding only." },
  80: { service: "HTTP", suspicious: false, note: "Prefer HTTPS/TLS for non-local services." },
  110: { service: "POP3", suspicious: true, note: "Plaintext mail retrieval protocol." },
  135: { service: "MS-RPC", suspicious: true, note: "Windows RPC endpoint mapper; avoid external exposure." },
  139: { service: "NetBIOS-SSN", suspicious: true, note: "Legacy SMB/NetBIOS session service." },
  443: { service: "HTTPS", suspicious: false, note: "Encrypted web service." },
  445: { service: "SMB", suspicious: true, note: "High-risk file sharing port; restrict from untrusted networks." },
  1433: { service: "MSSQL", suspicious: true, note: "Database engine should not be exposed externally." },
  1521: { service: "Oracle DB", suspicious: true, note: "Database listener should be bound locally." },
  2375: { service: "Docker API (Unencrypted)", suspicious: true, note: "Unauthenticated Docker socket allows host takeover." },
  3000: { service: "Dev App Server", suspicious: false, note: "Development web server." },
  3306: { service: "MySQL", suspicious: false, note: "Bind to 127.0.0.1 unless remote DB access is required." },
  3389: { service: "RDP", suspicious: true, note: "Frequent brute-force target; restrict behind VPN/firewall." },
  4444: { service: "Unusual / Shell Port", suspicious: true, note: "Commonly associated with reverse shells or debug backdoors." },
  5000: { service: "SentinelIDS Backend / App", suspicious: false, note: "Local application API server." },
  5173: { service: "Vite Dev Server", suspicious: false, note: "Local frontend development server." },
  5432: { service: "PostgreSQL", suspicious: false, note: "Confirm pg_hba.conf restricts access to localhost." },
  5555: { service: "ADB / Debug Port", suspicious: true, note: "Unsecured Android Debug Bridge / remote debug port." },
  5900: { service: "VNC", suspicious: true, note: "Remote desktop service; disable or tunnel via SSH." },
  6379: { service: "Redis", suspicious: true, note: "In-memory store often unauthenticated if exposed." },
  8000: { service: "HTTP Alt", suspicious: false, note: "Alternate HTTP application port." },
  8080: { service: "HTTP Proxy / Alt", suspicious: false, note: "Alternate HTTP or proxy port." },
  8443: { service: "HTTPS Alt", suspicious: false, note: "Alternate TLS web port." },
  9200: { service: "Elasticsearch", suspicious: true, note: "Ensure authentication and loopback binding." },
  27017: { service: "MongoDB", suspicious: true, note: "Database port; ensure authentication and firewall rules." },
};

export const getAuthorizedLocalTargets = () => {
  const targets = [
    { address: "127.0.0.1", label: "Loopback (127.0.0.1)", interfaceName: "lo", isLoopback: true },
    { address: "localhost", label: "Localhost", interfaceName: "lo", isLoopback: true },
  ];

  const seen = new Set(["127.0.0.1", "localhost"]);
  const nets = os.networkInterfaces();

  for (const [ifName, entries] of Object.entries(nets)) {
    for (const entry of entries || []) {
      if (entry.family === "IPv4" && entry.address && !seen.has(entry.address)) {
        seen.add(entry.address);
        targets.push({
          address: entry.address,
          label: `${entry.address} (${ifName})`,
          interfaceName: ifName,
          isLoopback: Boolean(entry.internal),
        });
      }
    }
  }

  return targets;
};

export const isAuthorizedLocalTarget = (target) => {
  if (typeof target !== "string" || !target.trim()) return false;
  const normalized = target.trim().toLowerCase();
  const allowed = getAuthorizedLocalTargets().map((t) => t.address.toLowerCase());
  return allowed.includes(normalized);
};

export const probeTcpPort = (host, port, timeoutMs = 400) =>
  new Promise((resolve) => {
    const socket = new net.Socket();
    let settled = false;
    let banner = "";

    const finish = (isOpen) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve({ port, open: isOpen, banner: banner.trim().slice(0, 160) });
    };

    socket.setTimeout(timeoutMs);

    socket.on("connect", () => {
      // Briefly listen for eager protocol banners (SSH/FTP/SMTP), then close
      socket.setTimeout(120);
    });

    socket.on("data", (chunk) => {
      banner += chunk.toString("utf8").replace(/[^\x20-\x7E]/g, " ");
      finish(true);
    });

    socket.on("timeout", () => {
      // If socket already connected (remoteAddress set), timeout means open with no banner
      if (socket.remoteAddress) {
        finish(true);
      } else {
        finish(false);
      }
    });

    socket.on("error", () => finish(false));

    socket.connect(port, host);
  });

export const classifyOpenPort = (port, targetHost) => {
  const catalog = SERVICE_CATALOG[port] || {
    service: `TCP/${port}`,
    suspicious: false,
    note: "Verify whether this listening service is required.",
  };

  const normalized = targetHost.trim().toLowerCase();
  const isLoopback = normalized === "127.0.0.1" || normalized === "localhost";
  const exposure = isLoopback ? "Loopback" : "LocalNetwork";

  let risk = "Normal";
  if (catalog.suspicious) {
    risk = "Suspicious";
  } else if (!isLoopback) {
    risk = "Exposed";
  }

  return {
    port,
    protocol: "TCP",
    service: catalog.service,
    state: "open",
    risk,
    exposure,
    recommendation: catalog.note,
  };
};

export const scanLocalPorts = async (target, ports) => {
  const startedAt = Date.now();
  const batchSize = 15;
  const openResults = [];

  for (let i = 0; i < ports.length; i += batchSize) {
    const batch = ports.slice(i, i + batchSize);
    const probes = await Promise.all(
      batch.map((port) => probeTcpPort(target, port))
    );
    for (const probe of probes) {
      if (probe.open) {
        const classified = classifyOpenPort(probe.port, target);
        openResults.push({
          ...classified,
          banner: probe.banner,
        });
      }
    }
  }

  return {
    target,
    portsScanned: ports.length,
    openPortsCount: openResults.length,
    suspiciousCount: openResults.filter((p) => p.risk === "Suspicious").length,
    exposedCount: openResults.filter((p) => p.risk === "Exposed").length,
    durationMs: Date.now() - startedAt,
    openPorts: openResults.sort((a, b) => a.port - b.port),
  };
};

export const parsePortsInput = (profile, customPorts) => {
  if (profile === "custom") {
    const rawList = Array.isArray(customPorts)
      ? customPorts
      : String(customPorts || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

    const parsed = [
      ...new Set(
        rawList
          .map((n) => Number(n))
          .filter((n) => Number.isInteger(n) && n >= 1 && n <= 65535)
      ),
    ];

    if (parsed.length === 0 || parsed.length > 100) {
      return null;
    }
    return parsed;
  }

  return PORT_PROFILES[profile] || PORT_PROFILES.quick;
};

export const getScannerTargets = (req, res) => {
  res.json({
    targets: getAuthorizedLocalTargets(),
    profiles: {
      quick: PORT_PROFILES.quick,
      standard: PORT_PROFILES.standard,
    },
  });
};

export const runNetworkScan = async (req, res, next) => {
  try {
    const {
      target = "127.0.0.1",
      profile = "quick",
      customPorts = "",
    } = req.body || {};

    if (!isAuthorizedLocalTarget(target)) {
      await logAuditEvent({
        action: "UNAUTHORIZED_SCAN_BLOCKED",
        category: "scanner",
        severity: "warning",
        actorId: req.user?.id,
        actorEmail: req.user?.email,
        actorName: req.user?.name,
        actorRole: req.user?.role,
        target: String(target).slice(0, 120),
        ipAddress: getClientIp(req),
        details: `Blocked scan attempt targeting unauthorized host: ${target}`,
      });

      return res.status(403).json({
        message:
          "Scan restricted: only the local machine and authorized local interfaces may be scanned.",
      });
    }

    const ports = parsePortsInput(profile, customPorts);
    if (!ports) {
      return res.status(400).json({
        message: "Provide between 1 and 100 valid TCP ports (1-65535).",
      });
    }

    const scanResult = await scanLocalPorts(target.trim(), ports);

    let savedDoc = null;
    let persisted = false;

    if (mongoose.connection.readyState === 1) {
      try {
        savedDoc = await NetworkScan.create({
          ...scanResult,
          profile: ["quick", "standard", "custom"].includes(profile)
            ? profile
            : "quick",
          initiatedBy: req.user?.email || req.user?.name || "Operator",
        });
        persisted = true;
      } catch {
        persisted = false;
      }
    }

    await logAuditEvent({
      action: "NETWORK_SCAN_COMPLETED",
      category: "scanner",
      severity: scanResult.suspiciousCount > 0 ? "warning" : "info",
      actorId: req.user?.id,
      actorEmail: req.user?.email,
      actorName: req.user?.name,
      actorRole: req.user?.role,
      target: scanResult.target,
      ipAddress: getClientIp(req),
      details: `Scanned ${scanResult.portsScanned} ports on ${scanResult.target}: ${scanResult.openPortsCount} open (${scanResult.suspiciousCount} suspicious, ${scanResult.exposedCount} exposed).`,
    });

    return res.status(201).json({
      message: "Local host port scan completed.",
      persisted,
      scan: {
        id: savedDoc ? String(savedDoc._id) : `local-${Date.now()}`,
        ...scanResult,
        profile,
        initiatedBy: req.user?.email || "Operator",
        createdAt: savedDoc?.createdAt || new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getScanHistory = async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json({
        scans: [],
        dbAvailable: false,
        message: "Database unavailable; historical scans cannot be loaded.",
      });
    }

    const scans = await NetworkScan.find().sort({ createdAt: -1 }).limit(20);
    return res.json({
      dbAvailable: true,
      scans: scans.map((s) => ({
        id: String(s._id),
        target: s.target,
        profile: s.profile,
        initiatedBy: s.initiatedBy,
        portsScanned: s.portsScanned,
        openPortsCount: s.openPortsCount,
        suspiciousCount: s.suspiciousCount,
        exposedCount: s.exposedCount,
        durationMs: s.durationMs,
        openPorts: s.openPorts,
        createdAt: s.createdAt,
      })),
    });
  } catch (error) {
    next(error);
  }
};
