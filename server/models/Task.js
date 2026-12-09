import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
  {
    studentEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    attachmentUrl: {
      type: String,
      default: "",
      maxlength: 2048,
      validate: {
        validator: function (value) {
          return (
            !value ||
            /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/.+/.test(
              value
            )
          );
        },
        message: "Invalid Cloudinary HTTPS attachment URL.",
      },
    },

    dueDate: {
      type: Date,
      default: null,
    },

    priority: {
      type: String,
      enum: ["Low", "Medium", "High"],
      default: "Medium",
    },

    status: {
      type: String,
      enum: ["Pending", "Completed"],
      default: "Pending",
    },
  },
  {
    timestamps: true,
    strict: "throw",
  }
);

const Task = mongoose.model("Task", taskSchema);

export default Task;