import mongoose from "mongoose";

const CredSchema = new mongoose.Schema(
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
    pw: {
      type: String,
      default: "1234",
    },
    lastLogin: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.Cred || mongoose.model("Cred", CredSchema);
