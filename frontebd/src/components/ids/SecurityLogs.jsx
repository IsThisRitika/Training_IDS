import { useEffect, useState } from "react";
import {
  Search,
  Sparkles,
  Plus,
  FlaskConical,
  RefreshCw,
} from "lucide-react";
import {
  fetchSecurityEvents,
  ingestSecurityEvent,
  simulateTestScenario,
  updateSecurityEventStatus,
} from "../../services/securityApi";
import { SeverityBadge, SourceBadge, StatusBadge } from "./SeverityBadge";

const EVENT_TYPES = [
  "AUTH_FAILURE",
  "AUTH_SUCCESS",
  "BRUTE_FORCE",
  "SUSPICIOUS_LOGIN",
  "SUSPICIOUS_IP",
  "PORT_SCAN",
  "SQL_INJECTION",
  "XSS_ATTEMPT",
  "PRIVILEGE_ESCALATION",
  "ANOMALOUS_TRAFFIC",
  "RATE_LIMIT_EXCEEDED",
];

function SecurityLogs({ onAnalyzeAlert, liveAlertCount }) {
  const [events, setEvents] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [filters, setFilters] = useState({
    search: "",
    severity: "",
    eventType: "",
    status: "",
    source: "",
  });

  const [showIngest, setShowIngest] = useState(false);
  const [ingestForm, setIngestForm] = useState({
    eventType: "PORT_SCAN",
    severity: "Medium",
    sourceIp: "203.0.113.45",
    targetResource: "TCP:22",
    protocol: "TCP",
    summary: "",
    isTest: false,
  });

  const loadEvents = async (targetPage = page) => {
    try {
      setLoading(true);
      setError("");
      const data = await fetchSecurityEvents({
        ...filters,
        page: targetPage,
        limit: 25,
      });
      setEvents(data.events || []);
      setTotal(data.total || 0);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to fetch security logs.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents(1);
    setPage(1);
  }, [filters.severity, filters.eventType, filters.status, filters.source, liveAlertCount]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    loadEvents(1);
  };

  const handleStatusUpdate = async (id, status) => {
    try {
      await updateSecurityEventStatus(id, status);
      await loadEvents(page);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update event status.");
    }
  };

  const handleIngestSubmit = async (e) => {
    e.preventDefault();
    try {
      setError("");
      setNotice("");
      const res = await ingestSecurityEvent(ingestForm);
      setNotice(
        `Ingested event (${res.event.eventType}). ${
          res.generatedAlerts?.length
            ? `Triggered ${res.generatedAlerts.length} alert(s).`
            : ""
        }`
      );
      setShowIngest(false);
      setIngestForm((prev) => ({ ...prev, summary: "" }));
      await loadEvents(1);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to ingest security event.");
    }
  };

  const handleSimulate = async (scenario) => {
    try {
      setError("");
      setNotice("");
      const res = await simulateTestScenario(scenario);
      setNotice(
        `Simulated test scenario "${scenario}" recorded ${res.eventsCount} test event(s) and ${res.alertsGenerated} test alert(s).`
      );
      await loadEvents(1);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to simulate test events.");
    }
  };

  const totalPages = Math.max(Math.ceil(total / 25), 1);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-100">
            Security Event Logs
          </h2>
          <p className="mt-0.5 text-sm text-slate-400">
            Inspect authentication telemetry, threat rules, and ingested network events.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleSimulate("port_scan")}
            className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <FlaskConical size={14} className="text-amber-400" />
            Test Port Scan
          </button>

          <button
            type="button"
            onClick={() => handleSimulate("sqli_probe")}
            className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <FlaskConical size={14} className="text-amber-400" />
            Test SQLi Probe
          </button>

          <button
            type="button"
            onClick={() => setShowIngest((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-500"
          >
            <Plus size={14} />
            Ingest Event
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded border border-red-800/70 bg-red-950/50 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded border border-sky-800/70 bg-sky-950/40 px-4 py-3 text-sm text-sky-200">
          {notice}
        </div>
      )}

      {/* Event Ingestion Form */}
      {showIngest && (
        <form
          onSubmit={handleIngestSubmit}
          className="space-y-4 rounded-lg border border-slate-800 bg-slate-900 p-5"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100">
              Ingest Security Event
            </h3>
            <button
              type="button"
              onClick={() => setShowIngest(false)}
              className="text-xs text-slate-400 hover:text-slate-200"
            >
              Close
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <select
              value={ingestForm.eventType}
              onChange={(e) =>
                setIngestForm((p) => ({ ...p, eventType: e.target.value }))
              }
              className="rounded border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200"
            >
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              value={ingestForm.severity}
              onChange={(e) =>
                setIngestForm((p) => ({ ...p, severity: e.target.value }))
              }
              className="rounded border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200"
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>

            <input
              type="text"
              value={ingestForm.sourceIp}
              onChange={(e) =>
                setIngestForm((p) => ({ ...p, sourceIp: e.target.value }))
              }
              placeholder="Source IP (e.g. 203.0.113.45)"
              required
              className="rounded border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-slate-200"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={ingestForm.targetResource}
              onChange={(e) =>
                setIngestForm((p) => ({ ...p, targetResource: e.target.value }))
              }
              placeholder="Target resource (e.g. TCP:22)"
              className="rounded border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-slate-200"
            />

            <select
              value={ingestForm.protocol}
              onChange={(e) =>
                setIngestForm((p) => ({ ...p, protocol: e.target.value }))
              }
              className="rounded border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200"
            >
              {["HTTP", "HTTPS", "TCP", "UDP", "SSH", "DNS", "AUTH"].map((pr) => (
                <option key={pr} value={pr}>
                  {pr}
                </option>
              ))}
            </select>

            <label className="flex items-center gap-2 rounded border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={ingestForm.isTest}
                onChange={(e) =>
                  setIngestForm((p) => ({ ...p, isTest: e.target.checked }))
                }
                className="accent-amber-500"
              />
              Mark as simulated test event
            </label>
          </div>

          <div className="flex gap-3">
            <input
              type="text"
              value={ingestForm.summary}
              onChange={(e) =>
                setIngestForm((p) => ({ ...p, summary: e.target.value }))
              }
              placeholder="Concise event summary..."
              required
              className="flex-1 rounded border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200"
            />
            <button
              type="submit"
              className="rounded bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-500"
            >
              Submit Event
            </button>
          </div>
        </form>
      )}

      {/* Search & Filters */}
      <form
        onSubmit={handleSearchSubmit}
        className="grid grid-cols-1 gap-2.5 rounded-lg border border-slate-800 bg-slate-900 p-3.5 md:grid-cols-6"
      >
        <div className="relative md:col-span-2">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={filters.search}
            onChange={(e) =>
              setFilters((p) => ({ ...p, search: e.target.value }))
            }
            placeholder="Search IP, email, rule, summary..."
            className="w-full rounded border border-slate-700 bg-slate-950 py-1.5 pl-8 pr-3 text-sm text-slate-200 placeholder:text-slate-500"
          />
        </div>

        <select
          value={filters.severity}
          onChange={(e) =>
            setFilters((p) => ({ ...p, severity: e.target.value }))
          }
          className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-200"
        >
          <option value="">All Severities</option>
          <option value="Critical">Critical</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>

        <select
          value={filters.eventType}
          onChange={(e) =>
            setFilters((p) => ({ ...p, eventType: e.target.value }))
          }
          className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-200"
        >
          <option value="">All Event Types</option>
          {EVENT_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>

        <select
          value={filters.source}
          onChange={(e) =>
            setFilters((p) => ({ ...p, source: e.target.value }))
          }
          className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-sm text-slate-200"
        >
          <option value="">All Sources</option>
          <option value="live_auth">Live Auth / API</option>
          <option value="api_ingest">API Ingest</option>
          <option value="test_simulation">Test Simulation</option>
        </select>

        <div className="flex gap-2">
          <button
            type="submit"
            className="flex-1 rounded bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-slate-700"
          >
            Search
          </button>
          <button
            type="button"
            onClick={() => loadEvents(page)}
            className="rounded border border-slate-700 px-2.5 py-1.5 text-slate-300 hover:bg-slate-800"
            title="Refresh"
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </form>

      {/* Logs Table */}
      <div className="overflow-hidden rounded-lg border border-slate-800 bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-slate-950/60 text-slate-400">
              <tr>
                <th className="px-4 py-3 font-medium">Timestamp</th>
                <th className="px-4 py-3 font-medium">Severity</th>
                <th className="px-4 py-3 font-medium">Type / Source</th>
                <th className="px-4 py-3 font-medium">Source IP</th>
                <th className="px-4 py-3 font-medium">Details</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    Loading security logs...
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No matching security events found.
                  </td>
                </tr>
              ) : (
                events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-800/30">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-slate-400">
                      {new Date(ev.createdAt).toLocaleString()}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <SeverityBadge severity={ev.severity} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <span className="font-mono font-medium text-slate-200">
                          {ev.eventType}
                        </span>
                        <div>
                          <SourceBadge source={ev.source} isTest={ev.isTest} />
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-slate-200">
                      {ev.sourceIp}
                      <div className="text-[11px] text-slate-500">
                        {ev.protocol} · {ev.targetResource}
                      </div>
                    </td>
                    <td className="max-w-md px-4 py-3 text-slate-300">
                      <p>{ev.summary}</p>
                      {(ev.actorEmail || ev.ruleTriggered) && (
                        <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                          {ev.actorEmail ? `actor=${ev.actorEmail} ` : ""}
                          {ev.ruleTriggered ? `rule=${ev.ruleTriggered}` : ""}
                        </p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <StatusBadge status={ev.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <select
                          value={ev.status}
                          onChange={(e) => handleStatusUpdate(ev.id, e.target.value)}
                          aria-label={`Change status for ${ev.eventType}`}
                          className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200"
                        >
                          <option value="Open">Open</option>
                          <option value="Investigating">Investigating</option>
                          <option value="Mitigated">Mitigated</option>
                          <option value="Dismissed">Dismissed</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => onAnalyzeAlert?.(ev)}
                          className="inline-flex items-center gap-1 rounded border border-sky-800/70 bg-sky-950/50 px-2 py-1 text-xs text-sky-300 hover:bg-sky-900/60"
                          title="Explain threat & suggest mitigations with Gemini AI"
                        >
                          <Sparkles size={12} />
                          AI
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-800 px-4 py-3 text-xs text-slate-400">
          <span>
            Showing {events.length} of {total} event(s)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => {
                const next = page - 1;
                setPage(next);
                loadEvents(next);
              }}
              className="rounded border border-slate-700 px-2.5 py-1 text-slate-200 disabled:opacity-40"
            >
              Prev
            </button>
            <span className="font-mono">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => {
                const next = page + 1;
                setPage(next);
                loadEvents(next);
              }}
              className="rounded border border-slate-700 px-2.5 py-1 text-slate-200 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SecurityLogs;
