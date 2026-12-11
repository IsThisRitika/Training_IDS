import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: { type: String, required: true, select: false },

    house: {
      type: String,
      enum: [
        "Blue Team",
        "Incident Response",
        "Threat Intel",
        "Red Team",
        "Gryffindor",
        "Slytherin",
        "Ravenclaw",
        "Hufflepuff",
      ],
      default: null,
    },

    role: {
      type: String,
      enum: ["student", "admin"],
      default: "student",
    },
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);

export default User;
