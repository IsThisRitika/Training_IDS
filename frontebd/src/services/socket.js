
import { io } from "socket.io-client";

const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000/api";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  new URL(API_URL).origin;

const socketURL = new URL(SOCKET_URL);

if (
  import.meta.env.PROD &&
  socketURL.protocol !== "https:"
) {
  throw new Error(
    "Production Socket.IO connections must use HTTPS."
  );
}

export const socket = io(SOCKET_URL, {
  withCredentials: true,
  autoConnect: false,
  transports: ["websocket", "polling"],
});
