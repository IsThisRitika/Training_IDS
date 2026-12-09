const SEVERITY_STYLES = {
  Critical: "border-red-800/70 bg-red-950/70 text-red-300",
  High: "border-amber-800/70 bg-amber-950/70 text-amber-300",
  Medium: "border-sky-800/70 bg-sky-950/70 text-sky-300",
  Low: "border-slate-700 bg-slate-800 text-slate-300",
};

const STATUS_STYLES = {
  Open: "border-red-800/60 bg-red-950/50 text-red-300",
  Investigating: "border-amber-800/60 bg-amber-950/50 text-amber-300",
  Mitigated: "border-emerald-800/60 bg-emerald-950/50 text-emerald-300",
  Dismissed: "border-slate-700 bg-slate-800/80 text-slate-400",
};

export function SeverityBadge({ severity }) {
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${
        SEVERITY_STYLES[severity] || SEVERITY_STYLES.Low
      }`}
    >
      {severity || "Low"}
    </span>
  );
}

export function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${
        STATUS_STYLES[status] || STATUS_STYLES.Open
      }`}
    >
      {status || "Open"}
    </span>
  );
}

export function SourceBadge({ source, isTest }) {
  if (isTest || source === "test_simulation") {
    return (
      <span className="inline-flex items-center rounded border border-amber-700/60 bg-amber-950/40 px-1.5 py-0.5 font-mono text-[11px] font-medium text-amber-300">
        TEST EVENT
      </span>
    );
  }

  if (source === "api_ingest") {
    return (
      <span className="inline-flex items-center rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-slate-300">
        INGEST
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded border border-emerald-800/60 bg-emerald-950/40 px-1.5 py-0.5 font-mono text-[11px] text-emerald-300">
      LIVE
    </span>
  );
}
