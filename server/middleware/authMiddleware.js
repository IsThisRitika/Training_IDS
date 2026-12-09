import jwt from "jsonwebtoken";
import { findUserById } from "../controllers/authController.js";

const authMiddleware = async (req, res, next) => {
  try {
    const token = req.cookies?.hogwartsToken;

    if (!token) {
      return res.status(401).json({ message: "Please log in first." });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await findUserById(decoded.id);

    if (!user) {
      return res.status(401).json({ message: "Account not found." });
    }

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired session." });
  }
};

export default authMiddleware;
