
const TECHNIQUES = [
  {
    id: "T1021.001",
    name: "Remote Desktop Protocol",
    tactic: "Lateral Movement",
    indicators: ["RDP_CONNECTION", "RDP_AUTH_FAILURE"],
    evidenceRequired: true,
    description: "Remote desktop activity detected.",
  },
  {
    id: "T1021.002",
    name: "SMB/Windows Admin Shares",
    tactic: "Lateral Movement",
    indicators: ["SMB_CONNECTION", "SMB_ADMIN_SHARE_ACCESS"],
    evidenceRequired: true,
    description: "SMB administrative share activity detected.",
  },
  {
    id: "T1110",
    name: "Brute Force",
    tactic: "Credential Access",
    indicators: ["MULTIPLE_AUTH_FAILURES", "BRUTE_FORCE_SIMULATION"],
    evidenceRequired: true,
    description: "Repeated authentication failures detected.",
  },
  {
    id: "T1078",
    name: "Valid Accounts",
    tactic: "Initial Access",
    indicators: ["SUSPICIOUS_SUCCESSFUL_LOGIN"],
    evidenceRequired: true,
    description: "Suspicious successful authentication detected.",
  },
  {
    id: "T1190",
    name: "Exploit Public-Facing Application",
    tactic: "Initial Access",
    indicators: ["WEB_EXPLOIT_INDICATOR"],
    evidenceRequired: true,
    description: "An application exploitation indicator was detected.",
  },
  {
    id: "T1059",
    name: "Command and Scripting Interpreter",
    tactic: "Execution",
    indicators: ["SUSPICIOUS_COMMAND_EXECUTION"],
    evidenceRequired: true,
    description: "Suspicious command execution indicator detected.",
  },
  {
    id: "T1098",
    name: "Account Manipulation",
    tactic: "Persistence",
    indicators: ["UNEXPECTED_ACCOUNT_CHANGE"],
    evidenceRequired: true,
    description: "An unexpected account modification was detected.",
  },
  {
    id: "T1562.001",
    name: "Disable or Modify Tools",
    tactic: "Defense Evasion",
    indicators: ["SECURITY_TOOL_DISABLED"],
    evidenceRequired: true,
    description: "Security monitoring configuration was modified.",
  },
  {
    id: "T1046",
    name: "Network Service Discovery",
    tactic: "Discovery",
    indicators: ["NETWORK_SERVICE_SCAN"],
    evidenceRequired: true,
    description: "Network service discovery activity was observed.",
  },
];

export const mapMitreTechnique = (event = {}) => {
  const eventType = String(event.eventType || "").toUpperCase();

  const matches = TECHNIQUES.filter((technique) =>
    technique.indicators.includes(eventType)
  );

  return matches.map((technique) => ({
    techniqueId: technique.id,
    techniqueName: technique.name,
    tactic: technique.tactic,
    description: technique.description,
    confidence: event.evidence ? "High" : "Low",
    mappingType: event.evidence
      ? "Evidence-supported"
      : "Indicator-only",
    evidence: event.evidence || null,
    isTest: Boolean(event.isTest),
    sourceEventId: event._id ? String(event._id) : null,
  }));
};

export const getMitreCatalog = () =>
  TECHNIQUES.map((technique) => ({
    id: technique.id,
    name: technique.name,
    tactic: technique.tactic,
    description: technique.description,
  }));

export default mapMitreTechnique;
