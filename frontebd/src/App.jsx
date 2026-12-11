
import { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import Login from "./components/Login";
import Form from "./components/Form";
import Dashboard from "./pages/dashboard";
import AdminDashboard from "./pages/AdminDashboard";
import Crash from "./pages/Crash";
import CookieConsent from "./components/CookieConsent";
import WorkspaceActivityPanel from "./components/WorkspaceActivityPanel";
import api from "./services/api";

function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState("login");
  const [loading, setLoading] = useState(true);
  const [authLoading, setAuthLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const checkSession = async () => {
      try {
        const response = await api.get("/users/me");
        if (active) setUser(response.data.user);
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    };

    checkSession();

    return () => {
      active = false;
    };
  }, []);

  const handleRegister = async (data) => {
    setError("");
    setAuthLoading(true);

    try {
      await api.post("/users/register", data);
      setPage("login");
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message || "Registration failed."
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogin = async (data) => {
    setError("");
    setAuthLoading(true);

    try {
      const response = await api.post("/users/login", data);
      setUser(response.data.user);
    } catch (err) {
      setError(
        err.response?.data?.message || "Login failed."
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await api.post("/users/logout");
    } catch (err) {
      console.error("Logout failed:", err);
    } finally {
      setUser(null);
      setPage("login");
      setError("");
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 font-mono text-sm text-slate-300">
        Verifying SentinelIDS session...
      </div>
    );
  }

  if (!user && page === "register") {
    return (
      <>
        <Form
          onRegister={handleRegister}
          onShowLogin={() => {
            setError("");
            setPage("login");
          }}
          error={error}
          loading={authLoading}
        />
        <CookieConsent />
      </>
    );
  }

  if (!user) {
    return (
      <>
        <Login
          onLogin={handleLogin}
          onShowRegister={() => {
            setError("");
            setPage("register");
          }}
          error={error}
          loading={authLoading}
        />
        <CookieConsent />
      </>
    );
  }

  const isAdmin = user.role === "admin";

  const analystRoute = (
    <Dashboard user={user} onLogout={handleLogout} />
  );

  return (
    <>
      <Routes>
        <Route
          path="/"
          element={
            <Navigate
              to={isAdmin ? "/admin" : "/dashboard"}
              replace
            />
          }
        />

        {[
          "/dashboard",
          "/scanner",
          "/scan-insights",
          "/logs",
          "/alerts",
          "/incidents",
          "/intel",
          "/ai",
          "/reports",
          "/mitre",
        ].map((path) => (
          <Route
            key={path}
            path={path}
            element={
              isAdmin ? (
                <Navigate to="/admin" replace />
              ) : (
                analystRoute
              )
            }
          />
        ))}

        <Route
          path="/schedule"
          element={<Navigate to="/logs" replace />}
        />
        <Route
          path="/puzzles"
          element={<Navigate to="/alerts" replace />}
        />
        <Route
          path="/resources"
          element={<Navigate to="/intel" replace />}
        />
        <Route
          path="/assignments"
          element={<Navigate to="/incidents" replace />}
        />

        <Route
          path="/admin"
          element={
            isAdmin ? (
              <AdminDashboard
                user={user}
                onLogout={handleLogout}
              />
            ) : (
              <Navigate to="/dashboard" replace />
            )
          }
        />

        <Route path="/crash" element={<Crash />} />

        <Route
          path="*"
          element={
            <Navigate
              to={isAdmin ? "/admin" : "/dashboard"}
              replace
            />
          }
        />
      </Routes>

      <WorkspaceActivityPanel user={user} />
      <CookieConsent />
    </>
  );
}

export default App;
