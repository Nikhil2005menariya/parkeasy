const ParkingSession = require("../models/ParkingSession");

/**
 * USER: Get all sessions of logged-in user
 */
exports.getMySessions = async (req, res) => {
  try {
    const userId = req.user.id;

    const sessions = await ParkingSession.find({ user: userId })
      .populate("location", "name address")
      .populate("slot", "slotNumber slotType")
      .sort({ createdAt: -1 });

    const response = sessions.map((s) => ({
      sessionId: s._id,
      status: s.status,
      startTime: s.startTime,
      endTime: s.endTime || null,
      durationMinutes: s.durationMinutes || null,
      amount: s.amount,
      location: {
        id: s.location._id,
        name: s.location.name,
        address: s.location.address,
      },
      slot: {
        slotNumber: s.slot.slotNumber,
        slotType: s.slot.slotType,
      },
    }));

    res.json(response);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch sessions" });
  }
};
