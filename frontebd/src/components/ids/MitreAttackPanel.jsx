
import { useEffect, useMemo, useState } from "react";
import { Search, Shield, RefreshCw } from "lucide-react";
import api from "../../services/api";

function MitreAttackPanel() {
  const [techniques, setTechniques] = useState([]);
  const [search, setSearch] = useState("");
  const [tactic, setTactic] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/mitre/techniques");
      setTechniques(response.data.techniques || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load ATT&CK techniques."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const tactics = useMemo(
    () => ["All", ...new Set(techniques.map((item) => item.tactic))],
    [techniques]
  );

  const filtered = techniques.filter((item) => {
    const term = search.toLowerCase();

    const matchesSearch =
      item.name.toLowerCase().includes(term) ||
      item.id.toLowerCase().includes(term) ||
      item.description.toLowerCase().includes(term);

    return matchesSearch &&
      (tactic === "All" || item.tactic === tactic);
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">
            MITRE ATT&CK Explorer
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Browse adversary tactics and techniques used by the detection engine.
          </p>
        </div>

        <button
          onClick={load}
          className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800"
          aria-label="Refresh techniques"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3 top-3 text-slate-500"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search technique, ID or description..."
            className="w-full rounded-lg border border-slate-700 bg-slate-900 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-sky-500"
          />
        </div>

        <select
          value={tactic}
          onChange={(e) => setTactic(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm"
        >
          {tactics.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </div>

      {error && (
        <p className="rounded-lg border border-red-800 bg-red-950/30 p-3 text-sm text-red-300">
          {error}
        </p>
      )}

      {loading ? (
        <p className="p-5 text-sm text-slate-400">
          Loading technique catalogue...
        </p>
      ) : (
        <>
          <p className="text-xs text-slate-500">
            {filtered.length} techniques found
          </p>

          <div className="grid gap-3 md:grid-cols-2">
            {filtered.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-slate-800 bg-slate-900 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Shield size={17} className="text-sky-400" />
                    <h3 className="text-sm font-semibold">
                      {item.name}
                    </h3>
                  </div>

                  <span className="shrink-0 rounded bg-slate-800 px-2 py-1 font-mono text-xs text-sky-300">
                    {item.id}
                  </span>
                </div>

                <p className="mt-3 text-xs leading-5 text-slate-400">
                  {item.description}
                </p>

                <div className="mt-4 border-t border-slate-800 pt-3">
                  <span className="text-xs text-slate-500">
                    Tactic
                  </span>
                  <p className="mt-1 text-xs font-medium text-slate-200">
                    {item.tactic}
                  </p>
                </div>

                <a
                  href={`https://attack.mitre.org/techniques/${item.id.replace(".", "/")}/`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-block text-xs text-sky-400 hover:text-sky-300"
                >
                  Official ATT&CK reference ↗
                </a>
              </article>
            ))}
          </div>

          {filtered.length === 0 && (
            <p className="rounded-lg border border-slate-800 p-6 text-center text-sm text-slate-500">
              No matching techniques found.
            </p>
          )}
        </>
      )}
    </div>
  );
}

export default MitreAttackPanel;
