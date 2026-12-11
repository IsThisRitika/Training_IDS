import "dotenv/config";
import crypto from "node:crypto";
import net from "node:net";
import os from "node:os";
import express from "express";

const app = express();
const HOST = "127.0.0.1";
const PORT = Number(process.env.LOCAL_SCANNER_PORT || 5055);
const TOKEN =
  process.env.LOCAL_SCANNER_TOKEN ||
  crypto.randomBytes(24).toString("hex");

const ALLOWED_ORIGINS = new Set([
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://trainingidsfrontend-a3dukapq8-isthisritika.vercel.app",
  ...(process.env.LOCAL_SCANNER_ALLOWED_ORIGINS || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean),
]);

const PORTS = [22, 80, 443, 445, 3389, 3306, 5432, 27017];

const SERVICE_NAMES = {
  22: "SSH",
  80: "HTTP",
  443: "HTTPS",
  445: "SMB",
  3389: "RDP",
  3306: "MySQL",
  5432: "PostgreSQL",
  27017: "MongoDB",
};

const HIGH_RISK_PORTS = new Set([445, 3389, 27017]);
const MEDIUM_RISK_PORTS = new Set([3306, 5432, 22]);

const ipToInt = (ip) => {
  const parts = String(ip).split(".").map(Number);

  if (
    parts.length !== 4 ||
    parts.some(
      (number) =>
        !Number.isInteger(number) || number < 0 || number > 255
    )
  ) {
    return null;
  }

  return (
    (((parts[0] << 24) >>> 0) +
      (parts[1] << 16) +
      (parts[2] << 8) +
      parts[3]) >>>
    0
  );
};

const intToIp = (number) =>
  [
    (number >>> 24) & 255,
    (number >>> 16) & 255,
    (number >>> 8) & 255,
    number & 255,
  ].join(".");

const isPrivate = (ip) => {
  const number = ipToInt(ip);
  if (number === null) return false;

  const first = (number >>> 24) & 255;
  const second = (number >>> 16) & 255;

  return (
    first === 10 ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 168)
  );
};

const prefixFromMask = (mask) => {
  const number = ipToInt(mask);
  if (number === null) return null;

  const bits = number.toString(2).padStart(32, "0");

  if (!/^1*0*$/.test(bits)) return null;

  return bits.indexOf("0") === -1 ? 32 : bits.indexOf("0");
};

function getLocalNetworks() {
  const found = new Map();
  const ownIps = new Set();

  for (const entries of Object.values(os.networkInterfaces())) {
    for (const entry of entries || []) {
      if (
        entry.family !== "IPv4" ||
        entry.internal ||
        !isPrivate(entry.address)
      ) {
        continue;
      }

      const prefix = prefixFromMask(entry.netmask);
      const address = ipToInt(entry.address);

      if (prefix === null || address === null) continue;

      // Never expand beyond a /24 network.
      const safePrefix = Math.max(prefix, 24);
      const mask = (0xffffffff << (32 - safePrefix)) >>> 0;
      const network = (address & mask) >>> 0;
      const broadcast = (network | (~mask >>> 0)) >>> 0;

      if (broadcast - network > 254) continue;

      const cidr = `${intToIp(network)}/${safePrefix}`;

      found.set(cidr, {
        cidr,
        network,
        broadcast,
        interfaceAddress: entry.address,
      });

      ownIps.add(entry.address);
    }
  }

  return {
    networks: [...found.values()],
    ownIps,
  };
}

function probe(host, port, timeoutMs = 350) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let finished = false;

    const finish = (open) => {
      if (finished) return;

      finished = true;
      socket.destroy();

      resolve({ port, open });
    };

    socket.setTimeout(timeoutMs);

    socket.once("connect", () => finish(true));
    socket.once("timeout", () =>
      finish(Boolean(socket.remoteAddress))
    );
    socket.once("error", () => finish(false));

    socket.connect(port, host);
  });
}

async function mapLimit(items, limit, worker) {
  const output = new Array(items.length);
  let next = 0;

  await Promise.all(
    Array.from(
      { length: Math.min(limit, items.length) },
      async () => {
        while (next < items.length) {
          const index = next++;
          output[index] = await worker(items[index]);
        }
      }
    )
  );

  return output;
}

