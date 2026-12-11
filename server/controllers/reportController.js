
import NetworkScan from "../models/NetworkScan.js";
import Incident from "../models/Incident.js";
import { calculateAssetRisk, getRiskLevel } from "./scanInsightsController.js";

const csvCell = (value) =>
  `"${String(value ?? "").replace(/"/g, '""')}"`;

export const getSecurityReportData = async () => {
  const [scans, incidents] = await Promise.all([
    NetworkScan.find()
      .sort({ createdAt: -1 })
      .limit(500)
      .lean(),
    Incident.find({ isTest: false })
      .sort({ createdAt: -1 })
      .limit(500)
      .lean(),
  ]);

  const assets = scans.map((scan) => {
    const riskScore = calculateAssetRisk(scan.openPorts || []);

    return {
      id: String(scan._id),
      target: scan.target,
      date: scan.createdAt,
      profile: scan.profile,
      initiatedBy: scan.initiatedBy,
      portsScanned: scan.portsScanned,
      openPortsCount: (scan.openPorts || []).length,
      riskScore,
      riskLevel: getRiskLevel(riskScore),
      findings: (scan.openPorts || []).map((port) => ({
        port: port.port,
        protocol: port.protocol,
        service: port.service,
        severity:
          port.risk === "Suspicious"
            ? "High"
            : port.risk === "Exposed"
              ? "Medium"
              : "Low",
        exposure: port.exposure,
        recommendation: port.recommendation,
        remediationStatus: port.remediationStatus || "Not Started",
      })),
    };
  });

  const severityCounts = {
    Critical: 0,
    High: 0,
    Medium: 0,
    Low: 0,
  };

  for (const incident of incidents) {
    severityCounts[incident.severity]++;
  }

  return {
    generatedAt: new Date().toISOString(),
    summary: {
      scanCount: scans.length,
      assetCount: new Set(scans.map((s) => s.target)).size,
      incidentCount: incidents.length,
      severityCounts,
    },
    assets,
    incidents: incidents.map((incident) => ({
      id: String(incident._id),
      title: incident.title,
      description: incident.description,
      severity: incident.severity,
      status: incident.status,
      assignedTo: incident.assignedTo,
      affectedAsset: incident.affectedAsset,
      createdAt: incident.createdAt,
      resolvedAt: incident.resolvedAt,
      techniques: incident.mitreTechniques,
      timeline: incident.timeline,
      remediation: incident.remediation,
    })),
  };
};

export const downloadSecurityReport = async (req, res, next) => {
  try {
    const report = await getSecurityReportData();

    const rows = [
      [
        "Record Type",
        "Target / Incident",
        "Date",
        "Severity / Risk",
        "Status",
        "Port",
        "Protocol",
        "Service",
        "Recommendation",
        "ATT&CK Technique",
        "ATT&CK Confidence",
      ],
    ];

    for (const asset of report.assets) {
      if (asset.findings.length === 0) {
        rows.push([
          "Scan",
          asset.target,
          asset.date,
          asset.riskLevel,
          "Completed",
          "",
          "",
          "No open ports detected",
          "",
          "",
          "",
        ]);
      }

      for (const finding of asset.findings) {
        rows.push([
          "Scan",
          asset.target,
          asset.date,
          finding.severity,
          finding.remediationStatus,
          finding.port,
          finding.protocol,
          finding.service,
          finding.recommendation,
          "",
          "No event evidence",
        ]);
      }
    }

    for (const incident of report.incidents) {
      const techniques = incident.techniques || [];

      if (!techniques.length) {
        rows.push([
          "Incident",
          incident.title,
          incident.createdAt,
          incident.severity,
          incident.status,
          "",
          "",
          incident.description,
          incident.remediation,
          "",
          "",
        ]);
      }

      for (const technique of techniques) {
        rows.push([
          "Incident",
          incident.title,
          incident.createdAt,
          incident.severity,
          incident.status,
          "",
          "",
          incident.description,
          incident.remediation,
          `${technique.techniqueId} ${technique.techniqueName}`,
          technique.confidence,
        ]);
      }
    }

    const csv = rows
      .map((row) => row.map(csvCell).join(","))
      .join("\r\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="sentinelids-assessment-${Date.now()}.csv"`
    );

    res.send("\uFEFF" + csv);
  } catch (error) {
    next(error);
  }
};

export const getSecurityReport = async (req, res, next) => {
  try {
    const report = await getSecurityReportData();
    res.json(report);
  } catch (error) {
    next(error);
  }
};
