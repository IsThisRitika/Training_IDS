import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Download,
  History,
  LoaderCircle,
  Network,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Target,
} from "lucide-react";
import api from "../services/api";

const attackReferences = {
  SSH: {
    id: "T1021.004",
    name: "SSH",
    url: "https://attack.mitre.org/techniques/T1021/004/",
  },
  RDP: {
    id: "T1021.001",
    name: "Remote Desktop Protocol",
    url: "https://attack.mitre.org/techniques/T1021/001/",
  },
  SMB: {
    id: "T1021.002",
    name: "SMB/Windows Admin Shares",
    url: "https://attack.mitre.org/techniques/T1021/002/",
  },
  Telnet: {
    id: "T1021",
    name: "Remote Services",
    url: "https://attack.mitre.org/techniques/T1021/",
  },
  FTP: {
    id: "T1071",
    name: "Application Layer Protocol",
    url: "https://attack.mitre.org/techniques/T1071/",
  },
};

const getAttackReference = (service) => {
  if (!service) return null;

  const normalized = service.toLowerCase();

  if (normalized.includes("rdp")) return attackReferences.RDP;
  if (normalized.includes("smb") || normalized.includes("netbios")) {
    return attackReferences.SMB;
  }
  if (normalized.includes("ssh")) return attackReferences.SSH;
  if (normalized.includes("telnet")) return attackReferences.Telnet;
  if (normalized.includes("ftp")) return attackReferences.FTP;

  return null;
};

const riskClasses = {
  Normal: "border-emerald-800 bg-emerald-950/40 text-emerald-300",
  Exposed: "border-amber-800 bg-amber-950/40 text-amber-300",
  Suspicious: "border-red-800 bg-red-950/40 text-red-300",
};

const formatDate = (value) => {
  if (!value) return "Unknown";
  return new Date(value).toLocaleString();
};

const escapeCsv = (value) =>
  `"${String(value ?? "").replaceAll('"', '""')}"`;

