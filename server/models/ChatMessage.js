import mongoose from "mongoose";

const chatMessageSchema = new mongoose.Schema(
  {
    room: {
      type: String,
      enum: ["workspace", "admin"],
      default: "workspace",
      index: true,
    },
    senderId: {
      type: String,
      required: true,
    },
    senderName: {
      type: String,
      required: true,
      trim: true,
    },
    senderEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    senderRole: {
      type: String,
      enum: ["student", "admin"],
      default: "student",
    },
    senderTeam: {
      type: String,
      default: "Blue Team",
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
  },
  { timestamps: true }
);

chatMessageSchema.index({ room: 1, createdAt: -1 });

const ChatMessage = mongoose.model("ChatMessage", chatMessageSchema);

export default ChatMessage;
