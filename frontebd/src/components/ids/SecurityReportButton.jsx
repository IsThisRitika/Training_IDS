import { useState } from "react";
import { FileDown } from "lucide-react";
import { fetchSecurityEvents } from "../../services/securityApi";
import { getMitreMappings } from "../../lib/mitreMapping";

const csvCell = (value) =>
  `"${String(value ?? "").replaceAll('"', '""')}"`;

function SecurityReportButton({ filters = {} }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const exportReport = async () => {
    try {
      setBusy(true);
      setError("");

      const result = await fetchSecurityEvents({
        ...filters,
        page: 1,
        limit: 100,
      });

      const events = result.events || [];

      const columns = [
        "Timestamp",
        "Severity",
        "Event Type",
        "Source",
        "Simulation",
        "Source IP",
        "Destination IP",
        "Protocol",
        "Target",
        "Summary",
        "Status",
        "Detection Rule",
        "MITRE Technique IDs",
        "MITRE Technique Names",
      ];

      const rows = events.map((event) => {
        const mappings = getMitreMappings(event);

        return [
          event.createdAt,
          event.severity,
          event.eventType,
          event.source,
          event.isTest ? "SIMULATED" : "REAL_TELEMETRY",
          event.sourceIp,
          event.destinationIp,
          event.protocol,
          event.targetResource,
          event.summary,
          event.status,
          event.ruleTriggered,
          mappings.map((item) => item.id).join("; "),
          mappings.map((item) => item.name).join("; "),
        ];
      });

      const csv = [columns, ...rows]
        .map((row) => row.map(csvCell).join(","))
        .join("\r\n");

      const blob = new Blob(["\uFEFF", csv], {
        type: "text/csv;charset=utf-8;",
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download =
        `sentinelids-security-report-${new Date()
          .toISOString()
          .slice(0, 10)}.csv`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(url);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to generate the security report."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={exportReport}
        disabled={busy}
        className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:cursor-wait disabled:opacity-50"
      >
        <FileDown size={14} />
        {busy ? "Generating..." : "Export report (CSV)"}
      </button>

      {error && (
        <span className="max-w-56 text-right text-[11px] text-red-300">
          {error}
        </span>
      )}
    </div>
  );
}

export default SecurityReportButton;