function downloadScanReport(scan) {
  if (!scan) return;

  const rows = [
    [
      "Target",
      "Scan Date",
      "Profile",
      "Port",
      "Protocol",
      "Service",
      "State",
      "Risk",
      "Exposure",
      "Recommendation",
      "MITRE ATT&CK ID",
      "MITRE ATT&CK Technique",
    ],
  ];

  const ports = scan.openPorts || [];

  if (ports.length === 0) {
    rows.push([
      scan.target,
      scan.createdAt,
      scan.profile,
      "",
      "",
      "",
      "",
      "No open ports detected",
      "",
      "",
      "",
      "",
    ]);
  }

  ports.forEach((port) => {
    const attack = getAttackReference(port.service);

    rows.push([
      scan.target,
      scan.createdAt,
      scan.profile,
      port.port,
      port.protocol,
      port.service,
      port.state,
      port.risk,
      port.exposure,
      port.recommendation,
      attack?.id || "",
      attack?.name || "",
    ]);
  });

  const csv = rows.map((row) => row.map(escapeCsv).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `sentinelids-scan-${scan.target}-${Date.now()}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function Metric({ label, value, icon: Icon, tone = "slate" }) {
  const tones = {
    slate: "border-slate-800 bg-slate-900 text-slate-100",
    red: "border-red-900/70 bg-red-950/30 text-red-300",
    amber: "border-amber-900/70 bg-amber-950/30 text-amber-300",
    green: "border-emerald-900/70 bg-emerald-950/30 text-emerald-300",
  };

  return (
    <div className={`rounded-xl border p-4 ${tones[tone]}`}>
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-400">{label}</span>
        <Icon size={17} />
      </div>
      <p className="mt-3 text-2xl font-semibold">{value}</p>
    </div>
  );
}

function NetworkScanner() {
  const [targets, setTargets] = useState([]);
  const [history, setHistory] = useState([]);
  const [target, setTarget] = useState("127.0.0.1");
  const [profile, setProfile] = useState("quick");
  const [customPorts, setCustomPorts] = useState("22,80,443,3000,5000,5173");
  const [scan, setScan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState("");
  const [dbAvailable, setDbAvailable] = useState(true);

  const loadScannerData = async () => {
    try {
      const [targetResponse, historyResponse] = await Promise.all([
        api.get("/scanner/targets"),
        api.get("/scanner/history"),
      ]);

      const availableTargets = targetResponse.data.targets || [];
      setTargets(availableTargets);

      if (
        availableTargets.length > 0 &&
        !availableTargets.some((item) => item.address === target)
      ) {
        setTarget(availableTargets[0].address);
      }

      setHistory(historyResponse.data.scans || []);
      setDbAvailable(historyResponse.data.dbAvailable !== false);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load scanner information. Check the backend connection."
      );
    } finally {
      setInitialLoading(false);
    }
  };

  useEffect(() => {
    loadScannerData();
  }, []);

  const runScan = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await api.post("/scanner/scan", {
        target,
        profile,
        customPorts: profile === "custom" ? customPorts : "",
      });

      const result = response.data.scan;
      setScan(result);
      setHistory((current) => [
        result,
        ...current.filter((item) => item.id !== result.id),
      ]);
      setDbAvailable(response.data.persisted !== false && dbAvailable);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "The network scan could not be completed."
      );
    } finally {
      setLoading(false);
    }
  };

  const displayedScan = scan || history[0] || null;

  const metrics = useMemo(() => {
    const ports = displayedScan?.openPorts || [];

    return {
      open: ports.length,
      suspicious: ports.filter((port) => port.risk === "Suspicious").length,
      exposed: ports.filter((port) => port.risk === "Exposed").length,
      normal: ports.filter((port) => port.risk === "Normal").length,
    };
  }, [displayedScan]);

  if (initialLoading) {
    return (
      <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-slate-400">
        <LoaderCircle className="animate-spin" size={18} />
        Loading network scanner...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Network className="text-sky-400" size={21} />
            <h1 className="text-xl font-semibold text-slate-100">
              Network Scanner
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Discover listening TCP services on authorized local interfaces.
          </p>
        </div>

        <button
          type="button"
          onClick={loadScannerData}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
        >
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      <div className="rounded-xl border border-sky-900/60 bg-sky-950/20 p-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 shrink-0 text-sky-400" size={18} />
          <div>
            <p className="text-sm font-medium text-sky-200">
              Authorized local scanning only
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              The server accepts loopback and local interface addresses
              detected on the machine running the backend. It blocks other
              targets.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-800 bg-red-950/40 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <form
        onSubmit={runScan}
        className="grid gap-4 rounded-xl border border-slate-800 bg-slate-900 p-4 md:grid-cols-2"
      >
        <div>
          <label className="mb-2 block text-xs font-medium text-slate-400">
            Authorized target
          </label>
          <select
            value={target}
            onChange={(event) => setTarget(event.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-sky-500"
            required
          >
            {targets.map((item) => (
              <option key={item.address} value={item.address}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block text-xs font-medium text-slate-400">
            Scan profile
          </label>
          <select
            value={profile}
            onChange={(event) => setProfile(event.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-sky-500"
          >
            <option value="quick">Quick scan</option>
            <option value="standard">Standard scan</option>
            <option value="custom">Custom TCP ports</option>
          </select>
        </div>

        {profile === "custom" && (
          <div className="md:col-span-2">
            <label className="mb-2 block text-xs font-medium text-slate-400">
              Custom ports
            </label>
            <input
              value={customPorts}
              onChange={(event) => setCustomPorts(event.target.value)}
              placeholder="22,80,443,3000"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 font-mono text-sm text-slate-200 outline-none focus:border-sky-500"
            />
            <p className="mt-1 text-xs text-slate-500">
              Enter 1 to 100 TCP ports, separated by commas.
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-2">
          <p className="text-xs text-slate-500">
            Scans are recorded in the audit log.
          </p>
          <button
            type="submit"
            disabled={loading || targets.length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <LoaderCircle className="animate-spin" size={16} />
                Scanning...
              </>
            ) : (
              <>
                <Activity size={16} />
                Start scan
              </>
            )}
          </button>
        </div>
      </form>

      {displayedScan && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                Scan results
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {displayedScan.target} · {displayedScan.profile} ·{" "}
                {formatDate(displayedScan.createdAt)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => downloadScanReport(displayedScan)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800"
            >
              <Download size={14} />
              Export CSV report
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Metric
              label="Open ports"
              value={metrics.open}
              icon={Network}
            />
            <Metric
              label="Suspicious services"
              value={metrics.suspicious}
              icon={ShieldAlert}
              tone="red"
            />
            <Metric
              label="Exposed services"
              value={metrics.exposed}
              icon={Target}
              tone="amber"
            />
            <Metric
              label="Normal services"
              value={metrics.normal}
              icon={ShieldCheck}
              tone="green"
            />
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
            <div className="border-b border-slate-800 px-4 py-3">
              <h3 className="text-sm font-medium text-slate-200">
                Detected services
              </h3>
            </div>

            {displayedScan.openPorts?.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-xs">
                  <thead className="bg-slate-950/70 text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Port</th>
                      <th className="px-4 py-3">Service</th>
                      <th className="px-4 py-3">Risk</th>
                      <th className="px-4 py-3">Exposure</th>
                      <th className="px-4 py-3">Recommendation</th>
                      <th className="px-4 py-3">ATT&CK reference</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {displayedScan.openPorts.map((port) => {
                      const attack = getAttackReference(port.service);

                      return (
                        <tr key={`${port.protocol}-${port.port}`}>
                          <td className="px-4 py-3 font-mono text-slate-200">
                            {port.port}/{port.protocol}
                          </td>
                          <td className="px-4 py-3 text-slate-300">
                            {port.service}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`rounded-full border px-2 py-1 ${
                                riskClasses[port.risk] || riskClasses.Normal
                              }`}
                            >
                              {port.risk}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-400">
                            {port.exposure}
                          </td>
                          <td className="max-w-xs px-4 py-3 text-slate-400">
                            {port.recommendation || "Review this service."}
                          </td>
                          <td className="px-4 py-3">
                            {attack ? (
                              <a
                                href={attack.url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-sky-400 hover:text-sky-300"
                              >
                                {attack.id} · {attack.name}
                              </a>
                            ) : (
                              <span className="text-slate-600">
                                No direct mapping
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="px-4 py-10 text-center">
                <ShieldCheck
                  className="mx-auto mb-2 text-emerald-400"
                  size={25}
                />
                <p className="text-sm text-slate-300">
                  No open ports were detected in this scan.
                </p>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <h3 className="text-sm font-medium text-slate-200">
              MITRE ATT&CK context
            </h3>
            <p className="mt-2 text-xs leading-5 text-slate-400">
              ATT&CK references are investigation leads based on the service
              identified. An open port alone does not prove that an adversary
              used the technique or that an attack occurred.
            </p>
          </div>
        </>
      )}

      <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
        <div className="flex items-center gap-2 border-b border-slate-800 px-4 py-3">
          <History className="text-slate-400" size={16} />
          <h2 className="text-sm font-medium text-slate-200">
            Recent scan history
          </h2>
        </div>

        {!dbAvailable && (
          <p className="border-b border-amber-900/60 bg-amber-950/20 px-4 py-2 text-xs text-amber-300">
            Database unavailable. New scans can run, but persistent history
            cannot be loaded or saved.
          </p>
        )}

        {history.length ? (
          <div className="divide-y divide-slate-800">
            {history.slice(0, 10).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setScan(item)}
                className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-800/50"
              >
                <div>
                  <p className="text-sm text-slate-200">
                    {item.target}{" "}
                    <span className="text-xs text-slate-500">
                      · {item.profile}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {formatDate(item.createdAt)}
                  </p>
                </div>
                <div className="flex gap-3 text-xs">
                  <span className="text-slate-400">
                    {item.openPortsCount ?? item.openPorts?.length ?? 0} open
                  </span>
                  <span className="text-red-300">
                    {item.suspiciousCount || 0} suspicious
                  </span>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <p className="px-4 py-8 text-center text-xs text-slate-500">
            No saved scans yet. Run a scan to see results here.
          </p>
        )}
      </section>
    </div>
  );
}

export default NetworkScanner;