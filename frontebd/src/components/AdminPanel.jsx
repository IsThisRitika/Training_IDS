
import { useEffect, useState } from "react";
import api from "../services/api";

function AdminPanel() {
  const [data, setData] = useState(null);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadAdminData = async () => {
      try {
        const overview = await api.get("/admin/overview");
        const userResponse = await api.get("/admin/users");

        setData(overview.data);
        setUsers(userResponse.data.users);

      } catch (err) {
        setError(
          err.response?.data?.message ||
          "Unable to load admin information."
        );
      }
    };

    loadAdminData();
  }, []);

  if (error) {
    return (
      <div className="rounded-xl border border-red-500 bg-red-950 p-6 text-red-300">
        <h2 className="text-xl font-bold">
          Access Denied
        </h2>
        <p className="mt-2">{error}</p>
      </div>
    );
  }

  if (!data) {
    return (
      <p className="text-purple-200">
        Loading Admin Panel...
      </p>
    );
  }

  return (
    <div className="space-y-6">

      <div className="rounded-xl border border-yellow-500 bg-purple-950 p-6">

        <h1 className="text-3xl font-bold text-yellow-300">
          Admin Panel ⚡
        </h1>

        <p className="mt-3 text-purple-200">
          Welcome, {data.admin}!
        </p>

        <p className="mt-2 text-green-300">
          Role: {data.role.toUpperCase()}
        </p>

        <p className="mt-2 text-purple-300">
          {data.access}
        </p>

      </div>

      <div className="rounded-xl border border-purple-700 bg-purple-950 p-6">

        <h2 className="text-2xl font-bold text-yellow-300">
          Registered Users
        </h2>

        <p className="mt-2 text-purple-200">
          Total accounts: {users.length}
        </p>

        <div className="mt-5 space-y-3">

          {users.map((user) => (
            <div
              key={user.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-purple-900 p-4"
            >
              <div>
                <p className="font-semibold text-white">
                  {user.name}
                </p>

                <p className="text-sm text-purple-300">
                  {user.email}
                </p>
              </div>

              <span className={`rounded-full px-3 py-1 text-sm font-bold ${
                user.role === "admin"
                  ? "bg-yellow-500 text-purple-950"
                  : "bg-blue-900 text-blue-200"
              }`}>
                {user.role.toUpperCase()}
              </span>

            </div>
          ))}

        </div>

      </div>

    </div>
  );
}

export default AdminPanel;
