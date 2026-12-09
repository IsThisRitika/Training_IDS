
import axios from "axios";

const ALLOWED_DOMAINS = [
  "en.wikipedia.org",
];

const api = axios.create({
  baseURL: "https://en.wikipedia.org",
  timeout: 10000,
});

api.interceptors.request.use((config) => {
  const url = new URL(
    config.url,
    config.baseURL
  );

  if (
    url.protocol !== "https:" ||
    !ALLOWED_DOMAINS.includes(url.hostname)
  ) {
    throw new Error(
      `Blocked request: ${url.hostname} is not allowed.`
    );
  }

  return config;
});

export default api;
