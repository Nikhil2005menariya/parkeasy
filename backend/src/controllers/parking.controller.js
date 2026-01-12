const ParkingLocation = require("../models/ParkingLocation");

/**
 * ADMIN: Create parking location
 */
exports.createParkingLocation = async (req, res) => {
  try {
    const {
      name,
      type,
      address,
      latitude,
      longitude,
      totalSlots,
      baseRate,
      evSlots,
    } = req.body;

    if (
      !name ||
      !type ||
      !address ||
      latitude === undefined ||
      longitude === undefined ||
      !totalSlots ||
      !baseRate
    ) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const location = await ParkingLocation.create({
      name,
      type,
      address,
      geo: {
        type: "Point",
        coordinates: [longitude, latitude],
      },
      totalSlots,
      availableSlots: totalSlots,
      baseRate,
      evSlots: evSlots || 0,
    });

    res.status(201).json(location);
  } catch (err) {
    res.status(500).json({ message: "Failed to create parking location" });
  }
};

/**
 * USER: Find nearby parking locations
 */
exports.getNearbyParking = async (req, res) => {
  try {
    const { lat, lng, radius = 3000 } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({ message: "Latitude & longitude required" });
    }

    const locations = await ParkingLocation.find({
      isActive: true,
      geo: {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [parseFloat(lng), parseFloat(lat)],
          },
          $maxDistance: parseInt(radius),
        },
      },
    });

    res.json(locations);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch nearby parking" });
  }
};
