import api from "./api";

export const fetchSecurityOverview = () =>
  api.get("/security/overview").then((res) => res.data);

export const fetchSecurityEvents = (params = {}) =>
  api.get("/security/events", { params }).then((res) => res.data);

export const ingestSecurityEvent = (payload) =>
  api.post("/security/events", payload).then((res) => res.data);

export const simulateTestScenario = (scenario) =>
  api.post("/security/simulate", { scenario }).then((res) => res.data);

export const updateSecurityEventStatus = (id, status) =>
  api.patch(`/security/events/${id}/status`, { status }).then((res) => res.data);

export const openAlertStream = (onAlert, onStatusChange) => {
  const source = new EventSource(`${api.defaults.baseURL}/security/stream`, {
    withCredentials: true,
  });

  source.addEventListener("connected", () => {
    onStatusChange?.("connected");
  });

  source.addEventListener("alert", (event) => {
    try {
      const parsed = JSON.parse(event.data);
      onAlert?.(parsed);
    } catch {
      // Ignore malformed frame
    }
  });

  source.onerror = () => {
    onStatusChange?.("reconnecting");
  };

  return () => {
    source.close();
    onStatusChange?.("disconnected");
  };
};
