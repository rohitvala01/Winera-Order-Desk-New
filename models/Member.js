import mongoose from "mongoose";

const MemberSchema = new mongoose.Schema(
  {
    memberId: {
      type: String,
      unique: true,
      required: true,
      index: true,
    },
    login: {
      type: String,
      default: "",
    },
    name: {
      type: String,
      required: true,
      default: "",
    },
    role: {
      type: String,
      default: "viewer",
    },
    team: {
      type: String,
      default: "",
    },
    phone: {
      type: String,
      default: "",
    },
    email: {
      type: String,
      default: "",
    },
    active: {
      type: Boolean,
      default: true,
    },
    main: {
      type: Boolean,
      default: false,
    },
    tabs: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    perms: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    steps: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    pw: {
      type: mongoose.Schema.Types.Mixed,
      default: { demo: "1234" },
    },
    readNotifIds: {
      type: [String],
      default: [],
    },
    dismissedNotifIds: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.Member || mongoose.model("Member", MemberSchema);
