import { useEffect, useState } from "react";
import {
  Sparkles,
  Send,
  Bot,
  User,
  Trash2,
  LoaderCircle,
  ShieldAlert,
} from "lucide-react";

import api from "../services/api";
import { SeverityBadge } from "./ids/SeverityBadge";

function AIStudyAssistant({ pendingAlert = null, onClearPendingAlert }) {
  const [messages, setMessages] = useState([
    {
      role: "model",
      text: "Sentinel AI ready. Ask me to explain a detected intrusion alert, evaluate a suspicious IP pattern, or recommend containment steps.",
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const sendMessage = async (text = input, alertContext = null) => {
    const question = text.trim();
    if (!question || loading) return;

    const previousMessages = messages.filter(
      (message) => message.role === "user" || message.role === "model"
    );

    setMessages((prev) => [...prev, { role: "user", text: question }]);
    setInput("");
    setError("");
    setLoading(true);

    try {
      const response = await api.post("/ai/chat", {
        message: question,
        history: previousMessages.slice(-10),
        alertContext: alertContext || undefined,
      });

      setMessages((prev) => [
        ...prev,
        {
          role: "model",
          text: response.data.answer,
        },
      ]);
    } catch (err) {
      const status = err.response?.status;

      if (status === 429) {
        setError(
          err.response?.data?.message ||
            "AI request limit reached. Please try again later."
        );
      } else if (status === 401) {
        setError("Your session has expired. Please sign in again.");
      } else if (status === 403) {
        setError("You do not have permission to use Sentinel AI.");
      } else if (status) {
        setError(
          err.response?.data?.message ||
            "Sentinel AI could not generate a response."
        );
      } else if (err.code === "ECONNABORTED") {
        setError("The AI request timed out. Please try again.");
      } else {
        setError("Unable to reach Sentinel AI. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (pendingAlert && !loading) {
      const prompt = `Analyze this ${pendingAlert.severity} ${pendingAlert.eventType} alert from IP ${pendingAlert.sourceIp} targeting ${pendingAlert.targetResource}. Explain what the threat indicates and list prioritized defensive and containment actions.`;
      sendMessage(prompt, pendingAlert);
      onClearPendingAlert?.();
    }
  }, [pendingAlert]);

  const clearConversation = () => {
    setMessages([
      {
        role: "model",
        text: "Conversation cleared. Share an alert or security question to begin triage.",
      },
    ]);
    setError("");
    setInput("");
  };

  const suggestions = [
    "How should we respond to a brute-force login burst?",
    "What defensive rules mitigate credential stuffing?",
    "Explain how to triage a suspected port scan IP",
    "Recommended containment steps for SQL injection probes",
  ];

  return (
    <div className="mx-auto flex max-w-5xl flex-col rounded-lg border border-slate-800 bg-slate-900">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded border border-sky-800/70 bg-sky-950/60 text-sky-400">
            <Sparkles size={18} />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Sentinel AI Security Copilot
            </h2>
            <p className="text-xs text-slate-400">
              Powered by Google Gemini · Threat explanation & defensive playbooks
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={clearConversation}
          title="Clear conversation"
          disabled={loading}
          className="rounded border border-slate-800 p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-200 disabled:opacity-50"
        >
          <Trash2 size={16} />
        </button>
      </div>

      {pendingAlert && (
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/70 px-5 py-2.5 text-xs">
          <div className="flex items-center gap-2 text-slate-300">
            <ShieldAlert size={14} className="text-amber-400" />
            <span>Analyzing alert:</span>
            <SeverityBadge severity={pendingAlert.severity} />
            <span className="font-mono">{pendingAlert.eventType}</span>
            <span className="font-mono text-slate-400">
              ({pendingAlert.sourceIp})
            </span>
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex min-h-[340px] max-h-[480px] flex-col gap-4 overflow-y-auto p-5">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex items-start gap-3 ${
              message.role === "user" ? "flex-row-reverse" : ""
            }`}
          >
            <div
              className={`rounded border p-2 ${
                message.role === "user"
                  ? "border-sky-700 bg-sky-950/70 text-sky-300"
                  : "border-slate-700 bg-slate-800 text-slate-300"
              }`}
            >
              {message.role === "user" ? <User size={15} /> : <Bot size={15} />}
            </div>

            <div
              className={`max-w-[85%] whitespace-pre-wrap rounded-lg border px-4 py-3 text-sm leading-6 ${
                message.role === "user"
                  ? "border-sky-800/60 bg-sky-950/40 text-slate-100"
                  : "border-slate-800 bg-slate-950/70 text-slate-200"
              }`}
            >
              {message.text}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2.5 text-xs text-slate-400">
            <LoaderCircle className="animate-spin text-sky-400" size={16} />
            Analyzing telemetry with Gemini...
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded border border-red-800/70 bg-red-950/50 p-3 text-xs text-red-300"
          >
            {error}
          </div>
        )}
      </div>

      {/* Suggestions */}
      {messages.length === 1 && (
        <div className="flex flex-wrap gap-2 border-t border-slate-800/70 px-5 py-3">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              disabled={loading}
              onClick={() => sendMessage(suggestion)}
              className="rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-300 transition hover:border-slate-500 hover:text-slate-100 disabled:opacity-50"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          sendMessage();
        }}
        className="flex gap-2.5 border-t border-slate-800 p-4"
      >
        <input
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask Sentinel AI about an alert, IP, attack vector, or mitigation..."
          maxLength={4000}
          disabled={loading}
          className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-sky-500"
        />

        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center justify-center rounded bg-sky-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}

export default AIStudyAssistant;
