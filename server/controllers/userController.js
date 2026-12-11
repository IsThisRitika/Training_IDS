
import User from "../models/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );
};

// REGISTER STUDENT
export const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, house } = req.body;

    if (!name || !email || !password || !house) {
      return res.status(400).json({
        message: "All fields are required.",
      });
    }

    if (name.trim().length < 2 || password.length < 6) {
      return res.status(400).json({
        message: "Invalid name or password.",
      });
    }

    const validHouses = [
      "Gryffindor",
      "Slytherin",
      "Ravenclaw",
      "Hufflepuff",
    ];

    if (!validHouses.includes(house)) {
      return res.status(400).json({
        message: "Invalid Hogwarts house.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        message: "An account with this email already exists.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      house,
    });

    const token = generateToken(user._id);

    return res.status(201).json({
      message: "Registration successful!",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        house: user.house,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "This email is already registered.",
      });
    }

    next(error);
  }
};

// LOGIN STUDENT
export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required.",
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select("+password");

    if (!user) {
      return res.status(401).json({
        message: "Incorrect email or password.",
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatches) {
      return res.status(401).json({
        message: "Incorrect email or password.",
      });
    }

    const token = generateToken(user._id);

    return res.status(200).json({
      message: "Login successful!",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        house: user.house,
      },
    });
  } catch (error) {
    next(error);
  }
};
