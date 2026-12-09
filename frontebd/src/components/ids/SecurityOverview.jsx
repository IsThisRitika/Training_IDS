import { useEffect, useState } from "react";
import {
  ShieldAlert,
  Activity,
  ServerCrash,
  GlobeLock,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  FlaskConical,
} from "lucide-react";
import {
  fetchSecurityOverview,
  simulateTestScenario,
  updateSecurityEventStatus,
} from "../../services/securityApi";
import { SeverityBadge, SourceBadge, StatusBadge } from "./SeverityBadge";

const SEVERITY_BAR_COLORS = {
  Critical: "bg-red-500",
  High: "bg-amber-500",
  Medium: "bg-sky-500",
  Low: "bg-slate-500",
};

function SecurityOverview({ onAnalyzeAlert, onNavigateLogs, streamStatus, liveAlertCount }) {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadOverview = async () => {
    try {
      setError("");
      const data = await fetchSecurityOverview();
      setOverview(data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load security telemetry."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, [liveAlertCount]);

  const handleSimulate = async (scenario) => {
    try {
      setSimulating(true);
      setError("");
      setNotice("");
      const res = await simulateTestScenario(scenario);
      setNotice(
        `Generated ${res.eventsCount} labeled test event(s) and ${res.alertsGenerated} correlated alert(s).`
      );
      await loadOverview();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to run test scenario.");
    } finally {
      setSimulating(false);
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await updateSecurityEventStatus(id, status);
      await loadOverview();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update alert status.");
    }
  };

  const severityEntries = Object.entries(
    overview?.severityBreakdown || { Critical: 0, High: 0, Medium: 0, Low: 0 }
  );
  const totalSeverityCount = Math.max(
    severityEntries.reduce((sum, [, count]) => sum + count, 0),
    1
  );

  const timeline = overview?.timeline || [];
  const maxTimeline = Math.max(...timeline.map((t) => t.total), 1);

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-100">
            Security Operations Overview
          </h2>
          <p className="mt-0.5 text-sm text-slate-400">
            Real-time authentication telemetry, threat rule detections, and alert triage.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300">
            <span
              className={`h-2 w-2 rounded-full ${
                streamStatus === "connected"
                  ? "bg-emerald-400"
                  : streamStatus === "reconnecting"
                  ? "bg-amber-400"
                  : "bg-slate-500"
              }`}
            />
            Stream: {streamStatus}
          </span>

          <button
            type="button"
            disabled={simulating}
            onClick={() => handleSimulate("brute_force")}
            className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50"
            title="Generates clearly labeled test events to exercise detection rules"
          >
            <FlaskConical size={14} className="text-amber-400" />
            {simulating ? "Generating..." : "Test Brute-Force (Simulated)"}
          </button>

          <button
            type="button"
            onClick={loadOverview}
            className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded border border-red-800/70 bg-red-950/50 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded border border-amber-800/60 bg-amber-950/40 px-4 py-3 text-sm text-amber-200">
          {notice}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-slate-400">
            <span>Total Security Events</span>
            <Activity size={16} className="text-sky-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-100">
            {loading ? "—" : overview?.totalEvents ?? 0}
          </p>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-slate-400">
            <span>Open High / Critical</span>
            <ShieldAlert size={16} className="text-red-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-red-300">
            {loading ? "—" : overview?.openAlerts ?? 0}
          </p>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-slate-400">
            <span>Auth Failures (24h)</span>
            <ServerCrash size={16} className="text-amber-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-amber-300">
            {loading ? "—" : overview?.authFailures24h ?? 0}
          </p>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-slate-400">
            <span>Flagged Source IPs</span>
            <GlobeLock size={16} className="text-slate-300" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-100">
            {loading ? "—" : overview?.flaggedIpCount ?? 0}
          </p>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Timeline Chart */}
        <section className="rounded-lg border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100">
              Event Volume Timeline (24h)
            </h3>
            <span className="text-xs text-slate-400">
              Total vs. High/Critical
            </span>
          </div>

          {timeline.length === 0 ? (
            <p className="mt-8 text-center text-sm text-slate-500">
              No event telemetry recorded in the last 24 hours.
            </p>
          ) : (
            <div className="mt-5 flex h-44 items-end gap-2 border-b border-slate-800 pb-2">
              {timeline.map((bucket) => {
                const totalHeight = Math.max((bucket.total / maxTimeline) * 100, 6);
                const alertHeight =
                  bucket.highCritical > 0
                    ? Math.max((bucket.highCritical / maxTimeline) * 100, 6)
                    : 0;
                const label = bucket.bucket.slice(11, 16);

                return (
                  <div
                    key={bucket.bucket}
                    className="flex flex-1 flex-col items-center gap-1.5"
                    title={`${bucket.bucket}: ${bucket.total} total (${bucket.highCritical} high/critical)`}
                  >
                    <div className="flex h-32 w-full items-end justify-center gap-1">
                      <div
                        className="w-2.5 rounded-t bg-sky-600/80"
                        style={{ height: `${totalHeight}%` }}
                      />
                      {alertHeight > 0 && (
                        <div
                          className="w-2.5 rounded-t bg-red-500/85"
                          style={{ height: `${alertHeight}%` }}
                        />
                      )}
                    </div>
                    <span className="font-mono text-[10px] text-slate-400">
                      {label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Severity Breakdown */}
        <section className="rounded-lg border border-slate-800 bg-slate-900 p-5">
          <h3 className="text-sm font-semibold text-slate-100">
            Threat Severity Breakdown
          </h3>

          <div className="mt-4 space-y-3">
            {severityEntries.map(([level, count]) => {
              const pct = Math.round((count / totalSeverityCount) * 100);
              return (
                <div key={level} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-300">{level}</span>
                    <span className="font-mono tabular-nums text-slate-400">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded bg-slate-800">
                    <div
                      className={`h-full ${SEVERITY_BAR_COLORS[level] || "bg-slate-500"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {overview?.eventTypeBreakdown?.length > 0 && (
            <div className="mt-5 border-t border-slate-800 pt-4">
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-400">
                Top Event Signatures
              </p>
              <div className="flex flex-wrap gap-2">
                {overview.eventTypeBreakdown.slice(0, 6).map((item) => (
                  <span
                    key={item.eventType}
                    className="rounded border border-slate-800 bg-slate-950 px-2.5 py-1 font-mono text-xs text-slate-300"
                  >
                    {item.eventType}: {item.count}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Suspicious IPs & Recent Alerts */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {/* Top Suspicious IPs */}
        <section className="rounded-lg border border-slate-800 bg-slate-900 p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100">
              Top Source IPs
            </h3>
            <button
              type="button"
              onClick={onNavigateLogs}
              className="text-xs font-medium text-sky-400 hover:text-sky-300"
            >
              View all logs
            </button>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-2 font-medium">IP Address</th>
                  <th className="pb-2 font-medium text-right">Failures</th>
                  <th className="pb-2 font-medium text-right">High/Crit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {(overview?.topSuspiciousIps || []).length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-4 text-center text-slate-500">
                      No source IP activity yet.
                    </td>
                  </tr>
                ) : (
                  overview.topSuspiciousIps.map((row) => (
                    <tr key={row.ip}>
                      <td className="py-2.5 font-mono text-slate-200">
                        {row.ip}
                        {row.isTestOnly && (
                          <span className="ml-1.5 text-[10px] text-amber-400">
                            [TEST]
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-slate-300">
                        {row.failures}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-red-300">
                        {row.highCritical}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Recent High/Critical Alerts */}
        <section className="rounded-lg border border-slate-800 bg-slate-900 p-5 xl:col-span-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100">
              Recent High & Critical Alerts
            </h3>
            <span className="text-xs text-slate-400">
              Latest 12 escalations
            </span>
          </div>

          <div className="mt-4 space-y-2.5">
            {(overview?.recentAlerts || []).length === 0 ? (
              <div className="rounded border border-slate-800 bg-slate-950/60 p-6 text-center text-sm text-slate-500">
                No High or Critical alerts detected yet.
              </div>
            ) : (
              overview.recentAlerts.slice(0, 6).map((alert) => (
                <div
                  key={alert.id}
                  className="flex flex-wrap items-start justify-between gap-3 rounded border border-slate-800 bg-slate-950/70 p-3.5"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <SeverityBadge severity={alert.severity} />
                      <StatusBadge status={alert.status} />
                      <SourceBadge source={alert.source} isTest={alert.isTest} />
                      <span className="font-mono text-xs font-medium text-slate-200">
                        {alert.eventType}
                      </span>
                      <span className="font-mono text-xs text-slate-400">
                        {alert.sourceIp}
                      </span>
                    </div>

                    <p className="text-sm text-slate-200">{alert.summary}</p>

                    <p className="font-mono text-[11px] text-slate-500">
                      {new Date(alert.createdAt).toLocaleString()}
                      {alert.ruleTriggered ? ` · ${alert.ruleTriggered}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {alert.status !== "Mitigated" && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(alert.id, "Mitigated")}
                        className="inline-flex items-center gap-1 rounded border border-emerald-800/70 bg-emerald-950/50 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-900/60"
                      >
                        <CheckCircle2 size={12} />
                        Mitigate
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onAnalyzeAlert?.(alert)}
                      className="inline-flex items-center gap-1 rounded border border-sky-800/70 bg-sky-950/50 px-2.5 py-1 text-xs font-medium text-sky-300 hover:bg-sky-900/60"
                    >
                      <Sparkles size={12} />
                      Analyze AI
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default SecurityOverview;
