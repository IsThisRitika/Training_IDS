
import {
  createSocketServer,
  getWorkspaceIO,
} from "./socket/socketServer.js";

export const initializeSocket = createSocketServer;
export const getIO = getWorkspaceIO;
