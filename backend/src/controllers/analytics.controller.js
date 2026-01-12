const ParkingSession = require("../models/ParkingSession");
const ParkingLocation = require("../models/ParkingLocation");

/**
 * ADMIN: Utilization summary for a location
 */
exports.locationUtilization = async (req, res) => {
  try {
    const { locationId } = req.params;

    const totalSessions = await ParkingSession.countDocuments({
      location: locationId,
      status: "COMPLETED",
    });

    const totalMinutesAgg = await ParkingSession.aggregate([
      { $match: { location: require("mongoose").Types.ObjectId(locationId), status: "COMPLETED" } },
      { $group: { _id: null, minutes: { $sum: "$durationMinutes" } } },
    ]);

    const totalMinutes = totalMinutesAgg[0]?.minutes || 0;

    res.json({
      locationId,
      totalSessions,
      totalMinutes,
      averageMinutesPerSession: totalSessions ? Math.round(totalMinutes / totalSessions) : 0,
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch utilization" });
  }
};

/**
 * ADMIN: Demand by hour (0–23)
 */
exports.demandByHour = async (req, res) => {
  try {
    const { locationId } = req.params;

    const data = await ParkingSession.aggregate([
      { $match: { location: require("mongoose").Types.ObjectId(locationId), status: "COMPLETED" } },
      {
        $group: {
          _id: { $hour: "$startTime" },
          sessions: { $sum: 1 },
        },
      },
      { $sort: { "_id": 1 } },
    ]);

    res.json(data.map(d => ({ hour: d._id, sessions: d.sessions })));
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch hourly demand" });
  }
};

/**
 * ADMIN: Heatmap data (lat/lng + intensity)
 */
exports.heatmap = async (req, res) => {
  try {
    const locations = await ParkingLocation.find({ isActive: true });

    const payload = locations.map((loc) => {
      const occupied = loc.totalSlots - loc.availableSlots;
      const intensity =
        loc.totalSlots > 0 ? occupied / loc.totalSlots : 0;

      return {
        locationId: loc._id,
        name: loc.name,
        lat: loc.geo.coordinates[1],
        lng: loc.geo.coordinates[0],
        intensity: Number(intensity.toFixed(2)),
        availableSlots: loc.availableSlots,
        totalSlots: loc.totalSlots,
      };
    });

    res.json(payload);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch heatmap data" });
  }
};

