import {
  LayoutDashboard,
  ScrollText,
  ShieldAlert,
  ClipboardList,
  BookSearch,
  Sparkles,
} from "lucide-react";

const menuItems = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Security Logs", icon: ScrollText },
  { name: "Alerts", icon: ShieldAlert },
  { name: "Incident Cases", icon: ClipboardList },
  { name: "Threat Intel", icon: BookSearch },
  { name: "AI Copilot", icon: Sparkles },
];

function Sidebar({ activeSection, onNavigate, openAlertsCount = 0 }) {
  return (
    <aside className="w-full shrink-0 border-b border-slate-800 bg-slate-900 p-3 sm:w-56 sm:border-b-0 sm:border-r sm:p-4">
      <p className="mb-3 px-2 text-[11px] font-medium uppercase tracking-wider text-slate-500">
        Operations
      </p>

      <nav className="flex flex-wrap gap-1 sm:flex-col sm:space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.name;

          return (
            <button
              key={item.name}
              type="button"
              onClick={() => onNavigate(item.name)}
              className={`flex items-center justify-between gap-2.5 rounded-md px-3 py-2 text-left text-sm transition sm:w-full ${
                isActive
                  ? "bg-slate-800 font-medium text-slate-100"
                  : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon size={16} className={isActive ? "text-sky-400" : ""} />
                <span>{item.name}</span>
              </span>
              {item.name === "Alerts" && openAlertsCount > 0 && (
                <span className="rounded bg-red-950/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-red-300 border border-red-800/60">
                  {openAlertsCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

export default Sidebar;
