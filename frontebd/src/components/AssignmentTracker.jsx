import { useEffect, useState } from "react";
import api from "../services/api";

function AssignmentTracker({ studentEmail }) {
  const [tasks, setTasks] = useState([]);

  const [form, setForm] = useState({
    title: "",
    description: "",
    dueDate: "",
    priority: "Medium",
  });

  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const [attachmentFile, setAttachmentFile] = useState(null);
  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const fetchTasks = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/tasks", {
        params: { studentEmail },
      });

      setTasks(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load incident cases."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (studentEmail) {
      fetchTasks();
    } else {
      setTasks([]);
      setLoading(false);
    }
  }, [studentEmail]);

  useEffect(() => {
    if (!attachmentFile) {
      setPreviewUrl("");
      return;
    }

    const objectUrl = URL.createObjectURL(attachmentFile);
    setPreviewUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [attachmentFile]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setError("");
    setMessage("");

    if (!file) {
      setAttachmentFile(null);
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setError("Only JPG, PNG and WEBP images are allowed.");
      e.target.value = "";
      setAttachmentFile(null);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must not exceed 5 MB.");
      e.target.value = "";
      setAttachmentFile(null);
      return;
    }

    setAttachmentFile(file);
  };

  const uploadToCloudinary = async (file) => {
    const formData = new FormData();
    formData.append("assignment", file);

    const response = await api.post("/uploads/assignment", formData);
    const uploadedUrl = response.data.attachmentUrl;

    if (!uploadedUrl || !uploadedUrl.startsWith("https://")) {
      throw new Error("Cloudinary did not return a valid HTTPS image URL.");
    }

    return uploadedUrl;
  };

  const resetForm = () => {
    setForm({
      title: "",
      description: "",
      dueDate: "",
      priority: "Medium",
    });
    setEditingId(null);
    setAttachmentFile(null);
    setAttachmentUrl("");

    const fileInput = document.getElementById("assignmentAttachment");
    if (fileInput) fileInput.value = "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setError("");
      setMessage("");

      if (!studentEmail) {
        setError("Please sign in before creating an incident case.");
        return;
      }

      setUploading(true);
      let uploadedUrl = attachmentUrl;

      if (attachmentFile) {
        uploadedUrl = await uploadToCloudinary(attachmentFile);
      }

      const data = {
        ...form,
        studentEmail,
        attachmentUrl: uploadedUrl,
      };

      if (editingId) {
        await api.put(`/tasks/${editingId}`, data);
        setMessage("Incident case updated.");
      } else {
        await api.post("/tasks", data);
        setMessage("Incident case created.");
      }

      resetForm();
      await fetchTasks();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to save incident case."
      );
    } finally {
      setUploading(false);
    }
  };

  const handleEdit = (task) => {
    setEditingId(task._id);
    setForm({
      title: task.title || "",
      description: task.description || "",
      dueDate: task.dueDate ? task.dueDate.slice(0, 10) : "",
      priority: task.priority || "Medium",
    });
    setAttachmentUrl(task.attachmentUrl || "");
    setAttachmentFile(null);

    const fileInput = document.getElementById("assignmentAttachment");
    if (fileInput) fileInput.value = "";

    setMessage("");
    setError("");
  };

  const handleToggleStatus = async (task) => {
    try {
      setError("");
      setMessage("");

      await api.put(`/tasks/${task._id}`, {
        studentEmail,
        status: task.status === "Completed" ? "Pending" : "Completed",
      });

      setMessage("Case status updated.");
      await fetchTasks();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update case.");
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Delete this incident case permanently?"
    );
    if (!confirmed) return;

    try {
      setError("");
      setMessage("");

      await api.delete(`/tasks/${id}`, { params: { studentEmail } });
      setMessage("Incident case deleted.");

      if (editingId === id) resetForm();
      await fetchTasks();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete case.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800 pb-4">
        <h2 className="text-xl font-semibold tracking-tight text-slate-100">
          Incident Response Cases
        </h2>
        <p className="mt-0.5 text-sm text-slate-400">
          Track remediation actions, SLA targets, and forensic evidence screenshots.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-lg border border-slate-800 bg-slate-900 p-5"
      >
        <h3 className="text-sm font-semibold text-slate-100">
          {editingId ? "Edit Incident Case" : "Create Incident Case"}
        </h3>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Case Title
          </label>
          <input
            type="text"
            name="title"
            value={form.title}
            onChange={handleChange}
            placeholder="e.g. Block brute-force IP range on edge firewall"
            minLength={2}
            maxLength={100}
            required
            className="w-full rounded border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-sky-500"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Investigation Notes
          </label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            placeholder="Indicators of compromise, affected endpoints, and containment steps..."
            maxLength={500}
            rows={3}
            className="w-full rounded border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-sky-500"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Target SLA Date
            </label>
            <input
              type="date"
              name="dueDate"
              value={form.dueDate}
              onChange={handleChange}
              className="w-full rounded border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Priority
            </label>
            <select
              name="priority"
              value={form.priority}
              onChange={handleChange}
              className="w-full rounded border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100"
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Evidence Screenshot (Cloudinary, max 5 MB)
          </label>
          <input
            id="assignmentAttachment"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="w-full rounded border border-slate-700 bg-slate-950 p-2 text-xs text-slate-300 file:mr-3 file:rounded file:border-0 file:bg-slate-800 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-200"
          />

          {attachmentFile && previewUrl && (
            <div className="mt-3 space-y-2">
              <p className="text-xs text-emerald-300">
                Selected: {attachmentFile.name}
              </p>
              <img
                src={previewUrl}
                alt="Selected evidence preview"
                className="max-h-44 rounded border border-slate-700"
              />
              <button
                type="button"
                onClick={() => {
                  setAttachmentFile(null);
                  const fileInput = document.getElementById("assignmentAttachment");
                  if (fileInput) fileInput.value = "";
                }}
                className="text-xs text-red-400 hover:text-red-300"
              >
                Remove selected image
              </button>
            </div>
          )}

          {!attachmentFile && attachmentUrl && (
            <div className="mt-3 space-y-2">
              <p className="text-xs text-emerald-300">Attached evidence</p>
              <img
                src={attachmentUrl}
                alt="Attached evidence"
                className="max-h-44 rounded border border-slate-700"
              />
              <button
                type="button"
                onClick={() => setAttachmentUrl("")}
                className="text-xs text-red-400 hover:text-red-300"
              >
                Remove attachment
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={uploading}
            className="rounded bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-500 disabled:opacity-50"
          >
            {uploading
              ? "Uploading..."
              : editingId
              ? "Save Case"
              : "Create Case"}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={() => {
                resetForm();
                setError("");
                setMessage("");
              }}
              disabled={uploading}
              className="rounded border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {error && (
        <div className="rounded border border-red-800/70 bg-red-950/50 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded border border-emerald-800/70 bg-emerald-950/50 px-4 py-3 text-sm text-emerald-300">
          {message}
        </div>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-100">
            Assigned Cases
          </h3>
          <span className="font-mono text-xs text-slate-400">
            {tasks.length} total
          </span>
        </div>

        {loading ? (
          <p className="text-sm text-slate-400">Loading cases...</p>
        ) : tasks.length === 0 ? (
          <div className="rounded-lg border border-slate-800 bg-slate-900 p-6 text-center text-sm text-slate-400">
            No incident cases opened yet.
          </div>
        ) : (
          <div className="grid gap-3">
            {tasks.map((task) => (
              <article
                key={task._id}
                className="rounded-lg border border-slate-800 bg-slate-900 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-semibold text-slate-100">
                      {task.title}
                    </h4>

                    {task.description && (
                      <p className="mt-1.5 text-sm text-slate-300">
                        {task.description}
                      </p>
                    )}

                    {task.attachmentUrl && (
                      <div className="mt-3">
                        <a
                          href={task.attachmentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <img
                            src={task.attachmentUrl}
                            alt="Case evidence"
                            className="max-h-44 rounded border border-slate-700"
                          />
                        </a>
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap gap-4 font-mono text-xs text-slate-400">
                      <span>Priority: {task.priority}</span>
                      <span>
                        SLA:{" "}
                        {task.dueDate
                          ? new Date(task.dueDate).toLocaleDateString()
                          : "Unset"}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`rounded border px-2 py-0.5 text-xs font-medium ${
                      task.status === "Completed"
                        ? "border-emerald-800/70 bg-emerald-950/60 text-emerald-300"
                        : "border-amber-800/70 bg-amber-950/60 text-amber-300"
                    }`}
                  >
                    {task.status === "Completed" ? "Resolved" : "Open"}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(task)}
                    className="rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                  >
                    {task.status === "Completed" ? "Reopen Case" : "Mark Resolved"}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleEdit(task)}
                    className="rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(task._id)}
                    className="rounded border border-red-900/70 bg-red-950/40 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-900/50"
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default AssignmentTracker;
