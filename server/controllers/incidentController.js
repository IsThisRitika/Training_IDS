
import mongoose from "mongoose";
import Incident from "../models/Incident.js";
import { logAuditEvent } from "../utils/auditLogger.js";

const actor = (req) =>
  req.user?.email ||
  req.user?.studentEmail ||
  req.user?.username ||
  "Unknown user";

export const listIncidents = async (req, res, next) => {
  try {
    const {
      status,
      severity,
      includeTests = "false",
    } = req.query;

    const filter = {};

    if (status) filter.status = status;
    if (severity) filter.severity = severity;

    if (includeTests !== "true") {
      filter.isTest = false;
    }

    const incidents = await Incident.find(filter)
      .sort({ createdAt: -1 })
      .limit(300)
      .lean();

    res.json({
      count: incidents.length,
      incidents,
    });
  } catch (error) {
    next(error);
  }
};

export const createIncident = async (req, res, next) => {
  try {
    const {
      title,
      description = "",
      severity = "Medium",
      category = "Security Event",
      affectedAsset = "",
      sourceEventId = "",
      isTest = false,
      mitreTechniques = [],
    } = req.body || {};

    if (
      typeof title !== "string" ||
      !title.trim() ||
      title.length > 180
    ) {
      return res.status(400).json({
        message: "A valid incident title is required.",
      });
    }

    if (
      !["Critical", "High", "Medium", "Low"].includes(severity)
    ) {
      return res.status(400).json({
        message: "Invalid incident severity.",
      });
    }

    if (
      typeof description !== "string" ||
      description.length > 5000
    ) {
      return res.status(400).json({
        message: "Invalid incident description.",
      });
    }

    if (!Array.isArray(mitreTechniques)) {
      return res.status(400).json({
        message: "Invalid MITRE technique list.",
      });
    }

    const incident = await Incident.create({
      title: title.trim(),
      description: description.trim(),
      severity,
      category: String(category).slice(0, 100),
      affectedAsset: String(affectedAsset).slice(0, 120),
      sourceEventId: String(sourceEventId).slice(0, 100),
      isTest: Boolean(isTest),
      mitreTechniques: mitreTechniques.slice(0, 20),
      createdBy: actor(req),
      timeline: [
        {
          action: "Incident created",
          details: "Incident entered into the investigation queue.",
          actor: actor(req),
        },
      ],
    });

    await logAuditEvent({
      action: "INCIDENT_CREATED",
      category: "security",
      severity: "warning",
      actorEmail: actor(req),
      target: incident.title,
      details: `Incident created with severity ${severity}.`,
    });

    res.status(201).json({
      message: "Incident created.",
      incident,
    });
  } catch (error) {
    next(error);
  }
};

export const updateIncident = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid incident ID.",
      });
    }

    const incident = await Incident.findById(id);

    if (!incident) {
      return res.status(404).json({
        message: "Incident not found.",
      });
    }

    const {
      status,
      severity,
      assignedTo,
      remediation,
      timelineDetails,
    } = req.body || {};

    const allowedStatuses = [
      "Open",
      "Investigating",
      "Contained",
      "Resolved",
      "Closed",
    ];

    if (
      status !== undefined &&
      !allowedStatuses.includes(status)
    ) {
      return res.status(400).json({
        message: "Invalid incident status.",
      });
    }

    if (
      severity !== undefined &&
      !["Critical", "High", "Medium", "Low"].includes(severity)
    ) {
      return res.status(400).json({
        message: "Invalid severity.",
      });
    }

    if (
      remediation !== undefined &&
      (typeof remediation !== "string" || remediation.length > 5000)
    ) {
      return res.status(400).json({
        message: "Invalid remediation details.",
      });
    }

    const changes = [];

    if (status !== undefined && status !== incident.status) {
      changes.push(`Status changed from ${incident.status} to ${status}.`);
      incident.status = status;

      if (status === "Resolved" || status === "Closed") {
        incident.resolvedAt = new Date();
      } else {
        incident.resolvedAt = null;
      }
    }

    if (severity !== undefined && severity !== incident.severity) {
      changes.push(`Severity changed to ${severity}.`);
      incident.severity = severity;
    }

    if (assignedTo !== undefined) {
      if (
        typeof assignedTo !== "string" ||
        assignedTo.length > 150
      ) {
        return res.status(400).json({
          message: "Invalid assignee.",
        });
      }

      incident.assignedTo = assignedTo.trim();
      changes.push(`Assigned to ${assignedTo.trim() || "Unassigned"}.`);
    }

    if (remediation !== undefined) {
      incident.remediation = remediation.trim();
      changes.push("Remediation details updated.");
    }

    if (timelineDetails !== undefined) {
      if (
        typeof timelineDetails !== "string" ||
        timelineDetails.length > 2000
      ) {
        return res.status(400).json({
          message: "Timeline entry must be under 2000 characters.",
        });
      }

      changes.push(timelineDetails.trim());
    }

    for (const detail of changes) {
      incident.timeline.push({
        action: "Incident updated",
        details: detail,
        actor: actor(req),
        timestamp: new Date(),
      });
    }

    await incident.save();

    await logAuditEvent({
      action: "INCIDENT_UPDATED",
      category: "security",
      severity: "info",
      actorEmail: actor(req),
      target: String(incident._id),
      details: changes.join(" "),
    });

    res.json({
      message: "Incident updated.",
      incident,
    });
  } catch (error) {
    next(error);
  }
};

export const getIncidentSummary = async (req, res, next) => {
  try {
    const incidents = await Incident.find({ isTest: false }).lean();

    const summary = {
      total: incidents.length,
      open: 0,
      investigating: 0,
      contained: 0,
      resolved: 0,
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
    };

    for (const incident of incidents) {
      if (incident.status === "Open") summary.open++;
      if (incident.status === "Investigating") summary.investigating++;
      if (incident.status === "Contained") summary.contained++;
      if (["Resolved", "Closed"].includes(incident.status)) {
        summary.resolved++;
      }

      summary[incident.severity.toLowerCase()]++;
    }

    res.json({ summary });
  } catch (error) {
    next(error);
  }
};