app.use((req, res, next) => {
  const origin = req.headers.origin;

  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader(
      "Access-Control-Allow-Methods",
      "GET,POST,OPTIONS"
    );
    res.setHeader(
      "Access-Control-Allow-Headers",
      "Content-Type,Authorization"
    );
    res.setHeader("Access-Control-Allow-Private-Network", "true");
  }

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

app.use(express.json({ limit: "24kb" }));

app.get("/health", (_req, res) => {
  res.json({
    status: "ready",
    service: "SentinelIDS Local Scanner Agent",
  });
});

app.get("/networks", (_req, res) => {
  const { networks } = getLocalNetworks();

  res.json({
    networks: networks.map((item) => ({
      cidr: item.cidr,
      interfaceAddress: item.interfaceAddress,
      maximumHosts: item.broadcast - item.network - 1,
    })),
  });
});

app.post("/scan", async (req, res) => {
  const auth = req.headers.authorization || "";

  if (auth !== `Bearer ${TOKEN}`) {
    return res.status(401).json({
      message: "Invalid local scanner token.",
    });
  }

  if (req.body?.authorizationConfirmed !== true) {
    return res.status(400).json({
      message: "Explicit network authorization confirmation is required.",
    });
  }

  const { networks, ownIps } = getLocalNetworks();

  const selected = networks.find(
    (item) => item.cidr === req.body?.subnet
  );

  if (!selected) {
    return res.status(403).json({
      message:
        "Only a directly connected private IPv4 subnet is allowed.",
    });
  }

  const hosts = [];

  for (
    let current = selected.network + 1;
    current < selected.broadcast;
    current += 1
  ) {
    const ip = intToIp(current >>> 0);

    if (!ownIps.has(ip)) {
      hosts.push(ip);
    }
  }

  const startedAt = Date.now();

  const results = await mapLimit(hosts, 16, async (host) => {
    const checks = await Promise.all(
      PORTS.map((port) => probe(host, port))
    );

    const openPorts = checks
      .filter((item) => item.open)
      .map((item) => {
        const risk = HIGH_RISK_PORTS.has(item.port)
          ? "High"
          : MEDIUM_RISK_PORTS.has(item.port)
            ? "Medium"
            : "Low";

        let recommendation =
          "Confirm that this service is required and protected by host firewall rules.";

        if (item.port === 445) {
          recommendation =
            "Restrict SMB to trusted devices and disable legacy SMB versions.";
        } else if (item.port === 3389) {
          recommendation =
            "Restrict RDP to trusted networks and require strong authentication.";
        } else if (item.port === 27017) {
          recommendation =
            "Bind MongoDB to trusted interfaces and require authentication.";
        } else if ([3306, 5432].includes(item.port)) {
          recommendation =
            "Restrict database access to required hosts only.";
        } else if (item.port === 22) {
          recommendation =
            "Prefer key-based SSH authentication and disable password login where practical.";
        }

        return {
          port: item.port,
          protocol: "TCP",
          service: SERVICE_NAMES[item.port] || `TCP/${item.port}`,
          state: "open",
          risk,
          exposure: "LocalNetwork",
          recommendation,
        };
      });

    if (!openPorts.length) return null;

    return {
      target: host,
      portsScanned: PORTS.length,
      openPortsCount: openPorts.length,
      suspiciousCount: openPorts.filter(
        (port) => port.risk === "High"
      ).length,
      exposedCount: openPorts.filter(
        (port) => port.risk !== "Low"
      ).length,
      openPorts,
    };
  });

  const activeHosts = results.filter(Boolean);

  return res.json({
    mode: "LIVE_LOCAL_AGENT",
    subnet: selected.cidr,
    addressesChecked: hosts.length,
    responsiveHosts: activeHosts.length,
    totalOpenPorts: activeHosts.reduce(
      (sum, host) => sum + host.openPortsCount,
      0
    ),
    highRiskServices: activeHosts.reduce(
      (sum, host) => sum + host.suspiciousCount,
      0
    ),
    durationMs: Date.now() - startedAt,
    hosts: activeHosts,
    scannedAt: new Date().toISOString(),
  });
});

app.listen(PORT, HOST, () => {
  console.log("\nSentinelIDS Local Scanner Agent is running.");
  console.log(`Local endpoint: http://${HOST}:${PORT}`);
  console.log(
    "Bound to 127.0.0.1 only; public network access is disabled."
  );
  console.log(`Scanner token: ${TOKEN}\n`);
  console.log("Keep this terminal open while using Live Network Scan.\n");
});