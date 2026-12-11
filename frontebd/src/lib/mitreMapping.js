/**
 * Defensive MITRE ATT&CK mapping catalogue.
 * A mapping is an investigative lead, not proof of compromise.
 */

const EVENT_MAPPINGS = {
  BRUTE_FORCE: [
    {
      id: "T1110",
      name: "Brute Force",
      tactic: "Credential Access",
      confidence: "High",
      note: "Repeated authentication failures crossed the configured detection threshold.",
    },
  ],

  AUTH_FAILURE: [
    {
      id: "T1110.001",
      name: "Password Guessing",
      tactic: "Credential Access",
      confidence: "Low",
      note: "A single failed login is not sufficient evidence. Correlate repeated failures.",
    },
  ],

  SUSPICIOUS_LOGIN: [
    {
      id: "T1078",
      name: "Valid Accounts",
      tactic:
        "Initial Access / Persistence / Privilege Escalation / Defense Evasion",
      confidence: "Medium",
      note: "A successful login followed repeated failures. Investigate the account context.",
    },
  ],

  PORT_SCAN: [
    {
      id: "T1046",
      name: "Network Service Discovery",
      tactic: "Discovery",
      confidence: "High",
      note: "Port probing is consistent with service discovery. A defensive scan is not malicious.",
    },
  ],

  SQL_INJECTION: [
    {
      id: "T1190",
      name: "Exploit Public-Facing Application",
      tactic: "Initial Access",
      confidence: "Medium",
      note: "A SQL injection attempt was observed. This does not prove exploitation.",
    },
  ],

  PRIVILEGE_ESCALATION: [
    {
      id: "T1068",
      name: "Exploitation for Privilege Escalation",
      tactic: "Privilege Escalation",
      confidence: "Medium",
      note: "Use this mapping only when telemetry supports an actual privilege-escalation attempt.",
    },
  ],

  ANOMALOUS_TRAFFIC: [
    {
      id: "T1071",
      name: "Application Layer Protocol",
      tactic: "Command and Control",
      confidence: "Low",
      note: "Generic anomalous traffic is insufficient by itself. Validate protocol and destination context.",
    },
  ],

  RATE_LIMIT_EXCEEDED: [
    {
      id: "T1110",
      name: "Brute Force",
      tactic: "Credential Access",
      confidence: "Low",
      note: "Rate limiting is a defensive signal. Correlate it with authentication activity.",
    },
  ],
};

const REMOTE_SERVICE_PORTS = {
  22: {
    id: "T1021.004",
    name: "SSH",
    tactic: "Lateral Movement",
  },
  445: {
    id: "T1021.002",
    name: "SMB / Windows Admin Shares",
    tactic: "Lateral Movement",
  },
  3389: {
    id: "T1021.001",
    name: "Remote Desktop Protocol",
    tactic: "Lateral Movement",
  },
  5900: {
    id: "T1021.005",
    name: "VNC",
    tactic: "Lateral Movement",
  },
};

export function getMitreMappings(event) {
  const mappings = [
    ...(EVENT_MAPPINGS[event?.eventType] || []),
  ];

  const resource = String(event?.targetResource || "");
  const portMatch = resource.match(
    /(?:TCP|UDP)\s*:?\s*(\d{1,5})/i
  );

  const port = portMatch ? Number(portMatch[1]) : null;
  const remoteService = port
    ? REMOTE_SERVICE_PORTS[port]
    : null;

  if (remoteService && event?.eventType === "PORT_SCAN") {
    mappings.push({
      ...remoteService,
      confidence: "Contextual",
      note:
        "The observed service corresponds to a remote-service technique. " +
        "An open port alone does not establish lateral movement.",
    });
  }

  return mappings;
}

export const MITRE_CATALOGUE = [
  {
    id: "T1046",
    name: "Network Service Discovery",
    tactic: "Discovery",
  },
  {
    id: "T1110",
    name: "Brute Force",
    tactic: "Credential Access",
  },
  {
    id: "T1110.001",
    name: "Password Guessing",
    tactic: "Credential Access",
  },
  {
    id: "T1078",
    name: "Valid Accounts",
    tactic: "Initial Access / Persistence",
  },
  {
    id: "T1190",
    name: "Exploit Public-Facing Application",
    tactic: "Initial Access",
  },
  {
    id: "T1068",
    name: "Exploitation for Privilege Escalation",
    tactic: "Privilege Escalation",
  },
  {
    id: "T1071",
    name: "Application Layer Protocol",
    tactic: "Command and Control",
  },
  {
    id: "T1021.001",
    name: "Remote Desktop Protocol",
    tactic: "Lateral Movement",
  },
  {
    id: "T1021.002",
    name: "SMB / Windows Admin Shares",
    tactic: "Lateral Movement",
  },
  {
    id: "T1021.004",
    name: "SSH",
    tactic: "Lateral Movement",
  },
  {
    id: "T1021.005",
    name: "VNC",
    tactic: "Lateral Movement",
  },
];