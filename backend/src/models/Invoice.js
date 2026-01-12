const mongoose = require("mongoose");

const invoiceSchema = new mongoose.Schema(
  {
    session: { type: mongoose.Schema.Types.ObjectId, ref: "ParkingSession", required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: "INR" },
    status: {
      type: String,
      enum: ["PENDING", "PAID", "FAILED"],
      default: "PENDING",
    },
    provider: { type: String }, // razorpay | stripe
    providerRef: { type: String }, // payment id
  },
  { timestamps: true }
);

module.exports = mongoose.model("Invoice", invoiceSchema);
