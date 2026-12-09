import { Shield, LogOut } from "lucide-react";

function Navbar({ user, onLogout, streamStatus }) {
  return (
    <header className="border-b border-slate-800 bg-slate-900 px-5 py-3">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded border border-slate-700 bg-slate-950 text-sky-400">
            <Shield size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-semibold tracking-tight text-slate-100">
                SentinelIDS
              </h1>
              <span className="rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                SOC CONSOLE
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Intrusion Detection & Threat Response
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {streamStatus && (
            <div className="hidden items-center gap-1.5 rounded border border-slate-800 bg-slate-950 px-2.5 py-1 text-xs text-slate-300 sm:flex">
              <span
                className={`h-2 w-2 rounded-full ${
                  streamStatus === "connected"
                    ? "bg-emerald-400"
                    : streamStatus === "reconnecting"
                    ? "bg-amber-400"
                    : "bg-slate-500"
                }`}
              />
              <span className="font-mono text-[11px]">
                {streamStatus === "connected" ? "LIVE STREAM" : streamStatus.toUpperCase()}
              </span>
            </div>
          )}

          {user && (
            <div className="text-right">
              <p className="text-xs font-medium text-slate-200">{user.name}</p>
              <p className="font-mono text-[11px] text-slate-400">
                {user.role?.toUpperCase()} {user.house ? `· ${user.house}` : ""}
              </p>
            </div>
          )}

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              <LogOut size={13} />
              Sign out
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
