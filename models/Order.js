import mongoose from "mongoose";

const OrderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      unique: true,
      required: true,
      index: true,
    },
    orderNo: {
      type: String,
      unique: true,
      required: true,
      index: true,
    },
    status: {
      type: String,
      default: "active",
      enum: ["active", "hold", "cancelled"],
    },
    dealDate: {
      type: String,
      default: "",
    },
    handoverBy: {
      type: String,
      default: "",
    },
    salesPerson: {
      type: String,
      default: "",
    },
    client: {
      name: { type: String, default: "" },
      contact: { type: String, default: "" },
      phone: { type: String, default: "" },
      email: { type: String, default: "" },
      gst: { type: String, default: "" },
      billing: { type: String, default: "" },
    },
    site: {
      project: { type: String, default: "" },
      area: { type: Number, default: 0 },
      address: { type: String, default: "" },
      city: { type: String, default: "" },
      state: { type: String, default: "" },
    },
    products: {
      type: [String],
      default: [],
    },
    items: [
      {
        name: { type: String, default: "" },
        qty: { type: Number, default: 1 },
        vendor: { type: String, default: "" },
        note: { type: String, default: "" },
      },
    ],
    value: {
      amount: { type: Number, default: 0 },
      gst: { type: Number, default: 18 },
    },
    promises: {
      type: String,
      default: "",
    },
    extraTerms: {
      type: String,
      default: "",
    },
    tnc: [
      {
        key: String,
        title: String,
        text: String,
      },
    ],
    plan: {
      type: [Number],
      default: [2, 2, 3, 30, 30, 5, 2, 2, 25, 5],
    },
    team: {
      type: [String],
      default: [],
    },
    stepTeam: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    files: [
      {
        fileId: { type: String, required: true },
        stepKey: { type: String, required: true },
        name: { type: String, required: true },
        size: { type: Number, default: 0 },
        fileType: { type: String, default: "" },
        data: { type: String, default: "" },
        at: { type: String, default: "" },
        by: { type: String, default: "" },
      },
    ],
    stages: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    createdBy: {
      type: String,
      default: "u1",
    },
    updatedBy: {
      type: String,
      default: "u1",
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.Order || mongoose.model("Order", OrderSchema);
