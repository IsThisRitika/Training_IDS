import { getIO } from "../socket.js";

// Send a notification to one particular user.
export const notifyUser = (userId, notification) => {
  getIO().to(`user:${userId}`).emit(
    "notification",
    {
      id: Date.now().toString(),
      ...notification,
      createdAt: new Date().toISOString(),
    }
  );
};

// Send a notification to all connected students/admins.
export const notifyAll = (notification) => {
  getIO().emit("notification", {
    id: Date.now().toString(),
    ...notification,
    createdAt: new Date().toISOString(),
  });
};

// Send a notification to connected admins.
export const notifyAdmins = (notification) => {
  getIO().to("admins").emit("notification", {
    id: Date.now().toString(),
    ...notification,
    createdAt: new Date().toISOString(),
  });
};