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
    "/logs": "Security Logs",
    "/alerts": "Alerts",
    "/incidents": "Incident Cases",
    "/intel": "Threat Intel",
    "/ai": "AI Copilot",
  };

  const activeSection = routeNames[location.pathname] || "Overview";

  const handleNavigate = (section) => {
    const routes = {
      Overview: "/dashboard",
      "Security Logs": "/logs",
      Alerts: "/alerts",
      "Incident Cases": "/incidents",
      "Threat Intel": "/intel",
      "AI Copilot": "/ai",
    };

    if (routes[section]) {
      navigate(routes[section]);
    }
  };

  useEffect(() => {
    fetchSecurityOverview()
      .then((data) => setOpenAlertsCount(data.openAlerts || 0))
      .catch(() => {});

    const closeStream = openAlertStream(
      (alert) => {
        setLatestLiveAlert(alert);
        setLiveAlertCount((c) => c + 1);
        setOpenAlertsCount((c) => c + 1);
      },
      (status) => setStreamStatus(status)
    );

    return closeStream;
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
                <span className="font-mono text-xs text-slate-200">
                  {latestLiveAlert.eventType} ({latestLiveAlert.sourceIp})
                </span>
                <span className="text-xs text-slate-300">
                  {latestLiveAlert.summary}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate("/alerts")}
                  className="rounded border border-red-700 bg-red-900/50 px-2.5 py-1 text-xs font-medium text-red-100 hover:bg-red-800/60"
                >
                  Open Alerts
                </button>
                <button
                  type="button"
                  onClick={() => setLatestLiveAlert(null)}
                  className="text-slate-400 hover:text-slate-200"
                  aria-label="Dismiss notification"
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

          {activeSection === "Incident Cases" && (
            <AssignmentTracker studentEmail={user.email} />
          )}

          {activeSection === "Threat Intel" && <StudyResourceFinder />}

          {activeSection === "AI Copilot" && (
            <AIStudyAssistant
              pendingAlert={pendingAiAlert}
              onClearPendingAlert={() => setPendingAiAlert(null)}
            />
          )}
        </main>
      </div>

      <Footer />
    </div>
  );
}

export default Dashboard;
