import "dotenv/config";
import { createServer } from "node:http";

import app from "./app.js";
import connectDB from "./config/db.js";
import { seedAdmin } from "./controllers/authController.js";
import { createSocketServer } from "./socket/socketServer.js";

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET must be configured with at least 32 characters.");
}

const PORT = Number(process.env.PORT || 5000);
const httpServer = createServer(app);
const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const start = async () => {
  try {
    await connectDB();
    await seedAdmin();
    createSocketServer(httpServer, { allowedOrigins });

    httpServer.listen(PORT, () => {
      console.log("--------------------------------");
      console.log("SentinelIDS API started");
      console.log(`Port: ${PORT}`);
      console.log("MongoDB connected");
      console.log("JWT HttpOnly cookie authentication enabled");
      console.log("Socket.IO workspace enabled");
      console.log("Security, scanner, incidents, MITRE and reports enabled");
      console.log("--------------------------------");
    });
  } catch (error) {
    console.error("Server failed to start:", error.message);
    process.exit(1);
  }
};

start();
