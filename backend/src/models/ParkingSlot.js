const mongoose = require("mongoose");

const parkingSlotSchema = new mongoose.Schema(
  {
    location: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ParkingLocation",
      required: true,
    },

    slotNumber: {
      type: String,
      required: true,
    },

    slotType: {
      type: String,
      enum: ["CAR", "BIKE", "EV"],
      required: true,
    },

    status: {
      type: String,
      enum: ["AVAILABLE", "OCCUPIED"],
      default: "AVAILABLE",
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

/* One slot number unique per location */
parkingSlotSchema.index({ location: 1, slotNumber: 1 }, { unique: true });

module.exports = mongoose.model("ParkingSlot", parkingSlotSchema);
