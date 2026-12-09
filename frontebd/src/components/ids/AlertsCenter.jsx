import { useEffect, useState } from "react";
import { ShieldAlert, Sparkles, CheckCircle2, Eye } from "lucide-react";
import {
  fetchSecurityEvents,
  updateSecurityEventStatus,
} from "../../services/securityApi";
import { SeverityBadge, SourceBadge, StatusBadge } from "./SeverityBadge";

function AlertsCenter({ onAnalyzeAlert, liveAlertCount }) {
  const [alerts, setAlerts] = useState([]);
  const [severityFilter, setSeverityFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("Open");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAlerts = async () => {
    try {
      setLoading(true);
      setError("");
      const [highRes, critRes] = await Promise.all(
        severityFilter
          ? [
              fetchSecurityEvents({
                severity: severityFilter,
                status: statusFilter,
                limit: 50,
              }),
              Promise.resolve({ events: [] }),
            ]
          : [
              fetchSecurityEvents({
                severity: "Critical",
                status: statusFilter,
                limit: 30,
              }),
              fetchSecurityEvents({
                severity: "High",
                status: statusFilter,
                limit: 30,
              }),
            ]
      );

      const merged = [...(highRes.events || []), ...(critRes.events || [])].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );
      setAlerts(merged);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load threat alerts.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, [severityFilter, statusFilter, liveAlertCount]);

  const changeStatus = async (id, status) => {
    try {
      await updateSecurityEventStatus(id, status);
      await loadAlerts();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update alert status.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-100">
            Threat Alerts & Triage
          </h2>
          <p className="mt-0.5 text-sm text-slate-400">
            High and Critical detections requiring analyst review and containment.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200"
          >
            <option value="">Critical & High</option>
            <option value="Critical">Critical Only</option>
            <option value="High">High Only</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200"
          >
            <option value="">All Statuses</option>
            <option value="Open">Open</option>
            <option value="Investigating">Investigating</option>
            <option value="Mitigated">Mitigated</option>
            <option value="Dismissed">Dismissed</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded border border-red-800/70 bg-red-950/50 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-400">Loading active alerts...</p>
      ) : alerts.length === 0 ? (
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-8 text-center">
          <ShieldAlert size={28} className="mx-auto text-slate-500" />
          <p className="mt-2 text-sm text-slate-300">
            No alerts match the current triage filter.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className="rounded-lg border border-slate-800 bg-slate-900 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <SeverityBadge severity={alert.severity} />
                    <StatusBadge status={alert.status} />
                    <SourceBadge source={alert.source} isTest={alert.isTest} />
                    <span className="font-mono text-xs font-semibold text-slate-100">
                      {alert.eventType}
                    </span>
                    {alert.ruleTriggered && (
                      <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                        {alert.ruleTriggered}
                      </span>
                    )}
                  </div>

                  <p className="text-sm text-slate-200">{alert.summary}</p>

                  <div className="flex flex-wrap gap-4 font-mono text-xs text-slate-400">
                    <span>src={alert.sourceIp}</span>
                    <span>target={alert.targetResource}</span>
                    {alert.actorEmail && <span>actor={alert.actorEmail}</span>}
                    <span>{new Date(alert.createdAt).toLocaleString()}</span>
                  </div>

                  {alert.rawPayload && (
                    <pre className="mt-2 overflow-x-auto rounded border border-slate-800 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-400">
                      {alert.rawPayload}
                    </pre>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {alert.status === "Open" && (
                    <button
                      type="button"
                      onClick={() => changeStatus(alert.id, "Investigating")}
                      className="inline-flex items-center gap-1 rounded border border-amber-800/70 bg-amber-950/50 px-2.5 py-1.5 text-xs font-medium text-amber-300 hover:bg-amber-900/60"
                    >
                      <Eye size={13} />
                      Investigate
                    </button>
                  )}

                  {alert.status !== "Mitigated" && (
                    <button
                      type="button"
                      onClick={() => changeStatus(alert.id, "Mitigated")}
                      className="inline-flex items-center gap-1 rounded border border-emerald-800/70 bg-emerald-950/50 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-900/60"
                    >
                      <CheckCircle2 size={13} />
                      Mitigate
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onAnalyzeAlert?.(alert)}
                    className="inline-flex items-center gap-1 rounded bg-sky-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-sky-500"
                  >
                    <Sparkles size={13} />
                    Explain & Mitigate (AI)
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default AlertsCenter;
