import mongoose from "mongoose";
import { getAllUsers } from "./authController.js";
import { getAllTasks } from "./taskController.js";
import Announcement from "../models/Announcement.js";

const TEAMS = [
  "Blue Team",
  "Incident Response",
  "Threat Intel",
  "Red Team",
];
const LEGACY_HOUSES = ["Gryffindor", "Slytherin", "Ravenclaw", "Hufflepuff"];

const toAnnouncement = (item) => ({
  id: String(item._id),
  title: item.title,
  message: item.message,
  createdAt: item.createdAt,
  createdBy: item.createdBy,
});

export const overview = async (req, res, next) => {
  try {
    const [students, tasks] = await Promise.all([getAllUsers(), getAllTasks()]);

    const teamCounts = Object.fromEntries(
      TEAMS.map((t) => [t, students.filter((s) => s.house === t).length])
    );
    for (const h of LEGACY_HOUSES) {
      const count = students.filter((s) => s.house === h).length;
      if (count > 0) teamCounts[h] = count;
    }

    res.json({
      totalStudents: students.length,
      totalAssignments: tasks.length,
      pendingAssignments: tasks.filter((t) => t.status === "Pending").length,
      completedAssignments: tasks.filter((t) => t.status === "Completed").length,
      houses: teamCounts,
    });
  } catch (error) {
    next(error);
  }
};

export const students = async (req, res, next) => {
  try {
    res.json(await getAllUsers());
  } catch (error) {
    next(error);
  }
};

export const assignments = async (req, res, next) => {
  try {
    res.json(await getAllTasks());
  } catch (error) {
    next(error);
  }
};

export const getAnnouncements = async (req, res, next) => {
  try {
    const items = await Announcement.find().sort({ createdAt: -1 });
    res.json(items.map(toAnnouncement));
  } catch (error) {
    next(error);
  }
};

export const createAnnouncement = async (req, res, next) => {
  try {
    const { title, message } = req.body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof message !== "string" ||
      !message.trim()
    ) {
      return res.status(400).json({
        message: "Title and message are required.",
      });
    }

    const announcement = await Announcement.create({
      title: title.trim(),
      message: message.trim(),
      createdBy: req.user.name,
    });

    res.status(201).json({
      message: "Announcement published.",
      announcement: toAnnouncement(announcement),
    });
  } catch (error) {
    next(error);
  }
};

export const deleteAnnouncement = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Announcement not found." });
    }

    const deleted = await Announcement.findByIdAndDelete(req.params.id);

    if (!deleted) {
      return res.status(404).json({ message: "Announcement not found." });
    }

    res.json({ message: "Announcement deleted." });
  } catch (error) {
    next(error);
  }
};
