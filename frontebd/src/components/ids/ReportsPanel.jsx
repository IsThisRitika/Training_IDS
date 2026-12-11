
import { useEffect, useState } from "react";
import { Download, FileText, Printer, RefreshCw } from "lucide-react";
import api from "../../services/api";

function ReportsPanel() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/reports");
      setReport(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to generate assessment."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const downloadCSV = async () => {
    try {
      const response = await api.get("/reports/download", {
        responseType: "blob",
      });

      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = "sentinelids-security-assessment.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(
        err.response?.data?.message || "Report download failed."
      );
    }
  };

  if (loading) {
    return <p className="p-5 text-sm text-slate-400">Generating report...</p>;
  }

  if (!report) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-red-300">{error}</p>
        <button onClick={load} className="rounded-lg bg-sky-600 px-3 py-2 text-xs">
          Retry
        </button>
      </div>
    );
  }

  const summary = report.summary;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Security Assessment Reports</h2>
          <p className="mt-1 text-sm text-slate-400">
            Consolidated network findings and incident assessment.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={load}
            className="rounded-lg border border-slate-700 p-2"
            aria-label="Refresh report"
          >
            <RefreshCw size={16} />
          </button>

          <button
            onClick={downloadCSV}
            className="flex items-center gap-2 rounded-lg bg-sky-600 px-3 py-2 text-xs"
          >
            <Download size={15} />
            CSV
          </button>

          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs"
          >
            <Printer size={15} />
            Print / PDF
          </button>
        </div>
      </div>

      {error && (
        <p className="text-sm text-red-300">{error}</p>
      )}

      <div
        id="security-report"
        className="space-y-5 rounded-xl border border-slate-800 bg-slate-900 p-5 print:border-0 print:bg-white print:p-0 print:text-black"
      >
        <header className="border-b border-slate-700 pb-4 print:border-black">
          <div className="flex items-center gap-2">
            <FileText size={22} />
            <h1 className="text-lg font-bold">SentinelIDS Security Assessment</h1>
          </div>
          <p className="mt-2 text-xs text-slate-400 print:text-black">
            Generated: {new Date(report.generatedAt).toLocaleString()}
          </p>
        </header>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {[
            ["Scans", summary.scanCount],
            ["Assets", summary.assetCount],
            ["Incidents", summary.incidentCount],
            ["Critical", summary.severityCounts.Critical],
            ["High", summary.severityCounts.High],
            ["Medium", summary.severityCounts.Medium],
          ].map(([label, value]) => (
            <div
              key={label}
              className="rounded-lg border border-slate-700 p-3 print:border-black"
            >
              <p className="text-xs text-slate-400 print:text-black">{label}</p>
              <p className="mt-1 text-2xl font-semibold">{value}</p>
            </div>
          ))}
        </div>

        <section>
          <h2 className="mb-3 text-sm font-semibold">Network assessment</h2>

          {report.assets.length === 0 ? (
            <p className="text-sm text-slate-400">No saved scan records.</p>
          ) : (
            report.assets.map((asset) => (
              <div
                key={asset.id}
                className="mb-3 break-inside-avoid rounded-lg border border-slate-700 p-3 print:border-black"
              >
                <div className="flex flex-wrap justify-between gap-2">
                  <strong className="text-sm">{asset.target}</strong>
                  <span className="text-xs">{asset.riskLevel} · {asset.riskScore}/100</span>
                </div>

                <p className="mt-1 text-xs text-slate-400 print:text-black">
                  {new Date(asset.date).toLocaleString()} · {asset.openPortsCount} open ports
                </p>

                {asset.findings.map((finding, index) => (
                  <div
                    key={`${finding.port}-${index}`}
                    className="mt-2 border-t border-slate-800 pt-2 text-xs print:border-black"
                  >
                    <strong>
                      {finding.port}/{finding.protocol} · {finding.service}
                    </strong>
                    <p className="mt-1">
                      Severity: {finding.severity} · Remediation: {finding.remediationStatus}
                    </p>
                    <p className="mt-1 text-slate-400 print:text-black">
                      {finding.recommendation}
                    </p>
                  </div>
                ))}
              </div>
            ))
          )}
        </section>

        <section>
          <h2 className="mb-3 text-sm font-semibold">Incident assessment</h2>

          {report.incidents.length === 0 ? (
            <p className="text-sm text-slate-400">No incidents recorded.</p>
          ) : (
            report.incidents.map((incident) => (
              <div
                key={incident.id}
                className="mb-3 break-inside-avoid rounded-lg border border-slate-700 p-3 print:border-black"
              >
                <div className="flex justify-between gap-2">
                  <strong className="text-sm">{incident.title}</strong>
                  <span className="text-xs">{incident.severity}</span>
                </div>
                <p className="mt-1 text-xs">{incident.description}</p>
                <p className="mt-2 text-xs">
                  Status: {incident.status} · Assignee: {incident.assignedTo || "Unassigned"}
                </p>

                {incident.techniques?.map((technique) => (
                  <p key={technique.techniqueId} className="mt-1 text-xs">
                    {technique.techniqueId} · {technique.techniqueName} · {technique.confidence}
                  </p>
                ))}

                <p className="mt-2 text-xs text-slate-400 print:text-black">
                  Remediation: {incident.remediation || "Not recorded"}
                </p>
              </div>
            ))
          )}
        </section>

        <footer className="border-t border-slate-700 pt-3 text-xs text-slate-500 print:border-black print:text-black">
          This report contains recorded scan observations and security incidents.
          It does not establish that an attack occurred solely from an exposed port.
        </footer>
      </div>
    </div>
  );
}

export default ReportsPanel;
