const ParkingSlot = require("../models/ParkingSlot");
const ParkingLocation = require("../models/ParkingLocation");
const ParkingSession = require("../models/ParkingSession");
const { getOccupancyMultiplier } = require("../utils/pricing");
const { getPeakHourMultiplier } = require("../utils/peakPricing");



const { getIO } = require("../socket");


/**
 * ADMIN: Create parking slots for a location
 */
exports.createSlots = async (req, res) => {
  try {
    const { locationId, slots } = req.body;

    if (!locationId || !Array.isArray(slots) || slots.length === 0) {
      return res.status(400).json({ message: "Invalid input" });
    }

    const location = await ParkingLocation.findById(locationId);

    if (!location) {
      return res.status(404).json({ message: "Parking location not found" });
    }

    const slotDocs = slots.map((slot) => ({
      location: locationId,
      slotNumber: slot.slotNumber,
      slotType: slot.slotType,
    }));

    const createdSlots = await ParkingSlot.insertMany(slotDocs);

    res.status(201).json({
      message: "Slots created successfully",
      count: createdSlots.length,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "Duplicate slot detected" });
    }
    res.status(500).json({ message: "Failed to create slots" });
  }
};



/**
 * USER: Get slots by location
 */
exports.getSlotsByLocation = async (req, res) => {
  try {
    const { locationId } = req.params;

    const slots = await ParkingSlot.find({
      location: locationId,
      isActive: true,
    }).sort({ slotNumber: 1 });

    res.json(slots);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch slots" });
  }
};

/**
 * USER: Occupy a slot
 */
exports.occupySlot = async (req, res) => {
  try {
    const { slotId } = req.params;
    const userId = req.user.id;

    const slot = await ParkingSlot.findById(slotId);
    if (!slot) {
      return res.status(404).json({ message: "Slot not found" });
    }

    if (slot.status === "OCCUPIED") {
      return res.status(409).json({ message: "Slot already occupied" });
    }

    slot.status = "OCCUPIED";
    await slot.save();

    const location = await ParkingLocation.findByIdAndUpdate(
      slot.location,
      { $inc: { availableSlots: -1 } },
      { new: true }
    );

    // ✅ START SESSION
    await ParkingSession.create({
      user: userId,
      location: slot.location,
      slot: slot._id,
      startTime: new Date(),
    });

    // 🔴 SOCKET EVENT
    const io = getIO();
    io.to(slot.location.toString()).emit("slotUpdate", {
      slotId: slot._id,
      status: "OCCUPIED",
      availableSlots: location.availableSlots,
    });

    res.json({ message: "Slot occupied & session started" });
  } catch (err) {
    res.status(500).json({ message: "Failed to occupy slot" });
  }
};



/**
 * USER: Free a slot
 */
exports.freeSlot = async (req, res) => {
  try {
    const { slotId } = req.params;
    const userId = req.user.id;

    // 1. Find slot
    const slot = await ParkingSlot.findById(slotId);
    if (!slot) {
      return res.status(404).json({ message: "Slot not found" });
    }

    if (slot.status === "AVAILABLE") {
      return res.status(409).json({ message: "Slot already free" });
    }

    // 2. Mark slot as AVAILABLE
    slot.status = "AVAILABLE";
    await slot.save();

    // 3. Update availableSlots count
    const location = await ParkingLocation.findByIdAndUpdate(
      slot.location,
      { $inc: { availableSlots: 1 } },
      { new: true }
    );

    // 4. Find active session
    const session = await ParkingSession.findOne({
      slot: slot._id,
      user: userId,
      status: "ACTIVE",
    });

    if (!session) {
      return res
        .status(404)
        .json({ message: "Active session not found" });
    }

    // 5. End session & calculate duration
    session.endTime = new Date();

    const diffMs = session.endTime - session.startTime;
    const durationMinutes = Math.ceil(diffMs / (1000 * 60));
    session.durationMinutes = durationMinutes;

    // 6. Pricing calculation
    let rate = location.baseRate;

    // a) Occupancy-based dynamic pricing
    if (location.dynamicPricingEnabled) {
      const occupancyMultiplier = getOccupancyMultiplier(
        location.totalSlots,
        location.availableSlots
      );
      rate = Math.ceil(rate * occupancyMultiplier);
    }

    // b) Peak-hour pricing
    if (location.peakPricingEnabled && location.peakHours?.length) {
      const peakMultiplier = getPeakHourMultiplier(
        new Date(),
        location.peakHours
      );
      rate = Math.ceil(rate * peakMultiplier);
    }

    // 7. Final billing
    session.amount = Math.ceil(durationMinutes / 60) * rate;
    session.status = "COMPLETED";
    await session.save();

    // 8. Emit real-time socket update
    const io = getIO();
    io.to(slot.location.toString()).emit("slotUpdate", {
      slotId: slot._id,
      status: "AVAILABLE",
      availableSlots: location.availableSlots,
    });

    // 9. Response
    res.json({
      message: "Slot freed & session completed",
      session: {
        id: session._id,
        durationMinutes: session.durationMinutes,
        amount: session.amount,
        startTime: session.startTime,
        endTime: session.endTime,
        status: session.status,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to free slot" });
  }
};



