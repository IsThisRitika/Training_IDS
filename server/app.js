
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";

import taskRoutes from "./routes/taskRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import securityRoutes from "./routes/securityRoutes.js";
import scannerRoutes from "./routes/scannerRoutes.js";
import workspaceRoutes from "./routes/workspaceRoutes.js";

import errorMiddleware from "./middleware/errorMiddleware.js";

import {
  apiLimiter,
  authLimiter,
  aiLimiter,
} from "./middleware/rateLimiter.js";

const app = express();

const allowedOrigins = [
  process.env.FRONTEND_URL || "http://localhost:5173",
];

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

app.use("/api", apiLimiter);

// Health check
app.get("/", (_req, res) => {
  res.status(200).json({
    message: "SentinelIDS API is running!",
  });
});

// Authentication
app.use("/api/users/login", authLimiter);
app.use("/api/users/register", authLimiter);
app.use("/api/users", authRoutes);

// Security monitoring
app.use("/api/security", securityRoutes);

// Network scanner
app.use("/api/scanner", scannerRoutes);

// Other application routes
app.use("/api/admin", adminRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/ai", aiLimiter, aiRoutes);
app.use("/api/workspace", workspaceRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({
    message: "API route not found.",
  });
});

// Global error handler
app.use(errorMiddleware);

export default app;
