import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  ScrollText,
  ShieldAlert,
  Users,
  ClipboardList,
  Megaphone,
  Sparkles,
  BellRing,
  X,
  RefreshCw,
} from "lucide-react";

import api from "../services/api";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import AIStudyAssistant from "../components/AIStudyAssistant";
import SecurityOverview from "../components/ids/SecurityOverview";
import SecurityLogs from "../components/ids/SecurityLogs";
import AlertsCenter from "../components/ids/AlertsCenter";
import { SeverityBadge, SourceBadge } from "../components/ids/SeverityBadge";
import {
  fetchSecurityOverview,
  openAlertStream,
} from "../services/securityApi";

const menu = [
  { name: "SOC Overview", icon: LayoutDashboard },
  { name: "Security Logs", icon: ScrollText },
  { name: "Threat Alerts", icon: ShieldAlert },
  { name: "Operators", icon: Users },
  { name: "All Incident Cases", icon: ClipboardList },
  { name: "Advisories", icon: Megaphone },
  { name: "AI Copilot", icon: Sparkles },
];

function AdminDashboard({ user, onLogout }) {
  const [active, setActive] = useState("SOC Overview");
  const [stats, setStats] = useState(null);
  const [students, setStudents] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [announcements, setAnnouncements] = useState([]);

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const [streamStatus, setStreamStatus] = useState("connecting");
  const [liveAlertCount, setLiveAlertCount] = useState(0);
  const [openAlertsCount, setOpenAlertsCount] = useState(0);
  const [latestLiveAlert, setLatestLiveAlert] = useState(null);
  const [pendingAiAlert, setPendingAiAlert] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const [overview, studentList, taskList, announcementList, secOverview] =
        await Promise.all([
          api.get("/admin/overview"),
          api.get("/admin/students"),
          api.get("/admin/assignments"),
          api.get("/admin/announcements"),
          fetchSecurityOverview(),
        ]);

      setStats(overview.data);
      setStudents(studentList.data);
      setAssignments(taskList.data);
      setAnnouncements(announcementList.data);
      setOpenAlertsCount(secOverview.openAlerts || 0);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load administrative SOC telemetry."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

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

  const publishAnnouncement = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      await api.post("/admin/announcements", { title, message });
      setTitle("");
      setMessage("");
      setSuccess("Security advisory published.");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to publish security advisory."
      );
    }
  };

  const removeAnnouncement = async (id) => {
    try {
      await api.delete(`/admin/announcements/${id}`);
      setSuccess("Security advisory deleted.");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to delete security advisory."
      );
    }
  };

  const handleAnalyzeAlert = (alert) => {
    setPendingAiAlert(alert);
    setActive("AI Copilot");
  };

  const renderOperators = () => (
    <section className="space-y-5">
      <div className="border-b border-slate-800 pb-4">
        <h2 className="text-xl font-semibold tracking-tight text-slate-100">
          SOC Operators & Analysts
        </h2>
        <p className="mt-0.5 text-sm text-slate-400">
          Registered analyst accounts and team assignments ({students.length} total).
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Object.entries(stats?.houses || {}).map(([team, count]) => (
          <div
            key={team}
            className="rounded-lg border border-slate-800 bg-slate-900 p-4"
          >
            <p className="text-xs text-slate-400">{team}</p>
            <p className="mt-1 font-mono text-xl font-semibold text-slate-100">
              {count}
            </p>
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-800 bg-slate-900">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-800 bg-slate-950/60 text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">SOC Team</th>
              <th className="px-4 py-3 font-medium">Role</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {students.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                  No analyst accounts registered yet.
                </td>
              </tr>
            ) : (
              students.map((operator) => (
                <tr key={operator.id}>
                  <td className="px-4 py-3 font-medium text-slate-100">
                    {operator.name}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-300">
                    {operator.email}
                  </td>
                  <td className="px-4 py-3 text-slate-300">
                    {operator.house || "Unassigned"}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-400">
                    {operator.role?.toUpperCase()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );

  const renderAllCases = () => (
    <section className="space-y-5">
      <div className="border-b border-slate-800 pb-4">
        <h2 className="text-xl font-semibold tracking-tight text-slate-100">
          All Incident Cases
        </h2>
        <p className="mt-0.5 text-sm text-slate-400">
          Organization-wide incident response tasks ({assignments.length} total,{" "}
          {stats?.pendingAssignments ?? 0} open).
        </p>
      </div>

      {assignments.length === 0 ? (
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-6 text-sm text-slate-400">
          No incident cases logged yet.
        </div>
      ) : (
        <div className="space-y-3">
          {assignments.map((task) => (
            <div
              key={task._id}
              className="rounded-lg border border-slate-800 bg-slate-900 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-slate-100">
                  {task.title}
                </h3>
                <span
                  className={`rounded border px-2 py-0.5 text-xs font-medium ${
                    task.status === "Completed"
                      ? "border-emerald-800/70 bg-emerald-950/50 text-emerald-300"
                      : "border-amber-800/70 bg-amber-950/50 text-amber-300"
                  }`}
                >
                  {task.status === "Completed" ? "Resolved" : "Open"}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-4 font-mono text-xs text-slate-400">
                <span>Owner: {task.studentEmail}</span>
                <span>Priority: {task.priority}</span>
                <span>
                  SLA:{" "}
                  {task.dueDate
                    ? new Date(task.dueDate).toLocaleDateString()
                    : "Unset"}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );

  const renderAdvisories = () => (
    <section className="space-y-6">
      <div className="border-b border-slate-800 pb-4">
        <h2 className="text-xl font-semibold tracking-tight text-slate-100">
          Security Advisories
        </h2>
        <p className="mt-0.5 text-sm text-slate-400">
          Publish internal threat bulletins and operational notices for SOC analysts.
        </p>
      </div>

      <form
        onSubmit={publishAnnouncement}
        className="space-y-3 rounded-lg border border-slate-800 bg-slate-900 p-5"
      >
        <h3 className="text-sm font-semibold text-slate-100">
          Publish Advisory
        </h3>

        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Advisory title (e.g. Elevated SSH brute-force activity)"
          required
          className="w-full rounded border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-sky-500"
        />

        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Recommended defensive actions and scope..."
          required
          rows={3}
          className="w-full rounded border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-sky-500"
        />

        <button
          type="submit"
          disabled={loading}
          className="rounded bg-sky-600 px-4 py-2 text-xs font-medium text-white hover:bg-sky-500 disabled:opacity-50"
        >
          Publish Advisory
        </button>
      </form>

      <div className="space-y-3">
        {announcements.length === 0 ? (
          <p className="text-sm text-slate-500">
            No security advisories published yet.
          </p>
        ) : (
          announcements.map((item) => (
            <div
              key={item.id}
              className="rounded-lg border border-slate-800 bg-slate-900 p-4"
            >
              <div className="flex flex-wrap justify-between gap-3">
                <h4 className="text-sm font-semibold text-slate-100">
                  {item.title}
                </h4>
                <button
                  type="button"
                  onClick={() => removeAnnouncement(item.id)}
                  className="text-xs font-medium text-red-400 hover:text-red-300"
                >
                  Delete
                </button>
              </div>
              <p className="mt-2 text-sm text-slate-300">{item.message}</p>
              <p className="mt-2 font-mono text-[11px] text-slate-500">
                Issued by {item.createdBy} ·{" "}
                {new Date(item.createdAt).toLocaleString()}
              </p>
            </div>
          ))
        )}
      </div>
    </section>
  );

  const renderContent = () => {
    switch (active) {
      case "Security Logs":
        return (
          <SecurityLogs
            onAnalyzeAlert={handleAnalyzeAlert}
            liveAlertCount={liveAlertCount}
          />
        );
      case "Threat Alerts":
        return (
          <AlertsCenter
            onAnalyzeAlert={handleAnalyzeAlert}
            liveAlertCount={liveAlertCount}
          />
        );
      case "Operators":
        return renderOperators();
      case "All Incident Cases":
        return renderAllCases();
      case "Advisories":
        return renderAdvisories();
      case "AI Copilot":
        return (
          <AIStudyAssistant
            pendingAlert={pendingAiAlert}
            onClearPendingAlert={() => setPendingAiAlert(null)}
          />
        );
      default:
        return (
          <SecurityOverview
            onAnalyzeAlert={handleAnalyzeAlert}
            onNavigateLogs={() => setActive("Security Logs")}
            streamStatus={streamStatus}
            liveAlertCount={liveAlertCount}
          />
        );
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <Navbar user={user} onLogout={onLogout} streamStatus={streamStatus} />

      <div className="flex flex-1 flex-col md:flex-row">
        <aside className="w-full shrink-0 border-b border-slate-800 bg-slate-900 p-3 md:w-56 md:border-b-0 md:border-r md:p-4">
          <p className="mb-3 px-2 text-[11px] font-medium uppercase tracking-wider text-slate-500">
            Admin Console
          </p>

          <nav className="flex flex-wrap gap-1 md:flex-col md:space-y-1">
            {menu.map((item) => {
              const Icon = item.icon;
              const isActive = active === item.name;
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => {
                    setActive(item.name);
                    setError("");
                    setSuccess("");
                  }}
                  className={`flex items-center justify-between gap-2.5 rounded-md px-3 py-2 text-left text-sm transition md:w-full ${
                    isActive
                      ? "bg-slate-800 font-medium text-slate-100"
                      : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon size={16} className={isActive ? "text-sky-400" : ""} />
                    <span>{item.name}</span>
                  </span>
                  {item.name === "Threat Alerts" && openAlertsCount > 0 && (
                    <span className="rounded border border-red-800/60 bg-red-950/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-red-300">
                      {openAlertsCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={loadData}
            className="mt-6 hidden w-full items-center justify-center gap-1.5 rounded border border-slate-800 bg-slate-950 py-1.5 text-xs text-slate-300 hover:bg-slate-800 md:inline-flex"
          >
            <RefreshCw size={12} />
            Sync Console
          </button>
        </aside>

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
                  onClick={() => setActive("Threat Alerts")}
                  className="rounded border border-red-700 bg-red-900/50 px-2.5 py-1 text-xs font-medium text-red-100 hover:bg-red-800/60"
                >
                  Triage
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

          {error && (
            <div className="rounded border border-red-800/70 bg-red-950/50 px-4 py-3 text-sm text-red-300">
              {error}
            </div>
          )}

          {success && (
            <div className="rounded border border-emerald-800/70 bg-emerald-950/50 px-4 py-3 text-sm text-emerald-300">
              {success}
            </div>
          )}

          {loading ? (
            <p className="text-sm text-slate-400">Loading SOC telemetry...</p>
          ) : (
            renderContent()
          )}
        </main>
      </div>

      <Footer />
    </div>
  );
}

export default AdminDashboard;
