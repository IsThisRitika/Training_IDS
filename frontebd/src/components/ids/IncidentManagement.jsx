
import { useEffect, useState } from "react";
import { Plus, RefreshCw, ShieldAlert } from "lucide-react";
import api from "../../services/api";

const severityStyles = {
  Critical: "border-red-800 bg-red-950/40 text-red-300",
  High: "border-orange-800 bg-orange-950/40 text-orange-300",
  Medium: "border-amber-800 bg-amber-950/40 text-amber-300",
  Low: "border-emerald-800 bg-emerald-950/40 text-emerald-300",
};

const initialForm = {
  title: "",
  description: "",
  severity: "Medium",
  affectedAsset: "",
};

function IncidentManagement() {
  const [incidents, setIncidents] = useState([]);
  const [summary, setSummary] = useState({});
  const [form, setForm] = useState(initialForm);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError("");

    try {
      const [incidentResponse, summaryResponse] = await Promise.all([
        api.get("/incidents"),
        api.get("/incidents/summary"),
      ]);

      setIncidents(incidentResponse.data.incidents || []);
      setSummary(summaryResponse.data.summary || {});
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load incidents."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const create = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      await api.post("/incidents", form);
      setForm(initialForm);
      setShowForm(false);
      await load();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to create incident."
      );
    } finally {
      setSaving(false);
    }
  };

  const update = async (id, changes) => {
    setError("");

    try {
      await api.patch(`/incidents/${id}`, changes);
      await load();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to update incident."
      );
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">
            Incident Management
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Track, investigate, assign and resolve security incidents.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={load}
            className="rounded-lg border border-slate-700 p-2"
            aria-label="Refresh incidents"
          >
            <RefreshCw size={16} />
          </button>

          <button
            onClick={() => setShowForm((value) => !value)}
            className="flex items-center gap-2 rounded-lg bg-sky-600 px-3 py-2 text-xs font-medium"
          >
            <Plus size={15} />
            New incident
          </button>
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-red-800 bg-red-950/30 p-3 text-sm text-red-300">
          {error}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Total", summary.total || 0],
          ["Open", summary.open || 0],
          ["Investigating", summary.investigating || 0],
          ["Critical", summary.critical || 0],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-xl border border-slate-800 bg-slate-900 p-4"
          >
            <p className="text-xs text-slate-400">{label}</p>
            <p className="mt-2 text-2xl font-semibold">{value}</p>
          </div>
        ))}
      </div>

      {showForm && (
        <form
          onSubmit={create}
          className="space-y-3 rounded-xl border border-slate-800 bg-slate-900 p-4"
        >
          <h3 className="text-sm font-semibold">
            Create incident
          </h3>

          <input
            required
            maxLength={180}
            value={form.title}
            onChange={(e) =>
              setForm({ ...form, title: e.target.value })
            }
            placeholder="Incident title"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-sm"
          />

          <textarea
            maxLength={5000}
            value={form.description}
            onChange={(e) =>
              setForm({ ...form, description: e.target.value })
            }
            placeholder="Description and investigation notes"
            rows={3}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-sm"
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <select
              value={form.severity}
              onChange={(e) =>
                setForm({ ...form, severity: e.target.value })
              }
              className="rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-sm"
            >
              {["Critical", "High", "Medium", "Low"].map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>

            <input
              maxLength={120}
              value={form.affectedAsset}
              onChange={(e) =>
                setForm({ ...form, affectedAsset: e.target.value })
              }
              placeholder="Affected asset"
              className="rounded-lg border border-slate-700 bg-slate-950 p-2.5 text-sm"
            />
          </div>

          <div className="flex gap-2">
            <button
              disabled={saving}
              className="rounded-lg bg-sky-600 px-4 py-2 text-xs font-medium disabled:opacity-50"
            >
              {saving ? "Creating..." : "Create incident"}
            </button>

            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <section className="space-y-3">
        {loading ? (
          <p className="p-5 text-sm text-slate-400">
            Loading incidents...
          </p>
        ) : incidents.length === 0 ? (
          <p className="rounded-xl border border-slate-800 p-8 text-center text-sm text-slate-500">
            <ShieldAlert className="mx-auto mb-2" />
            No incidents recorded.
          </p>
        ) : (
          incidents.map((incident) => (
            <article
              key={incident._id}
              className="space-y-3 rounded-xl border border-slate-800 bg-slate-900 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold">
                    {incident.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {incident.affectedAsset || "No asset specified"} ·{" "}
                    {new Date(incident.createdAt).toLocaleString()}
                  </p>
                </div>

                <span
                  className={`rounded border px-2 py-1 text-xs ${severityStyles[incident.severity]}`}
                >
                  {incident.severity}
                </span>
              </div>

              <p className="text-sm text-slate-400">
                {incident.description}
              </p>

              {incident.mitreTechniques?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {incident.mitreTechniques.map((item) => (
                    <span
                      key={item.techniqueId}
                      className="rounded bg-slate-800 px-2 py-1 font-mono text-xs text-sky-300"
                    >
                      {item.techniqueId}
                    </span>
                  ))}
                </div>
              )}

              <div className="grid gap-2 sm:grid-cols-2">
                <select
                  value={incident.status}
                  onChange={(e) =>
                    update(incident._id, { status: e.target.value })
                  }
                  className="rounded-lg border border-slate-700 bg-slate-950 p-2 text-xs"
                >
                  {[
                    "Open",
                    "Investigating",
                    "Contained",
                    "Resolved",
                    "Closed",
                  ].map((status) => (
                    <option key={status}>{status}</option>
                  ))}
                </select>

                <input
                  defaultValue={incident.assignedTo || ""}
                  placeholder="Assign to email"
                  className="rounded-lg border border-slate-700 bg-slate-950 p-2 text-xs"
                  onBlur={(e) => {
                    if (e.target.value !== (incident.assignedTo || "")) {
                      update(incident._id, {
                        assignedTo: e.target.value,
                      });
                    }
                  }}
                />
              </div>

              <p className="text-xs text-slate-500">
                Created by {incident.createdBy}
              </p>
            </article>
          ))
        )}
      </section>
    </div>
  );
}

export default IncidentManagement;
