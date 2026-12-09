
import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import ChatMessage from "../models/ChatMessage.js";
import { findUserById } from "../controllers/authController.js";

import {
  logAuditEvent,
  registerActivityBroadcaster,
} from "../utils/auditLogger.js";

import { registerSocketAlertBroadcaster } from "../controllers/securityController.js";

let ioInstance = null;

const parseCookies = (cookieHeader = "") => {
  const cookies = {};

  for (const part of String(cookieHeader).split(";")) {
    const separator = part.indexOf("=");

    if (separator < 0) continue;

    const key = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();

    if (!key) continue;

    try {
      cookies[key] = decodeURIComponent(value);
    } catch {
      cookies[key] = value;
    }
  }

  return cookies;
};

const getActor = (user) => ({
  actorId: user.id,
  actorEmail: user.email,
  actorName: user.name,
  actorRole: user.role,
});

export const createSocketServer = (httpServer, options = {}) => {
  if (ioInstance) return ioInstance;

  const allowedOrigins = options.allowedOrigins || [
    process.env.FRONTEND_URL || "http://localhost:5173",
  ];

  const resolveUser = options.resolveUser || findUserById;

  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
    transports: ["websocket", "polling"],
  });

  ioInstance = io;

  // Authenticate using the existing HttpOnly JWT cookie.
  io.use(async (socket, next) => {
    try {
      const cookies = parseCookies(
        socket.handshake.headers?.cookie
      );

      const token = cookies.hogwartsToken;

      if (!token) {
        return next(new Error("Authentication required."));
      }

      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET
      );

      const user = await resolveUser(decoded.id, decoded);

      if (!user) {
        return next(
          new Error("Account not found or session invalid.")
        );
      }

      socket.user = user;

      return next();
    } catch {
      return next(new Error("Invalid or expired session."));
    }
  });

  io.on("connection", (socket) => {
    const user = socket.user;

    socket.join("workspace");
    socket.join(`user:${user.id}`);

    if (user.role === "admin") {
      socket.join("admin");
    }

    socket.emit("workspace:ready", {
      user: {
        id: user.id,
        name: user.name,
        role: user.role,
        house: user.house,
      },
      rooms:
        user.role === "admin"
          ? ["workspace", "admin"]
          : ["workspace"],
    });

    // Room access is checked on the server.
    socket.on("chat:join", async (payload = {}, ack) => {
      const room =
        payload.room === "admin" ? "admin" : "workspace";

      if (room === "admin" && user.role !== "admin") {
        await logAuditEvent({
          action: "UNAUTHORIZED_SOCKET_ROOM",
          category: "chat",
          severity: "warning",
          ...getActor(user),
          target: "socket:room:admin",
          details:
            "Non-admin attempted to join the private admin chat room.",
        });

        ack?.({
          ok: false,
          error: "Admin role required.",
        });

        return;
      }

      socket.join(room);

      ack?.({
        ok: true,
        room,
      });
    });

    socket.on("chat:send", async (payload = {}, ack) => {
      try {
        const room =
          payload.room === "admin" ? "admin" : "workspace";

        const message =
          typeof payload.message === "string"
            ? payload.message.trim()
            : "";

        if (!message || message.length > 1000) {
          ack?.({
            ok: false,
            error:
              "Message must be between 1 and 1000 characters.",
          });

          return;
        }

        if (room === "admin" && user.role !== "admin") {
          await logAuditEvent({
            action: "UNAUTHORIZED_SOCKET_CHAT",
            category: "chat",
            severity: "warning",
            ...getActor(user),
            target: "socket:chat:admin",
            details:
              "Non-admin attempted to send a message to the private admin channel.",
          });

          ack?.({
            ok: false,
            error: "Admin role required.",
          });

          return;
        }

        if (mongoose.connection.readyState !== 1) {
          ack?.({
            ok: false,
            error: "Chat storage is temporarily unavailable.",
          });

          return;
        }

        const saved = await ChatMessage.create({
          room,
          senderId: user.id,
          senderName: user.name,
          senderEmail: user.email,
          senderRole: user.role,
          senderTeam: user.house || "SOC",
          message,
        });

        const messageDto = {
          id: String(saved._id),
          room: saved.room,
          senderId: saved.senderId,
          senderName: saved.senderName,
          senderEmail: saved.senderEmail,
          senderRole: saved.senderRole,
          senderTeam: saved.senderTeam,
          message: saved.message,
          createdAt: saved.createdAt,
        };

        io.to(room).emit("chat:message", messageDto);

        socket.to(room).emit("notification:new", {
          id: messageDto.id,
          title: `New message from ${user.name}`,
          message:
            message.length > 100
              ? `${message.slice(0, 97)}...`
              : message,
          category: "chat",
          room,
          createdAt: messageDto.createdAt,
        });

        await logAuditEvent({
          action: "CHAT_MESSAGE_SENT",
          category: "chat",
          severity: "info",
          ...getActor(user),
          target: `chat:${room}`,
          details: `Sent a message to the ${room} chat room.`,
        });

        ack?.({
          ok: true,
          message: messageDto,
        });
      } catch (error) {
        console.error("Socket chat error:", error);

        ack?.({
          ok: false,
          error: "Unable to send message.",
        });
      }
    });

    socket.on("disconnect", (reason) => {
      console.log(
        `Workspace socket disconnected: ${user.id} (${reason})`
      );
    });
  });

  // Broadcast audit activity to authenticated workspace users.
  registerActivityBroadcaster((activity) => {
    io.to("workspace").emit("activity:new", activity);
  });

  // Broadcast security alerts to the workspace.
  registerSocketAlertBroadcaster((alert) => {
    io.to("workspace").emit("security:alert", alert);
  });

  return io;
};

export const getWorkspaceIO = () => {
  if (!ioInstance) {
    throw new Error("Socket.IO has not been initialized.");
  }

  return ioInstance;
};
