import mongoose from "mongoose";

const LogSchema = new mongoose.Schema(
  {
    logId: {
      type: String,
      unique: true,
      required: true,
      index: true,
    },
    orderId: {
      type: String,
      required: true,
      index: true,
    },
    type: {
      type: String,
      required: true,
      enum: ["created", "payment", "stage", "note", "na", "reopen"],
    },
    kind: {
      type: String,
      default: "",
    },
    stage: {
      type: String,
      default: "",
    },
    amount: {
      type: Number,
      default: null,
    },
    date: {
      type: String,
      default: "",
    },
    ptype: {
      type: String,
      default: "",
    },
    mode: {
      type: String,
      default: "",
    },
    ref: {
      type: String,
      default: "",
    },
    text: {
      type: String,
      default: "",
    },
    by: {
      type: String,
      default: "u1",
    },
    at: {
      type: String,
      default: () => new Date().toISOString(),
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.Log || mongoose.model("Log", LogSchema);
