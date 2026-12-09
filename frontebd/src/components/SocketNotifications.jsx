
import { useEffect, useState } from "react";
import { socket } from "../services/socket";

function SocketNotifications() {
  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    const handleConnect = () => {
      setConnected(true);
      console.log("Hogwarts real-time connection established");
    };

    const handleDisconnect = () => {
      setConnected(false);
    };

    const handleConnectError = (error) => {
      console.error("Socket connection error:", error.message);
      setConnected(false);
    };

    const handleNotification = (notification) => {
      setNotifications((previous) => [
        notification,
        ...previous,
      ]);

      console.log("New notification:", notification);
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);
    socket.on("notification", handleNotification);

    socket.connect();

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);
      socket.off("notification", handleNotification);

      socket.disconnect();
    };
  }, []);

  return (
    <div>
      <div
        style={{
          position: "fixed",
          bottom: "15px",
          right: "15px",
          zIndex: 9999,
          padding: "10px 15px",
          borderRadius: "10px",
          background: connected ? "#166534" : "#991b1b",
          color: "white",
          fontSize: "13px",
        }}
      >
        {connected
          ? "Real-time connected"
          : "Real-time disconnected"}
      </div>

      {notifications.map((notification) => (
        <div key={notification.id}>
          <strong>{notification.title}</strong>
          <p>{notification.message}</p>
        </div>
      ))}
    </div>
  );
}

export default SocketNotifications;
