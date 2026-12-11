import Task from "../models/Task.js";

const clean = (value) =>
  typeof value === "string" ? value.trim().toLowerCase() : "";

// Students may only touch their own assignments; admins may touch anyone's.
const canAccess = (user, email) =>
  user.role === "admin" || user.email === email;

export const createTask = async (req, res, next) => {
  try {
    const { studentEmail, title, description, dueDate, priority, attachmentUrl } =
      req.body;

    const email = clean(studentEmail);

    if (!email || typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        message: "Student email and title are required.",
      });
    }

    if (!canAccess(req.user, email)) {
      return res.status(403).json({ message: "Access denied." });
    }

    const task = await Task.create({
      studentEmail: email,
      title: title.trim(),
      description: description || "",
      dueDate: dueDate || null,
      priority: priority || "Medium",
      attachmentUrl: attachmentUrl || "",
    });

    res.status(201).json({
      message: "Assignment created successfully.",
      task,
    });
  } catch (error) {
    next(error);
  }
};

export const getTasks = async (req, res, next) => {
  try {
    const email = clean(req.query.studentEmail);

    if (!email) {
      return res.status(400).json({ message: "Student email is required." });
    }

    if (!canAccess(req.user, email)) {
      return res.status(403).json({ message: "Access denied." });
    }

    const tasks = await Task.find({ studentEmail: email }).sort({
      createdAt: -1,
    });

    res.status(200).json(tasks);
  } catch (error) {
    next(error);
  }
};

export const updateTask = async (req, res, next) => {
  try {
    const email = clean(req.body.studentEmail);

    if (!email) {
      return res.status(400).json({ message: "Student email is required." });
    }

    if (!canAccess(req.user, email)) {
      return res.status(403).json({ message: "Access denied." });
    }

    const task = await Task.findOne({ _id: req.params.id, studentEmail: email });

    if (!task) {
      return res.status(404).json({ message: "Assignment not found." });
    }

    const { title, description, dueDate, priority, status, attachmentUrl } =
      req.body;

    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({ message: "Title cannot be empty." });
      }
      task.title = title.trim();
    }

    if (description !== undefined) task.description = description;
    if (dueDate !== undefined) task.dueDate = dueDate || null;
    if (priority !== undefined) task.priority = priority;
    if (status !== undefined) task.status = status;
    if (attachmentUrl !== undefined) task.attachmentUrl = attachmentUrl;

    await task.save();

    res.status(200).json({
      message: "Assignment updated successfully.",
      task,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteTask = async (req, res, next) => {
  try {
    const email = clean(req.query.studentEmail);

    if (!email) {
      return res.status(400).json({ message: "Student email is required." });
    }

    if (!canAccess(req.user, email)) {
      return res.status(403).json({ message: "Access denied." });
    }

    const deleted = await Task.findOneAndDelete({
      _id: req.params.id,
      studentEmail: email,
    });

    if (!deleted) {
      return res.status(404).json({ message: "Assignment not found." });
    }

    res.status(200).json({ message: "Assignment deleted successfully." });
  } catch (error) {
    next(error);
  }
};

export const getAllTasks = () => Task.find().sort({ createdAt: -1 });
