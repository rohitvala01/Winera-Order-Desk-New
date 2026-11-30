import mongoose from "mongoose";

const ConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "global_settings",
      unique: true,
      index: true,
    },
    company: {
      name: { type: String, default: "Winera International Pvt. Ltd." },
      address: { type: String, default: "Surat, Gujarat" },
      phone: { type: String, default: "+91 98765 43210" },
      web: { type: String, default: "winera.in" },
      signatory: { type: String, default: "Authorized Signatory" },
    },
    planDays: {
      type: [Number],
      default: [2, 2, 3, 30, 30, 5, 2, 2, 25, 5],
    },
    tnc: [
      {
        key: String,
        title: String,
        products: [String],
        text: String,
      },
    ],
    updatedBy: {
      type: String,
      default: "u1",
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.Config || mongoose.model("Config", ConfigSchema);
