const mongoose = require("mongoose");

const parkingLocationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },

    type: {
      type: String,
      enum: ["MALL", "STREET", "OFFICE"],
      required: true,
    },

    address: {
      type: String,
      required: true,
    },

    geo: {
      type: {
        type: String,
        enum: ["Point"],
        required: true,
        default: "Point",
      },
      coordinates: {
        type: [Number], // [lng, lat]
        required: true,
      },
    },

    totalSlots: {
      type: Number,
      required: true,
    },

    availableSlots: {
      type: Number,
      required: true,
    },

    baseRate: {
      type: Number,
      required: true, // ₹ per hour
    },

    evSlots: {
      type: Number,
      default: 0,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    dynamicPricingEnabled: {
        type: Boolean,
        default: true,
    },
    peakPricingEnabled: {
        type: Boolean,
        default: true,
    },

    peakHours: [
    {
        start: { type: Number }, // hour in 24h format (0–23)
        end: { type: Number },   // hour in 24h format (0–23)
        multiplier: { type: Number },
    },
    ],


  },
  { timestamps: true }
);

/* GEO INDEX (CRITICAL) */
parkingLocationSchema.index({ geo: "2dsphere" });

module.exports = mongoose.model("ParkingLocation", parkingLocationSchema);
