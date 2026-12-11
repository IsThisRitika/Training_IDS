import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
let parsedURL;
try {
  parsedURL = new URL(API_URL);
} catch {
  throw new Error("VITE_API_URL must be a valid absolute URL.");
}

const isLocalhost = ["localhost", "127.0.0.1"].includes(parsedURL.hostname);
if (parsedURL.protocol !== "https:" && !(parsedURL.protocol === "http:" && isLocalhost)) {
  throw new Error("VITE_API_URL must use HTTPS outside localhost.");
}

const api = axios.create({
  baseURL: API_URL.replace(/\/$/, ""),
  timeout: 60000,
  withCredentials: true,
});

export default api;
