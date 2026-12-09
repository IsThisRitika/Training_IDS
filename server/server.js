
import "dotenv/config";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import mongoSanitize from "express-mongo-sanitize";
import { createServer } from "node:http";

import taskRoutes from "./routes/taskRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import uploadRoutes from "./routes/uploadRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import securityRoutes from "./routes/securityRoutes.js";
import workspaceRoutes from "./routes/workspaceRoutes.js";
import scannerRoutes from "./routes/scannerRoutes.js";

import connectDB from "./config/db.js";
import { seedAdmin } from "./controllers/authController.js";
import errorMiddleware from "./middleware/errorMiddleware.js";

import {
  apiLimiter,
  authLimiter,
  aiLimiter,
} from "./middleware/rateLimiter.js";

import { createSocketServer } from "./socket/socketServer.js";

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET must contain at least 32 characters.");
}

if (process.env.NODE_ENV === "production" && !process.env.FRONTEND_URL) {
  throw new Error("FRONTEND_URL must be configured in production.");
}

const app = express();
const httpServer = createServer(app);

// Render runs Express behind a reverse proxy.
// Trust only the first proxy so client IPs are handled correctly.
app.set("trust proxy", 1);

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

// Request body limits
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: false, limit: "100kb" }));

// Parse HttpOnly authentication cookies
app.use(cookieParser());

// Prevent MongoDB operator injection
app.use(mongoSanitize());

// General API rate limiting
app.use("/api", apiLimiter);

// Render health check
app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "healthy",
    service: "SentinelIDS API",
    timestamp: new Date().toISOString(),
  });
});

// Root endpoint
app.get("/", (_req, res) => {
  res.json({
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

// Admin operations
app.use("/api/admin", adminRoutes);

// Tasks
app.use("/api/tasks", taskRoutes);

// File uploads
app.use("/api/uploads", uploadRoutes);

// Gemini AI
app.use("/api/ai", aiLimiter, aiRoutes);

// Workspace
app.use("/api/workspace", workspaceRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({
    message: "API route not found.",
  });
});

// Centralized error handler
app.use(errorMiddleware);

const PORT = process.env.PORT || 5000;

const start = async () => {
  try {
    await connectDB();

    await seedAdmin();

    createSocketServer(httpServer, {
      allowedOrigins,
    });

    httpServer.listen(PORT, "0.0.0.0", () => {
      console.log(`SentinelIDS running on port ${PORT}`);
      console.log("MongoDB connected.");
      console.log("Socket.IO initialized.");
    });
  } catch (error) {
    console.error("Server failed to start:", error.message);
    process.exit(1);
  }
};

start();
