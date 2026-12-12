
import { useEffect, useState } from "react";

import {
  Sparkles,
  Send,
  Bot,
  User,
  Trash2,
  LoaderCircle,
  ShieldAlert,
  FileText,
  Upload,
  Database,
  X,
} from "lucide-react";

import api from "../services/api";
import { SeverityBadge } from "./ids/SeverityBadge";

function AIStudyAssistant({
  pendingAlert = null,
  onClearPendingAlert,
}) {
  const [messages, setMessages] = useState([
    {
      role: "model",
      text: "Sentinel AI ready. Ask me to explain a detected intrusion alert, evaluate a suspicious IP pattern, or recommend containment steps.",
      sources: [],
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [isAdmin, setIsAdmin] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [documentError, setDocumentError] = useState("");
  const [documentMessage, setDocumentMessage] = useState("");

  // Identify the logged-in user.
  useEffect(() => {
    let active = true;

    const loadUser = async () => {
      try {
        const response = await api.get("/users/me");

        if (active) {
          const admin = response.data.user?.role === "admin";
          setIsAdmin(admin);

          if (admin) {
            const docsResponse = await api.get("/rag/documents");

            if (active) {
              setDocuments(docsResponse.data.documents || []);
            }
          }
        }
      } catch {
        if (active) {
          setIsAdmin(false);
        }
      }
    };

    loadUser();

    return () => {
      active = false;
    };
  }, []);

  const loadDocuments = async () => {
    try {
      const response = await api.get("/rag/documents");
      setDocuments(response.data.documents || []);
    } catch (err) {
      setDocumentError(
        err.response?.data?.message ||
          "Unable to load knowledge documents."
      );
    }
  };

  const uploadKnowledgeDocument = async (event) => {
    event.preventDefault();

    if (!selectedFile || uploading) return;

    const formData = new FormData();
    formData.append("document", selectedFile);

    setUploading(true);
    setDocumentError("");
    setDocumentMessage("");

    try {
      const response = await api.post(
        "/rag/documents",
        formData
      );

      setDocumentMessage(
        response.data.message ||
          "Document indexed successfully."
      );

      setSelectedFile(null);

      const fileInput = document.getElementById(
        "rag-document-input"
      );

      if (fileInput) fileInput.value = "";

      await loadDocuments();
    } catch (err) {
      setDocumentError(
        err.response?.data?.message ||
          "Document processing failed."
      );
    } finally {
      setUploading(false);
    }
  };

  const deleteKnowledgeDocument = async (documentId) => {
    if (uploading) return;

    try {
      await api.delete(`/rag/documents/${documentId}`);
      setDocuments((previous) =>
        previous.filter((doc) => doc.id !== documentId)
      );
      setDocumentMessage("Document deleted successfully.");
      setDocumentError("");
    } catch (err) {
      setDocumentError(
        err.response?.data?.message ||
          "Unable to delete document."
      );
    }
  };

  const sendMessage = async (
    text = input,
    alertContext = null
  ) => {
    const question = text.trim();

    if (!question || loading) return;

    const previousMessages = messages.filter(
      (message) =>
        message.role === "user" ||
        message.role === "model"
    );

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        text: question,
      },
    ]);

    setInput("");
    setError("");
    setLoading(true);

    try {
      const response = await api.post("/ai/chat", {
        message: question,
        history: previousMessages.slice(-10),
        alertContext: alertContext || undefined,
      });

      setMessages((previous) => [
        ...previous,
        {
          role: "model",
          text: response.data.answer,
          sources: response.data.sources || [],
          usedKnowledge: response.data.usedKnowledge || false,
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
        sources: [],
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
    <div className="mx-auto flex max-w-5xl flex-col gap-4">

      {/* RAG DOCUMENT MANAGEMENT */}

      {isAdmin && (
        <section className="rounded-lg border border-slate-800 bg-slate-900">

          <div className="flex items-center gap-3 border-b border-slate-800 px-5 py-4">
            <div className="flex h-9 w-9 items-center justify-center rounded border border-purple-800/70 bg-purple-950/50 text-purple-400">
              <Database size={18} />
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                RAG Knowledge Base
              </h3>

              <p className="text-xs text-slate-400">
                Upload security documents for AI-powered retrieval.
              </p>
            </div>
          </div>

          <form
            onSubmit={uploadKnowledgeDocument}
            className="flex flex-col gap-3 p-5"
          >
            <label
              htmlFor="rag-document-input"
              className="text-xs font-medium text-slate-300"
            >
              Upload a knowledge document
            </label>

            <input
              id="rag-document-input"
              type="file"
              accept=".pdf,.docx,.txt,.md"
              onChange={(event) =>
                setSelectedFile(
                  event.target.files?.[0] || null
                )
              }
              disabled={uploading}
              className="block w-full rounded border border-slate-700 bg-slate-950 p-3 text-xs text-slate-300 file:mr-3 file:rounded file:border-0 file:bg-sky-700 file:px-3 file:py-2 file:text-white"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                PDF, DOCX, TXT or MD. Maximum 10 MB.
              </p>

              <button
                type="submit"
                disabled={!selectedFile || uploading}
                className="inline-flex items-center gap-2 rounded bg-sky-600 px-4 py-2 text-xs font-medium text-white hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {uploading ? (
                  <LoaderCircle
                    size={15}
                    className="animate-spin"
                  />
                ) : (
                  <Upload size={15} />
                )}

                {uploading ? "Processing..." : "Upload & Index"}
              </button>
            </div>
          </form>

          {documentError && (
            <p className="mx-5 mb-3 rounded border border-red-800 bg-red-950/40 p-3 text-xs text-red-300">
              {documentError}
            </p>
          )}

          {documentMessage && (
            <p className="mx-5 mb-3 rounded border border-emerald-800 bg-emerald-950/30 p-3 text-xs text-emerald-300">
              {documentMessage}
            </p>
          )}

          <div className="border-t border-slate-800 p-5">
            <div className="mb-3 flex items-center justify-between">
              <h4 className="text-xs font-semibold text-slate-200">
                Indexed Documents
              </h4>

              <span className="rounded bg-slate-800 px-2 py-1 text-xs text-slate-400">
                {documents.length} documents
              </span>
            </div>

            {documents.length === 0 ? (
              <p className="text-xs text-slate-500">
                No knowledge documents uploaded yet.
              </p>
            ) : (
              <div className="space-y-2">
                {documents.map((document) => (
                  <div
                    key={document.id}
                    className="flex items-center justify-between gap-3 rounded border border-slate-800 bg-slate-950/70 p-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <FileText
                        size={17}
                        className="shrink-0 text-sky-400"
                      />

                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-slate-200">
                          {document.name}
                        </p>

                        <p className="text-xs text-slate-500">
                          {document.chunkCount} chunks · {document.mimeType}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      title="Delete document"
                      disabled={uploading}
                      onClick={() =>
                        deleteKnowledgeDocument(document.id)
                      }
                      className="rounded p-2 text-slate-500 hover:bg-red-950 hover:text-red-400 disabled:opacity-50"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* AI ASSISTANT */}

      <div className="flex flex-col rounded-lg border border-slate-800 bg-slate-900">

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
                Gemini AI · RAG-powered security knowledge retrieval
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

        {/* Pending alert */}

        {pendingAlert && (
          <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/70 px-5 py-2.5 text-xs">
            <div className="flex items-center gap-2 text-slate-300">
              <ShieldAlert
                size={14}
                className="text-amber-400"
              />

              <span>Analyzing alert:</span>

              <SeverityBadge severity={pendingAlert.severity} />

              <span className="font-mono">
                {pendingAlert.eventType}
              </span>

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
                message.role === "user"
                  ? "flex-row-reverse"
                  : ""
              }`}
            >
              <div
                className={`rounded border p-2 ${
                  message.role === "user"
                    ? "border-sky-700 bg-sky-950/70 text-sky-300"
                    : "border-slate-700 bg-slate-800 text-slate-300"
                }`}
              >
                {message.role === "user" ? (
                  <User size={15} />
                ) : (
                  <Bot size={15} />
                )}
              </div>

              <div className="max-w-[85%]">
                <div
                  className={`whitespace-pre-wrap rounded-lg border px-4 py-3 text-sm leading-6 ${
                    message.role === "user"
                      ? "border-sky-800/60 bg-sky-950/40 text-slate-100"
                      : "border-slate-800 bg-slate-950/70 text-slate-200"
                  }`}
                >
                  {message.text}
                </div>

                {/* Retrieved document references */}

                {message.role === "model" &&
                  message.sources?.length > 0 && (
                    <div className="mt-2 rounded border border-purple-900/60 bg-purple-950/20 p-3">
                      <p className="mb-2 flex items-center gap-2 text-xs font-semibold text-purple-300">
                        <Database size={13} />
                        Retrieved Knowledge Sources
                      </p>

                      <div className="space-y-2">
                        {message.sources.map((source) => (
                          <div
                            key={`${source.id}-${source.documentName}-${source.chunkIndex}`}
                            className="text-xs text-slate-400"
                          >
                            <span className="text-slate-200">
                              {source.documentName}
                            </span>

                            <span className="ml-2 text-slate-500">
                              Chunk {source.chunkIndex + 1}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                {message.role === "model" &&
                  message.usedKnowledge === false &&
                  index > 0 && (
                    <p className="mt-1 text-xs text-slate-500">
                      General AI response · No matching knowledge source retrieved
                    </p>
                  )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2.5 text-xs text-slate-400">
              <LoaderCircle
                className="animate-spin text-sky-400"
                size={16}
              />

              Retrieving security knowledge and analyzing with Gemini...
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
    </div>
  );
}

export default AIStudyAssistant;
