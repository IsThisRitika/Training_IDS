import { useEffect, useState } from "react";
import {
  Activity,
  Download,
  Network,
  Radar,
  ShieldCheck,
} from "lucide-react";

import { saveLocalScanResults } from "../../services/scannerApi";
import MitreTechniqueTags from "./MitreTechniqueTags";

const AGENT_URL = "http://127.0.0.1:5055";

function NetworkScannerPanel() {
  const [networks, setNetworks] = useState([]);
  const [subnet, setSubnet] = useState("");
  const [token, setToken] = useState("");
  const [authorized, setAuthorized] = useState(false);
  const [agentStatus, setAgentStatus] = useState("checking");
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const checkAgent = async () => {
    try {
      const [healthResponse, networkResponse] =
        await Promise.all([
          fetch(`${AGENT_URL}/health`),
          fetch(`${AGENT_URL}/networks`),
        ]);

      if (!healthResponse.ok || !networkResponse.ok) {
        throw new Error("Local scanner agent did not respond.");
      }

      const data = await networkResponse.json();
      const available = data.networks || [];

      setNetworks(available);
      setSubnet(
        (current) => current || available[0]?.cidr || ""
      );
      setAgentStatus("connected");
      setError("");
    } catch {
      setAgentStatus("offline");
      setNetworks([]);
    }
  };

  useEffect(() => {
    checkAgent();
  }, []);

  const runScan = async () => {
    try {
      setScanning(true);
      setError("");
      setMessage("");
      setResult(null);

      if (!token.trim()) {
        throw new Error(
          "Enter the token printed by the local scanner terminal."
        );
      }

      if (!subnet) {
        throw new Error(
          "No eligible private network was found on this machine."
        );
      }

      if (!authorized) {
        throw new Error(
          "Confirm that you own or have permission to scan this network."
        );
      }

      const response = await fetch(`${AGENT_URL}/scan`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token.trim()}`,
        },
        body: JSON.stringify({
          subnet,
          authorizationConfirmed: true,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Local network scan failed."
        );
      }

      setResult(data);

      try {
        const saved = await saveLocalScanResults(data);

        setMessage(
          `${data.responsiveHosts} responsive host(s) found. ` +
            `${saved.savedCount} host record(s) saved to SentinelIDS scan history.`
        );
      } catch (saveError) {
        setMessage(
          `${data.responsiveHosts} responsive host(s) found. ` +
            `Results are visible here, but cloud history could not be saved: ` +
            `${
              saveError.response?.data?.message ||
              saveError.message
            }`
        );
      }
    } catch (err) {
      setError(
        err.message || "Unable to run the network scan."
      );
    } finally {
      setScanning(false);
    }
  };

  const exportScan = () => {
    if (!result) return;

    const rows = [
      [
        "Subnet",
        "Host",
        "Port",
        "Protocol",
        "Service",
        "Risk",
        "Recommendation",
      ],
    ];

    for (const host of result.hosts || []) {
      for (const port of host.openPorts || []) {
        rows.push([
          result.subnet,
          host.target,
          port.port,
          port.protocol,
          port.service,
          port.risk,
          port.recommendation,
        ]);
      }
    }

    const quote = (value) =>
      `"${String(value ?? "").replaceAll('"', '""')}"`;

    const csv = rows
      .map((row) => row.map(quote).join(","))
      .join("\r\n");

    const url = URL.createObjectURL(
      new Blob(["\uFEFF", csv], {
        type: "text/csv;charset=utf-8",
      })
    );

    const link = document.createElement("a");

    link.href = url;
    link.download =
      `sentinelids-network-scan-${new Date()
        .toISOString()
        .slice(0, 10)}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  return (
    <section className="space-y-4 rounded-lg border border-slate-700 bg-slate-900 p-4 md:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Radar size={18} className="text-sky-400" />
            <h3 className="text-sm font-semibold text-slate-100">
              Live Network Discovery
            </h3>
          </div>

          <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-400">
            Uses a scanner agent running on this computer.
            The deployed cloud server cannot directly see your
            laptop's private LAN. Only directly connected private
            IPv4 subnets are offered; public IP ranges are blocked.
          </p>
        </div>

        <span
          className={`rounded border px-2 py-1 text-[11px] ${
            agentStatus === "connected"
              ? "border-emerald-800 bg-emerald-950/40 text-emerald-300"
              : "border-amber-800 bg-amber-950/40 text-amber-300"
          }`}
        >
          Agent:{" "}
          {agentStatus === "connected"
            ? "Connected"
            : agentStatus === "offline"
              ? "Not running"
              : "Checking"}
        </span>
      </div>

      {agentStatus === "offline" && (
        <div className="rounded border border-amber-800/70 bg-amber-950/30 p-3 text-xs text-amber-200">
          Start the local agent from the server folder using{" "}
          <code>node localScannerAgent.js</code>, keep its
          terminal open, then refresh the agent status.
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
        <label className="space-y-1 text-xs text-slate-400">
          Authorized local subnet

          <select
            value={subnet}
            onChange={(event) => setSubnet(event.target.value)}
            disabled={!networks.length || scanning}
            className="w-full rounded border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200"
          >
            {networks.length ? (
              networks.map((network) => (
                <option
                  key={network.cidr}
                  value={network.cidr}
                >
                  {network.cidr} · interface{" "}
                  {network.interfaceAddress}
                </option>
              ))
            ) : (
              <option value="">
                No local subnet detected
              </option>
            )}
          </select>
        </label>

        <label className="space-y-1 text-xs text-slate-400">
          Local scanner token

          <input
            type="password"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            placeholder="Paste token from scanner terminal"
            autoComplete="off"
            className="w-full rounded border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200"
          />
        </label>

        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={checkAgent}
            className="rounded border border-slate-700 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800"
          >
            Refresh
          </button>

          <button
            type="button"
            onClick={runScan}
            disabled={
              scanning ||
              agentStatus !== "connected" ||
              !networks.length
            }
            className="inline-flex items-center gap-1.5 rounded bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Activity size={14} />
            {scanning ? "Scanning..." : "Scan network"}
          </button>
        </div>
      </div>

      <label className="flex items-start gap-2 text-xs leading-5 text-slate-300">
        <input
          type="checkbox"
          checked={authorized}
          onChange={(event) =>
            setAuthorized(event.target.checked)
          }
          className="mt-1 accent-sky-500"
        />

        I own this network or have explicit authorization
        from its owner to discover devices and check the
        listed TCP ports.
      </label>

      {error && (
        <p className="rounded border border-red-800/70 bg-red-950/40 px-3 py-2 text-xs text-red-300">
          {error}
        </p>
      )}

      {message && (
        <p className="rounded border border-sky-800/70 bg-sky-950/30 px-3 py-2 text-xs text-sky-200">
          {message}
        </p>
      )}

      {result && (
        <div className="space-y-3 border-t border-slate-800 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-4 text-xs text-slate-300">
              <span>
                <strong className="font-mono text-slate-100">
                  {result.addressesChecked}
                </strong>{" "}
                addresses checked
              </span>

              <span>
                <strong className="font-mono text-slate-100">
                  {result.responsiveHosts}
                </strong>{" "}
                responsive hosts
              </span>

              <span>
                <strong className="font-mono text-slate-100">
                  {result.totalOpenPorts}
                </strong>{" "}
                open TCP ports
              </span>

              <span>
                <strong className="font-mono text-amber-300">
                  {result.highRiskServices}
                </strong>{" "}
                high-risk services
              </span>

              <span>
                {(result.durationMs / 1000).toFixed(1)}s
              </span>
            </div>

            <button
              type="button"
              onClick={exportScan}
              className="inline-flex items-center gap-1.5 rounded border border-slate-700 px-3 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
            >
              <Download size={13} />
              Export scan CSV
            </button>
          </div>

          {(result.hosts || []).length === 0 ? (
            <div className="rounded border border-slate-800 bg-slate-950/50 p-4 text-center text-xs text-slate-400">
              No hosts responded on the selected discovery
              ports. This does not prove the devices are absent;
              firewalls may block probes.
            </div>
          ) : (
            result.hosts.map((host) => (
              <article
                key={host.target}
                className="rounded border border-slate-800 bg-slate-950/60 p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                    <Network
                      size={14}
                      className="text-sky-400"
                    />
                    <span className="font-mono">
                      {host.target}
                    </span>
                  </div>

                  <span className="text-[11px] text-slate-400">
                    {host.openPortsCount} open port(s)
                  </span>
                </div>

                <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {host.openPorts.map((port) => (
                    <div
                      key={`${host.target}:${port.port}`}
                      className="rounded border border-slate-800 p-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs text-slate-100">
                          {port.port}/TCP · {port.service}
                        </span>

                        <span
                          className={`text-[10px] font-semibold ${
                            port.risk === "High"
                              ? "text-red-300"
                              : port.risk === "Medium"
                                ? "text-amber-300"
                                : "text-slate-400"
                          }`}
                        >
                          {port.risk} risk
                        </span>
                      </div>

                      <p className="mt-1 text-[11px] leading-4 text-slate-400">
                        {port.recommendation}
                      </p>

                      <MitreTechniqueTags
                        event={{
                          eventType: "PORT_SCAN",
                          targetResource: `TCP:${port.port}`,
                        }}
                      />
                    </div>
                  ))}
                </div>
              </article>
            ))
          )}

          <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <ShieldCheck size={13} />
            Open ports indicate reachable services, not
            confirmed vulnerabilities or successful attacks.
          </p>
        </div>
      )}
    </section>
  );
}

export default NetworkScannerPanel;