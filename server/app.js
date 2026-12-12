
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import mongoSanitize from "express-mongo-sanitize";

import authRoutes from "./routes/authRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import securityRoutes from "./routes/securityRoutes.js";
import workspaceRoutes from "./routes/workspaceRoutes.js";
import scannerRoutes from "./routes/scannerRoutes.js";
import scanInsightsRoutes from "./routes/scanInsightsRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import incidentRoutes from "./routes/incidentRoutes.js";
import mitreRoutes from "./routes/mitreRoutes.js";

import ragRoutes from "./rag-backend/routes/ragRoutes.js";

import errorMiddleware from "./middleware/errorMiddleware.js";

import {
  apiLimiter,
  authLimiter,
  aiLimiter,
} from "./middleware/rateLimiter.js";

const app = express();

const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.disable("x-powered-by");

app.use(helmet());

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origin not allowed by CORS"));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use(mongoSanitize());

app.use("/api", apiLimiter);

app.get("/", (_req, res) => {
  res.status(200).json({
    message: "SentinelIDS API is running!",
  });
});

app.use("/api/users/login", authLimiter);
app.use("/api/users/register", authLimiter);
app.use("/api/users", authRoutes);

app.use("/api/security", securityRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/ai", aiLimiter, aiRoutes);
app.use("/api/workspace", workspaceRoutes);
app.use("/api/scanner", scannerRoutes);
app.use("/api/scan-insights", scanInsightsRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/incidents", incidentRoutes);
app.use("/api/mitre", mitreRoutes);

// RAG knowledge base
app.use("/api/rag", aiLimiter, ragRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({
    message: "API route not found.",
  });
});

// Central error handler
app.use(errorMiddleware);

export default app;
