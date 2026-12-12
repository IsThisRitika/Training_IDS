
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
import scanInsightsRoutes from "./routes/scanInsightsRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";

import ragRoutes from "./rag-backend/routes/ragRoutes.js";

import connectDB from "./config/db.js";
import { seedAdmin } from "./controllers/authController.js";
import errorMiddleware from "./middleware/errorMiddleware.js";

import {
  apiLimiter,
  authLimiter,
  aiLimiter,
} from "./middleware/rateLimiter.js";

import { createSocketServer } from "./socket/socketServer.js";

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is missing from server/.env");
}

const app = express();
const httpServer = createServer(app);

const allowedOrigins = [
  process.env.FRONTEND_URL || "http://localhost:5173",
];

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
  res.json({
    message: "SentinelIDS API is running!",
    status: "healthy",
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

// RAG knowledge base
app.use("/api/rag", aiLimiter, ragRoutes);

app.use("/api/workspace", workspaceRoutes);

// Network security
app.use("/api/scanner", scannerRoutes);
app.use("/api/scan-insights", scanInsightsRoutes);
app.use("/api/reports", reportRoutes);

// Not found
app.use((_req, res) => {
  res.status(404).json({
    message: "API route not found.",
  });
});

// Central error handler
app.use(errorMiddleware);

const PORT = process.env.PORT || 5000;

const start = async () => {
  try {
    await connectDB();
    await seedAdmin();

    createSocketServer(httpServer, {
      allowedOrigins,
    });

    httpServer.listen(PORT, () => {
      console.log("--------------------------------");
      console.log("SentinelIDS API started");
      console.log(`Port: ${PORT}`);
      console.log("JWT authentication enabled");
      console.log("MongoDB initialized");
      console.log("Socket.IO workspace enabled");
      console.log("Security monitoring enabled");
      console.log("Network scanner enabled");
      console.log("Scan insights enabled");
      console.log("Report endpoints enabled");
      console.log("RAG knowledge base enabled");
      console.log("--------------------------------");
    });
  } catch (error) {
    console.error("Server failed to start:", error);
    process.exit(1);
  }
};

start();
