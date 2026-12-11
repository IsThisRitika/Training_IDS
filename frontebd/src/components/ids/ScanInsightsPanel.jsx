
import { useEffect, useState } from "react";
import {
  RefreshCw,
  Download,
  GitCompareArrows,
  ShieldAlert,
  Server,
} from "lucide-react";
import api from "../../services/api";

const riskColor = {
  Critical: "text-red-300 bg-red-950/40",
  High: "text-orange-300 bg-orange-950/40",
  Medium: "text-amber-300 bg-amber-950/40",
  Low: "text-emerald-300 bg-emerald-950/40",
};

function ScanInsightsPanel() {
  const [assets, setAssets] = useState([]);
  const [history, setHistory] = useState([]);
  const [comparison, setComparison] = useState(null);
  const [first, setFirst] = useState("");
  const [second, setSecond] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");

    try {
      const [assetResponse, historyResponse] = await Promise.all([
        api.get("/scan-insights/assets"),
        api.get("/scan-insights/history"),
      ]);

      setAssets(assetResponse.data.assets || []);
      setHistory(historyResponse.data.scans || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load scan insights."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const compare = async () => {
    setError("");
    setComparison(null);

    try {
      const response = await api.get("/scan-insights/compare", {
        params: {
          firstScanId: first,
          secondScanId: second,
        },
      });

      setComparison(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to compare scans."
      );
    }
  };

  const updateRemediation = async (scanId, port, status, notes) => {
    const key = `${scanId}-${port}`;
    setUpdating(key);
    setError("");

    try {
      await api.patch(
        `/scan-insights/${scanId}/ports/${port}/remediation`,
        { status, notes }
      );

      await load();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update remediation."
      );
    } finally {
      setUpdating("");
    }
  };

  const downloadReport = async () => {
    try {
      const response = await api.get("/reports/download", {
        responseType: "blob",
      });

      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");

      link.href = url;
      link.download = "sentinelids-security-report.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to download the report."
      );
    }
  };

  if (loading) {
    return (
      <p className="p-6 text-sm text-slate-400">
        Loading asset intelligence...
      </p>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-100">
            Asset Intelligence
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Inventory, risk assessment, scan comparison and remediation.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={load}
            className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800"
            title="Refresh"
          >
            <RefreshCw size={16} />
          </button>

          <button
            onClick={downloadReport}
            className="flex items-center gap-2 rounded-lg bg-sky-600 px-3 py-2 text-xs font-medium text-white hover:bg-sky-500"
          >
            <Download size={15} />
            Download report
          </button>
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-red-800 bg-red-950/30 p-3 text-sm text-red-300">
          {error}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <Server className="mb-3 text-sky-400" size={19} />
          <p className="text-xs text-slate-400">Discovered assets</p>
          <p className="mt-2 text-2xl font-semibold">{assets.length}</p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <ShieldAlert className="mb-3 text-red-400" size={19} />
          <p className="text-xs text-slate-400">High / Critical assets</p>
          <p className="mt-2 text-2xl font-semibold">
            {assets.filter((a) =>
              ["High", "Critical"].includes(a.riskLevel)
            ).length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
          <GitCompareArrows className="mb-3 text-amber-400" size={19} />
          <p className="text-xs text-slate-400">Saved scans</p>
          <p className="mt-2 text-2xl font-semibold">{history.length}</p>
        </div>
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
        <h3 className="border-b border-slate-800 px-4 py-3 text-sm font-semibold">
          Asset inventory
        </h3>

        {assets.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-500">
            No saved assets. Run a network scan first.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-xs">
              <thead className="bg-slate-950 text-slate-500">
                <tr>
                  <th className="p-3">Target</th>
                  <th className="p-3">Open ports</th>
                  <th className="p-3">Suspicious</th>
                  <th className="p-3">Risk score</th>
                  <th className="p-3">Risk level</th>
                  <th className="p-3">Last seen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {assets.map((asset) => (
                  <tr key={asset.assetId}>
                    <td className="p-3 font-mono">{asset.target}</td>
                    <td className="p-3">{asset.openPortsCount}</td>
                    <td className="p-3 text-red-300">
                      {asset.suspiciousCount}
                    </td>
                    <td className="p-3">{asset.riskScore}/100</td>
                    <td className="p-3">
                      <span className={`rounded px-2 py-1 ${riskColor[asset.riskLevel]}`}>
                        {asset.riskLevel}
                      </span>
                    </td>
                    <td className="p-3 text-slate-400">
                      {new Date(asset.lastSeen).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900 p-4">
        <h3 className="mb-4 text-sm font-semibold">
          Compare scans
        </h3>

        <div className="grid gap-3 md:grid-cols-2">
          <select
            value={first}
            onChange={(e) => setFirst(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 p-2 text-sm"
          >
            <option value="">Select first scan</option>
            {history.map((scan) => (
              <option key={scan._id} value={scan._id}>
                {scan.target} · {new Date(scan.createdAt).toLocaleString()}
              </option>
            ))}
          </select>

          <select
            value={second}
            onChange={(e) => setSecond(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 p-2 text-sm"
          >
            <option value="">Select second scan</option>
            {history.map((scan) => (
              <option key={scan._id} value={scan._id}>
                {scan.target} · {new Date(scan.createdAt).toLocaleString()}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={compare}
          disabled={!first || !second}
          className="mt-3 rounded-lg bg-sky-600 px-4 py-2 text-xs font-medium text-white disabled:opacity-40"
        >
          Compare selected scans
        </button>

        {comparison && (
          <div className="mt-4 space-y-3 rounded-lg border border-slate-700 p-4">
            <p className="text-sm font-medium">
              {comparison.target}
            </p>

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded bg-red-950/40 p-3">
                <p className="text-red-300">New ports</p>
                <p className="mt-1 text-xl">{comparison.summary.newPorts}</p>
              </div>
              <div className="rounded bg-emerald-950/40 p-3">
                <p className="text-emerald-300">Closed ports</p>
                <p className="mt-1 text-xl">{comparison.summary.closedPorts}</p>
              </div>
              <div className="rounded bg-slate-800 p-3">
                <p className="text-slate-300">Unchanged</p>
                <p className="mt-1 text-xl">{comparison.summary.unchangedPorts}</p>
              </div>
            </div>

            <p className="text-xs text-slate-400">
              Risk score change: {comparison.riskScoreChange > 0 ? "+" : ""}
              {comparison.riskScoreChange}
            </p>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
        <h3 className="border-b border-slate-800 px-4 py-3 text-sm font-semibold">
          Port remediation
        </h3>

        {history.flatMap((scan) =>
          (scan.openPorts || []).map((port) => ({
            ...port,
            scanId: scan._id,
            target: scan.target,
          }))
        ).length === 0 ? (
          <p className="p-5 text-sm text-slate-500">
            No saved port findings to remediate.
          </p>
        ) : (
          <div className="divide-y divide-slate-800">
            {history.flatMap((scan) =>
              (scan.openPorts || []).map((port) => ({
                ...port,
                scanId: scan._id,
                target: scan.target,
              }))
            ).map((port) => {
              const key = `${port.scanId}-${port.port}`;

              return (
                <div key={key} className="space-y-2 p-4">
                  <div className="flex flex-wrap justify-between gap-2">
                    <p className="text-sm font-medium">
                      {port.target} · {port.port}/{port.protocol}
                    </p>
                    <span className="text-xs text-slate-400">
                      {port.risk}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500">
                    {port.recommendation}
                  </p>

                  <div className="flex flex-wrap gap-2">
                    <select
                      value={port.remediationStatus || "Not Started"}
                      onChange={(e) =>
                        updateRemediation(
                          port.scanId,
                          port.port,
                          e.target.value,
                          port.remediationNotes || ""
                        )
                      }
                      disabled={updating === key}
                      className="rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs"
                    >
                      <option>Not Started</option>
                      <option>In Progress</option>
                      <option>Resolved</option>
                    </select>

                    <input
                      key={`${key}-${port.remediationNotes || ""}`}
                      defaultValue={port.remediationNotes || ""}
                      maxLength={1000}
                      placeholder="Remediation notes"
                      className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs"
                      onBlur={(e) => {
                        if (e.target.value !== (port.remediationNotes || "")) {
                          updateRemediation(
                            port.scanId,
                            port.port,
                            port.remediationStatus || "Not Started",
                            e.target.value
                          );
                        }
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default ScanInsightsPanel;
