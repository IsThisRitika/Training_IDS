import { ShieldCheck } from "lucide-react";

function AuthStatusCard({ user }) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <ShieldCheck size={18} className="text-emerald-400" />
          <div>
            <p className="text-sm font-medium text-slate-100">
              HttpOnly JWT Session Verified
            </p>
            <p className="text-xs text-slate-400">
              Operator: {user?.name} ({user?.email}) · Team: {user?.house || "SOC"}
            </p>
          </div>
        </div>
        <span className="rounded border border-emerald-800/60 bg-emerald-950/50 px-2 py-0.5 font-mono text-xs text-emerald-300">
          ACTIVE
        </span>
      </div>
    </div>
  );
}

export default AuthStatusCard;
