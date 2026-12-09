import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { getClientIp, recordSecurityEvent } from "./securityController.js";

const TEAMS = [
  "Blue Team",
  "Incident Response",
  "Threat Intel",
  "Red Team",
  "Gryffindor",
  "Slytherin",
  "Ravenclaw",
  "Hufflepuff",
];

const safeUser = (user) => ({
  id: String(user._id),
  name: user.name,
  email: user.email,
  house: user.house,
  role: user.role,
});

const createToken = (user) =>
  jwt.sign(
    { id: String(user._id), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );

const cookieOptions = () => {
  const sameSite = process.env.COOKIE_SAME_SITE || "lax";
  const secure = process.env.NODE_ENV === "production" || sameSite === "none";
  return {
    httpOnly: true,
    secure,
    sameSite,
    path: "/",
  };
};

const sendCookie = (res, token) => {
  res.cookie("hogwartsToken", token, {
    ...cookieOptions(),
    maxAge: 24 * 60 * 60 * 1000,
  });
};

// Create an administrator only when both credentials are explicitly configured.
// Never ship a predictable default admin password.
export const seedAdmin = async () => {
  const configuredEmail = process.env.ADMIN_EMAIL;
  const configuredPassword = process.env.ADMIN_PASSWORD;

  if (!configuredEmail || !configuredPassword) {
    console.log("Admin seeding skipped: set ADMIN_EMAIL and ADMIN_PASSWORD to enable it.");
    return;
  }

  if (configuredPassword.length < 12) {
    throw new Error("ADMIN_PASSWORD must contain at least 12 characters.");
  }

  const email = configuredEmail.trim().toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== "admin") {
      throw new Error("Configured ADMIN_EMAIL already belongs to a non-admin account.");
    }
    return;
  }

  await User.create({
    name: "Sentinel Security Admin",
    email,
    password: await bcrypt.hash(configuredPassword, 12),
    house: null,
    role: "admin",
  });
  console.log("Configured administrator account created.");
};

export const register = async (req, res, next) => {
  try {
    const { name, email, password, house } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      password.length < 8
    ) {
      return res.status(400).json({
        message: "Enter valid registration details.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (await User.findOne({ email: normalizedEmail })) {
      return res.status(409).json({ message: "Email already registered." });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: await bcrypt.hash(password, 12),
      house: TEAMS.includes(house) ? house : "Blue Team",
      role: "student",
    });

    sendCookie(res, createToken(user));

    return res.status(201).json({
      message: "Registration successful.",
      user: safeUser(user),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Email already registered." });
    }
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({
        message: "Email and password are required.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const clientIp = getClientIp(req);

    const user = await User.findOne({
      email: normalizedEmail,
    }).select("+password");

    if (!user || !(await bcrypt.compare(password, user.password))) {
      try {
        await recordSecurityEvent({
          eventType: "AUTH_FAILURE",
          severity: "Medium",
          sourceIp: clientIp,
          targetResource: "/api/users/login",
          actorEmail: normalizedEmail,
          protocol: "AUTH",
          summary: `Failed authentication attempt for ${normalizedEmail} from ${clientIp}`,
          source: "live_auth",
        });
      } catch (logErr) {
        console.error("Failed to record auth failure:", logErr.message);
      }
      return res.status(401).json({ message: "Invalid email or password." });
    }

    try {
      await recordSecurityEvent({
        eventType: "AUTH_SUCCESS",
        severity: "Low",
        sourceIp: clientIp,
        targetResource: "/api/users/login",
        actorEmail: normalizedEmail,
        protocol: "AUTH",
        status: "Mitigated",
        summary: `Authenticated session established for ${normalizedEmail} from ${clientIp}`,
        source: "live_auth",
      });
    } catch (logErr) {
      console.error("Failed to record auth success:", logErr.message);
    }

    sendCookie(res, createToken(user));

    return res.status(200).json({
      message: "Login successful.",
      user: safeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = (req, res) => {
  res.json({ user: req.user });
};

export const logout = (req, res) => {
  res.clearCookie("hogwartsToken", cookieOptions());
  res.json({ message: "Logged out successfully." });
};

export const findUserById = async (id) => {
  try {
    const user = await User.findById(id);
    return user ? safeUser(user) : null;
  } catch {
    return null;
  }
};

export const getAllUsers = async () => {
  const users = await User.find({ role: "student" }).sort({ createdAt: -1 });
  return users.map(safeUser);
};
