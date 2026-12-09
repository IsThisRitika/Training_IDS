
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Activity,
  Bell,
  MessageCircle,
  Send,
  Wifi,
  WifiOff,
} from "lucide-react";

import api from "../services/api";
import { socket } from "../services/socket";

const formatTime = (value) => {
  if (!value) return "Just now";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Just now"
    : date.toLocaleString();
};

const severityClass = (severity) => {
  if (severity === "critical") {
    return "border-red-800 bg-red-950/50 text-red-300";
  }

  if (severity === "warning") {
    return "border-amber-800 bg-amber-950/40 text-amber-300";
  }

  return "border-slate-700 bg-slate-950 text-slate-300";
};

function WorkspaceActivityPanel({ user }) {
  const [open, setOpen] = useState(false);
  const [connected, setConnected] = useState(socket.connected);
  const [activities, setActivities] = useState([]);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [room, setRoom] = useState("workspace");
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const messageListRef = useRef(null);
  const isAdmin = user?.role === "admin";

  const loadActivity = useCallback(async () => {
    try {
      const response = await api.get(
        "/workspace/activity?limit=40"
      );

      setActivities(response.data.logs || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load workspace activity."
      );
    }
  }, []);

  const loadMessages = useCallback(async (selectedRoom) => {
    try {
      const response = await api.get(
        `/workspace/chat?room=${selectedRoom}`
      );

      setMessages(response.data.messages || []);
      setError("");
    } catch (err) {
      setMessages([]);

      setError(
        err.response?.data?.message ||
          "Unable to load chat history."
      );
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    const handleConnect = () => {
      if (!mounted) return;

      setConnected(true);
      setError("");

      socket.emit("chat:join", { room }, (result) => {
        if (!result?.ok && mounted) {
          setError(
            result?.error || "Unable to join chat room."
          );
        }
      });
    };

    const handleDisconnect = () => {
      if (mounted) setConnected(false);
    };

    const handleConnectError = (err) => {
      if (!mounted) return;

      setConnected(false);
      setError(
        err.message || "Live workspace connection failed."
      );
    };

    const handleActivity = (activity) => {
      if (!mounted) return;

      setActivities((current) =>
        [
          activity,
          ...current.filter(
            (item) => item.id !== activity.id
          ),
        ].slice(0, 40)
      );
    };

    const handleChatMessage = (incoming) => {
      if (!mounted || incoming.room !== room) return;

      setMessages((current) =>
        current.some((item) => item.id === incoming.id)
          ? current
          : [...current, incoming].slice(-100)
      );

      if (incoming.senderId !== user?.id) {
        setUnread((count) => count + 1);
      }
    };

    const handleNotification = (notification) => {
      if (!mounted || notification.room !== room) return;

      setNotice(
        notification.title || "New workspace notification"
      );

      setUnread((count) => count + 1);
    };

    const handleWorkspaceError = (payload) => {
      if (mounted) {
        setError(payload?.message || "Workspace error.");
      }
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);
    socket.on("activity:new", handleActivity);
    socket.on("chat:message", handleChatMessage);
    socket.on("notification:new", handleNotification);
    socket.on("workspace:error", handleWorkspaceError);

    if (!socket.connected) {
      socket.connect();
    } else {
      handleConnect();
    }

    loadActivity().finally(() => {
      if (mounted) setLoading(false);
    });

    loadMessages(room);

    return () => {
      mounted = false;

      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);
      socket.off("activity:new", handleActivity);
      socket.off("chat:message", handleChatMessage);
      socket.off("notification:new", handleNotification);
      socket.off("workspace:error", handleWorkspaceError);
    };
  }, [loadActivity, loadMessages, room, user?.id]);

  useEffect(() => {
    loadMessages(room);

    if (socket.connected) {
      socket.emit("chat:join", { room }, (result) => {
        if (!result?.ok) {
          setError(
            result?.error || "Unable to join chat room."
          );
        }
      });
    }
  }, [room, loadMessages]);

  useEffect(() => {
    if (messageListRef.current) {
      messageListRef.current.scrollTop =
        messageListRef.current.scrollHeight;
    }
  }, [messages]);

  const sortedActivities = useMemo(
    () => activities.slice(0, 40),
    [activities]
  );

  const sendMessage = (event) => {
    event.preventDefault();

    const cleanMessage = message.trim();

    if (!cleanMessage || sending) return;

    if (!socket.connected) {
      setError(
        "Not connected. Wait for the live connection and try again."
      );
      return;
    }

    setSending(true);
    setError("");

    socket.emit(
      "chat:send",
      { room, message: cleanMessage },
      (result) => {
        setSending(false);

        if (!result?.ok) {
          setError(
            result?.error || "Message could not be sent."
          );
          return;
        }

        setMessage("");
      }
    );
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen((value) => !value);
          setUnread(0);
        }}
        className="fixed bottom-4 right-4 z-[80] inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900 px-4 py-3 text-sm font-semibold text-slate-100 shadow-xl shadow-black/30 hover:border-sky-700 hover:bg-slate-800"
      >
        <span
          className={`h-2 w-2 rounded-full ${
            connected ? "bg-emerald-400" : "bg-amber-400"
          }`}
        />

        <Activity size={16} className="text-sky-400" />

        Live Workspace

        {unread > 0 && (
          <span className="rounded-full bg-sky-600 px-2 py-0.5 text-[10px] text-white">
            {unread}
          </span>
        )}
      </button>

      {open && (
        <section className="fixed bottom-20 right-4 z-[79] max-h-[78vh] w-[min(940px,calc(100vw-2rem))] space-y-4 overflow-y-auto rounded-xl border border-slate-700 bg-slate-900 p-4 shadow-2xl shadow-black/50 md:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Activity size={18} className="text-sky-400" />

                <h2 className="text-base font-semibold text-slate-100">
                  Live Workspace
                </h2>

                {unread > 0 && (
                  <span className="rounded-full border border-sky-800 bg-sky-950 px-2 py-0.5 text-[10px] text-sky-300">
                    {unread} new
                  </span>
                )}
              </div>

              <p className="mt-1 text-xs text-slate-400">
                Authenticated activity stream and real-time team chat
              </p>
            </div>

            <div
              className={`flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs ${
                connected
                  ? "border-emerald-800 bg-emerald-950/40 text-emerald-300"
                  : "border-amber-800 bg-amber-950/40 text-amber-300"
              }`}
            >
              {connected ? (
                <Wifi size={13} />
              ) : (
                <WifiOff size={13} />
              )}

              {connected ? "Connected" : "Reconnecting"}
            </div>
          </div>

          {notice && (
            <div className="flex items-center justify-between rounded border border-sky-900 bg-sky-950/40 px-3 py-2 text-xs text-sky-200">
              <span className="flex items-center gap-2">
                <Bell size={13} />
                {notice}
              </span>

              <button
                type="button"
                onClick={() => {
                  setNotice("");
                  setUnread(0);
                }}
                className="text-sky-300 hover:text-white"
              >
                Dismiss
              </button>
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="rounded border border-red-900 bg-red-950/40 px-3 py-2 text-xs text-red-300"
            >
              {error}
            </p>
          )}

          <div className="grid gap-4 xl:grid-cols-2">
            <div className="min-w-0 rounded-lg border border-slate-800 bg-slate-950/70">
              <div className="flex items-center justify-between border-b border-slate-800 px-3 py-3">
                <h3 className="flex items-center gap-2 text-sm font-medium text-slate-200">
                  <Activity size={15} className="text-sky-400" />
                  Activity Feed
                </h3>

                <button
                  type="button"
                  onClick={loadActivity}
                  className="text-xs text-slate-400 hover:text-slate-200"
                >
                  Refresh
                </button>
              </div>

              <div className="max-h-[390px] space-y-2 overflow-y-auto p-3">
                {loading ? (
                  <p className="py-6 text-center text-xs text-slate-500">
                    Loading activity...
                  </p>
                ) : sortedActivities.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">
                    No activity recorded yet.
                  </p>
                ) : (
                  sortedActivities.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-md border border-slate-800 bg-slate-900/70 p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-200">
                          {(item.action || "WORKSPACE_EVENT").replaceAll(
                            "_",
                            " "
                          )}
                        </span>

                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] uppercase ${severityClass(
                            item.severity
                          )}`}
                        >
                          {item.severity || "info"}
                        </span>
                      </div>

                      <p className="mt-1 text-xs leading-5 text-slate-400">
                        {item.details ||
                          item.target ||
                          "Workspace activity recorded."}
                      </p>

                      <div className="mt-2 flex flex-wrap justify-between gap-2 text-[10px] text-slate-500">
                        <span>
                          {item.actorName || "System"} ·{" "}
                          {item.actorRole || "system"}
                        </span>

                        <time>{formatTime(item.createdAt)}</time>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </div>

            <div className="min-w-0 rounded-lg border border-slate-800 bg-slate-950/70">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-3 py-3">
                <h3 className="flex items-center gap-2 text-sm font-medium text-slate-200">
                  <MessageCircle size={15} className="text-sky-400" />
                  Notification Chat
                </h3>

                {isAdmin && (
                  <select
                    value={room}
                    onChange={(event) => {
                      setRoom(event.target.value);
                      setUnread(0);
                      setMessages([]);
                    }}
                    className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-200"
                  >
                    <option value="workspace">Workspace</option>
                    <option value="admin">Admin only</option>
                  </select>
                )}

                {!isAdmin && (
                  <span className="text-[10px] text-slate-500">
                    Workspace channel
                  </span>
                )}
              </div>

              <div
                ref={messageListRef}
                className="h-[310px] space-y-2 overflow-y-auto p-3"
              >
                {messages.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-500">
                    No messages yet. Start the conversation.
                  </p>
                ) : (
                  messages.map((item) => {
                    const ownMessage = item.senderId === user?.id;

                    return (
                      <div
                        key={item.id}
                        className={`flex ${
                          ownMessage ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`max-w-[88%] rounded-lg border px-3 py-2 ${
                            ownMessage
                              ? "border-sky-900 bg-sky-950/40"
                              : "border-slate-800 bg-slate-900"
                          }`}
                        >
                          <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
                            <span className="font-semibold text-slate-200">
                              {ownMessage ? "You" : item.senderName}
                            </span>

                            <span>{item.senderRole}</span>

                            <time>{formatTime(item.createdAt)}</time>
                          </div>

                          <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-slate-200">
                            {item.message}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form
                onSubmit={sendMessage}
                className="flex gap-2 border-t border-slate-800 p-3"
              >
                <input
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  maxLength={1000}
                  placeholder="Write a workspace message..."
                  className="min-w-0 flex-1 rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 outline-none placeholder:text-slate-500 focus:border-sky-700"
                />

                <button
                  type="submit"
                  disabled={
                    !message.trim() || sending || !connected
                  }
                  className="inline-flex items-center gap-1.5 rounded-md bg-sky-700 px-3 py-2 text-xs font-medium text-white hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send size={13} />
                  Send
                </button>
              </form>
            </div>
          </div>
        </section>
      )}
    </>
  );
}

export default WorkspaceActivityPanel;
