import mongoose from "mongoose";

const TaskSchema = new mongoose.Schema(
  {
    taskId: {
      type: String,
      unique: true,
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      default: "",
    },
    date: {
      type: String,
      default: "",
    },
    time: {
      type: String,
      default: "",
    },
    projectId: {
      type: String,
      default: "",
      index: true,
    },
    stepKey: {
      type: String,
      default: "",
    },
    note: {
      type: String,
      default: "",
    },
    assignees: {
      type: [String],
      default: [],
    },
    done: {
      type: Boolean,
      default: false,
    },
    doneAt: {
      type: String,
      default: "",
    },
    doneBy: {
      type: String,
      default: "",
    },
    createdBy: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.Task || mongoose.model("Task", TaskSchema);
