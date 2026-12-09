
import { rateLimit } from "express-rate-limit";
import { getClientIp, recordSecurityEvent } from "../controllers/securityController.js";

// General API protection
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200,

  standardHeaders: "draft-8",
  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

// Login and registration protection
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,

  standardHeaders: "draft-8",
  legacyHeaders: false,

  handler: async (req, res) => {
    try {
      const clientIp = getClientIp(req);
      await recordSecurityEvent({
        eventType: "RATE_LIMIT_EXCEEDED",
        severity: "High",
        sourceIp: clientIp,
        targetResource: req.originalUrl || "/api/users/login",
        actorEmail: typeof req.body?.email === "string" ? req.body.email : "",
        protocol: "HTTP",
        summary: `Auth rate limit exceeded from ${clientIp} on ${req.originalUrl || "/api/users"}`,
        source: "live_auth",
        ruleTriggered: "RULE-RATE-AUTH-05",
      });
    } catch (err) {
      console.error("Rate limiter event log failed:", err.message);
    }

    res.status(429).json({
      success: false,
      message: "Too many authentication attempts. Please try again after 15 minutes.",
    });
  },
});

// Gemini AI protection
export const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,

  standardHeaders: "draft-8",
  legacyHeaders: false,

  message: {
    success: false,
    message: "AI request limit reached. Please try again after 15 minutes.",
  },
});
