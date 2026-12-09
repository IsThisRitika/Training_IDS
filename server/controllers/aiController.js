
import { GoogleGenAI } from "@google/genai";

// Created lazily so it always sees the values loaded from .env
let client;
const getClient = () => {
  if (!process.env.GEMINI_API_KEY) {
    const err = new Error("GEMINI_API_KEY is missing from server/.env");
    err.status = 401;
    throw err;
  }
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
};

const getModel = () => process.env.GEMINI_MODEL || "gemini-3.5-flash";

export const chatWithAI = async (req, res, next) => {
  try {
    const { message, history = [], alertContext = null } = req.body;

    if (
      typeof message !== "string" ||
      !message.trim()
    ) {
      return res.status(400).json({
        message: "Please enter a message.",
      });
    }

    if (message.length > 4000) {
      return res.status(400).json({
        message: "Message must be under 4000 characters.",
      });
    }

    if (!Array.isArray(history) || history.length > 20) {
      return res.status(400).json({
        message: "Invalid chat history.",
      });
    }

    const userRole = req.user.role || "student";

    const systemInstruction =
      userRole === "admin"
        ? `You are Sentinel AI, a senior SOC security analyst and Intrusion Detection System assistant.
           Help security administrators triage alerts, investigate brute-force patterns, suspicious IPs,
           authentication anomalies, and network/application attack signatures.
           Always provide: (1) Threat Assessment, (2) Potential Impact, and (3) Prioritized Defensive & Containment Actions.
           Be concise, accurate, and grounded strictly in the telemetry provided. Never fabricate log evidence.`
        : `You are Sentinel AI, a cybersecurity operations and IDS analyst assistant.
           Help SOC analysts understand detected security alerts, explain attack techniques (brute-force,
           credential stuffing, SQLi, XSS, port scanning), and recommend practical defensive mitigations
           (rate limiting, IP blocking, account hardening, log correlation).
           Be clear, structured, and technical without unnecessary fluff.`;

    const contents = history
      .filter(
        (item) =>
          item &&
          ["user", "model"].includes(item.role) &&
          typeof item.text === "string" &&
          item.text.trim()
      )
      .map((item) => ({
        role: item.role,
        parts: [{ text: item.text.slice(0, 4000) }],
      }));

    const contextPrefix =
      alertContext && typeof alertContext === "object"
        ? `[Alert Telemetry Context]\nType: ${String(alertContext.eventType || "").slice(0, 64)}\nSeverity: ${String(alertContext.severity || "").slice(0, 32)}\nSource IP: ${String(alertContext.sourceIp || "").slice(0, 64)}\nTarget: ${String(alertContext.targetResource || "").slice(0, 120)}\nRule: ${String(alertContext.ruleTriggered || "N/A").slice(0, 64)}\nSource: ${alertContext.isTest ? "TEST SIMULATION" : String(alertContext.source || "live")}\nSummary: ${String(alertContext.summary || "").slice(0, 300)}\n\n`
        : "";

    contents.push({
      role: "user",
      parts: [{ text: `${contextPrefix}${message.trim()}` }],
    });

    const response = await getClient().models.generateContent({
      model: getModel(),
      contents,
      config: {
        systemInstruction,
        temperature: 0.7,
        // Gemini 3 models "think" first and thinking tokens count toward
        // maxOutputTokens, so a low cap can return an empty answer.
        maxOutputTokens: 4096,
        thinkingConfig: { thinkingLevel: "low" },
      },
    });

    const answer = response.text;

    if (!answer) {
      return res.status(502).json({
        message: "Gemini did not return a response.",
      });
    }

    return res.status(200).json({
      answer,
      message: "AI response generated successfully.",
    });

  } catch (error) {
    console.error("Gemini API error:", error.status, error.message);

    const status = Number(error.status);
    let message = "Sentinel AI could not generate a response.";
    let code = 502;

    if (status === 429) {
      code = 429;
      message = "Gemini quota reached. Please try again in a minute.";
    } else if (status === 400 || status === 401 || status === 403) {
      message = "Gemini rejected the request. Check GEMINI_API_KEY in server/.env.";
    } else if (status === 404) {
      message = "Gemini model not found. Check GEMINI_MODEL in server/.env.";
    } else if (status === 503) {
      code = 503;
      message = "Gemini is temporarily busy. Please try again in a moment.";
    }

    return res.status(code).json({ message });
  }
};
