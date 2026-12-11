import { useState } from "react";
import { Search, ExternalLink } from "lucide-react";
import api from "../lib/api";

const QUICK_TOPICS = [
  "Brute-force attack",
  "SQL injection",
  "Cross-site scripting",
  "Intrusion detection system",
  "MITRE ATT&CK",
];

function StudyResourceFinder() {
  const [topic, setTopic] = useState("");
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const searchResources = async (query = topic) => {
    const trimmed = query.trim();
    if (!trimmed) return;

    setTopic(trimmed);
    setLoading(true);
    setError("");
    setResources([]);

    try {
      const response = await api.get("/w/rest.php/v1/search/page", {
        params: {
          q: trimmed,
          limit: 8,
        },
      });

      setResources(response.data.pages || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to query threat reference."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="border-b border-slate-800 pb-4">
        <h2 className="text-xl font-semibold tracking-tight text-slate-100">
          Threat Intelligence Reference
        </h2>
        <p className="mt-0.5 text-sm text-slate-400">
          Look up attack techniques, protocols, and security concepts via reference knowledge base.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          searchResources();
        }}
        className="flex flex-col gap-2.5 sm:flex-row"
      >
        <div className="relative flex-1">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Search CVE, attack pattern, protocol (e.g. Brute-force attack)"
            className="w-full rounded border border-slate-700 bg-slate-900 py-2 pl-9 pr-3 text-sm text-slate-100 outline-none focus:border-sky-500"
          />
        </div>

        <button
          type="submit"
          disabled={loading || !topic.trim()}
          className="rounded bg-sky-600 px-5 py-2 text-sm font-medium text-white hover:bg-sky-500 disabled:opacity-50"
        >
          {loading ? "Searching..." : "Lookup"}
        </button>
      </form>

      <div className="flex flex-wrap gap-2">
        {QUICK_TOPICS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => searchResources(item)}
            className="rounded border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-300 hover:border-slate-600 hover:text-slate-100"
          >
            {item}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded border border-red-800/70 bg-red-950/50 p-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        {resources.map((resource) => (
          <article
            key={resource.key}
            className="rounded-lg border border-slate-800 bg-slate-900 p-4"
          >
            <h3 className="text-sm font-semibold text-slate-100">
              {resource.title}
            </h3>

            <p className="mt-1 text-xs text-slate-400">
              {resource.description || "Reference entry"}
            </p>

            <p className="mt-2.5 text-sm text-slate-300">
              {resource.excerpt?.replace(/<[^>]*>/g, "")}
            </p>

            <a
              href={`https://en.wikipedia.org/wiki/${encodeURIComponent(
                resource.title.replace(/ /g, "_")
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:underline"
            >
              Open reference
              <ExternalLink size={12} />
            </a>
          </article>
        ))}
      </div>
    </div>
  );
}

export default StudyResourceFinder;
