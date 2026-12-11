
import { useEffect, useState } from "react";
import { useLocation, useNavigate, Navigate } from "react-router-dom";
import { BellRing, X } from "lucide-react";

import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";
import Footer from "../components/Footer";
import AuthStatusCard from "../components/AuthStatusCard";
import AssignmentTracker from "../components/AssignmentTracker";
import StudyResourceFinder from "../components/StudyResourceFinder";
import AIStudyAssistant from "../components/AIStudyAssistant";

import SecurityOverview from "../components/ids/SecurityOverview";
import SecurityLogs from "../components/ids/SecurityLogs";
import AlertsCenter from "../components/ids/AlertsCenter";
import ScanInsightsPanel from "../components/ids/ScanInsightsPanel";
import IncidentManagement from "../components/ids/IncidentManagement";
import MitreAttackPanel from "../components/ids/MitreAttackPanel";
import ReportsPanel from "../components/ids/ReportsPanel";

import NetworkScanner from "../components/NetworkScanner";

import { SeverityBadge, SourceBadge } from "../components/ids/SeverityBadge";
import {
  fetchSecurityOverview,
  openAlertStream,
} from "../services/securityApi";

function Dashboard({ user, onLogout }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [streamStatus, setStreamStatus] = useState("connecting");
  const [liveAlertCount, setLiveAlertCount] = useState(0);
  const [openAlertsCount, setOpenAlertsCount] = useState(0);
  const [latestLiveAlert, setLatestLiveAlert] = useState(null);
  const [pendingAiAlert, setPendingAiAlert] = useState(null);

  const routeNames = {
    "/dashboard": "Overview",
    "/scanner": "Network Scanner",
    "/scan-insights": "Asset Intelligence",
    "/logs": "Security Logs",
    "/alerts": "Alerts",
    "/incidents": "Incident Management",
    "/intel": "Threat Intel",
    "/mitre": "MITRE ATT&CK",
    "/reports": "Reports",
    "/ai": "AI Copilot",
  };

  const activeSection = routeNames[location.pathname] || "Overview";

  const handleNavigate = (section) => {
    const routes = {
      Overview: "/dashboard",
      "Network Scanner": "/scanner",
      "Asset Intelligence": "/scan-insights",
      "Security Logs": "/logs",
      Alerts: "/alerts",
      "Incident Management": "/incidents",
      "Threat Intel": "/intel",
      "MITRE ATT&CK": "/mitre",
      Reports: "/reports",
      "AI Copilot": "/ai",
    };

    if (routes[section]) navigate(routes[section]);
  };

  useEffect(() => {
    let active = true;

    fetchSecurityOverview()
      .then((data) => {
        if (active) setOpenAlertsCount(data.openAlerts || 0);
      })
      .catch(() => {});

    const closeStream = openAlertStream(
      (alert) => {
        if (!active) return;

        setLatestLiveAlert(alert);
        setLiveAlertCount((count) => count + 1);

        if (!alert.status || alert.status === "Open") {
          setOpenAlertsCount((count) => count + 1);
        }
      },
      (status) => {
        if (active) setStreamStatus(status);
      }
    );

    return () => {
      active = false;
      closeStream();
    };
  }, []);

  if (user?.role === "admin") {
    return <Navigate to="/admin" replace />;
  }

  const handleAnalyzeAlert = (alert) => {
    setPendingAiAlert(alert);
    navigate("/ai");
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <Navbar user={user} onLogout={onLogout} streamStatus={streamStatus} />

      <div className="flex flex-1 flex-col sm:flex-row">
        <Sidebar
          activeSection={activeSection}
          onNavigate={handleNavigate}
          openAlertsCount={openAlertsCount}
        />

        <main className="min-w-0 flex-1 space-y-5 p-5 md:p-6">
          {latestLiveAlert && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-800/70 bg-red-950/40 px-4 py-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <BellRing size={16} className="text-red-400" />
                <span className="font-medium text-red-200">Real-Time Alert:</span>
                <SeverityBadge severity={latestLiveAlert.severity} />
                <SourceBadge
                  source={latestLiveAlert.source}
                  isTest={latestLiveAlert.isTest}
                />
                <span className="font-mono text-xs">
                  {latestLiveAlert.eventType} ({latestLiveAlert.sourceIp})
                </span>
                <span className="text-xs text-slate-300">
                  {latestLiveAlert.summary}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => navigate("/alerts")}
                  className="rounded border border-red-700 bg-red-900/50 px-2.5 py-1 text-xs"
                >
                  Open Alerts
                </button>
                <button
                  onClick={() => setLatestLiveAlert(null)}
                  aria-label="Dismiss notification"
                  className="text-slate-400"
                >
                  <X size={15} />
                </button>
              </div>
            </div>
          )}

          {activeSection === "Overview" && (
            <div className="space-y-6">
              <AuthStatusCard user={user} />
              <SecurityOverview
                onAnalyzeAlert={handleAnalyzeAlert}
                onNavigateLogs={() => navigate("/logs")}
                streamStatus={streamStatus}
                liveAlertCount={liveAlertCount}
              />
            </div>
          )}

          {activeSection === "Network Scanner" && <NetworkScanner />}

          {activeSection === "Asset Intelligence" && <ScanInsightsPanel />}

          {activeSection === "Security Logs" && (
            <SecurityLogs
              onAnalyzeAlert={handleAnalyzeAlert}
              liveAlertCount={liveAlertCount}
            />
          )}

          {activeSection === "Alerts" && (
            <AlertsCenter
              onAnalyzeAlert={handleAnalyzeAlert}
              liveAlertCount={liveAlertCount}
            />
          )}

          {activeSection === "Incident Management" && <IncidentManagement />}

          {activeSection === "Threat Intel" && <StudyResourceFinder />}

          {activeSection === "MITRE ATT&CK" && <MitreAttackPanel />}

          {activeSection === "Reports" && <ReportsPanel />}

          {activeSection === "AI Copilot" && (
            <AIStudyAssistant
              pendingAlert={pendingAiAlert}
              onClearPendingAlert={() => setPendingAiAlert(null)}
            />
          )}

          {location.pathname === "/legacy-incidents" && (
            <AssignmentTracker studentEmail={user?.email} />
          )}
        </main>
      </div>

      <Footer />
    </div>
  );
}

export default Dashboard;
