const mongoose = require("mongoose");
const path = require("path");
require("dotenv").config({
  path: path.resolve(__dirname, "../.env"),
});

const ParkingLocation = require("../src/models/ParkingLocation");
const ParkingSlot = require("../src/models/ParkingSlot");

/* ============================
   MONGODB CONNECT
============================ */
console.log("MONGO_URI:", process.env.MONGO_URI);

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB connected for seeding"))
  .catch((err) => {
    console.error("❌ MongoDB connection failed", err);
    process.exit(1);
  });

/* ============================
   MUMBAI AREAS (REAL)
============================ */
const AREAS = [
  { name: "Andheri", lat: 19.1197, lng: 72.8468 },
  { name: "Bandra", lat: 19.0607, lng: 72.8362 },
  { name: "Borivali", lat: 19.2307, lng: 72.8567 },
  { name: "Kandivali", lat: 19.2047, lng: 72.8500 },
  { name: "Malad", lat: 19.1873, lng: 72.8484 },
  { name: "Goregaon", lat: 19.1663, lng: 72.8526 },
  { name: "Dadar", lat: 19.0178, lng: 72.8478 },
  { name: "Lower Parel", lat: 19.0022, lng: 72.8258 },
  { name: "Worli", lat: 19.0176, lng: 72.8162 },
  { name: "Powai", lat: 19.1176, lng: 72.9050 },
  { name: "Ghatkopar", lat: 19.0856, lng: 72.9081 },
  { name: "Kurla", lat: 19.0726, lng: 72.8845 },
  { name: "Chembur", lat: 19.0625, lng: 72.9005 },
  { name: "Vashi", lat: 19.0771, lng: 72.9986 },
  { name: "Thane", lat: 19.2183, lng: 72.9781 },
];

/* ============================
   HELPERS
============================ */
const randomOffset = () => (Math.random() - 0.5) * 0.02;
const rand = (min, max) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

/* ============================
   SEED FUNCTION
============================ */
async function seed() {
  console.log("🧹 Clearing existing parking data...");
  await ParkingSlot.deleteMany({});
  await ParkingLocation.deleteMany({});

  let locationCount = 0;

  for (const area of AREAS) {
    const locationsPerArea = rand(60, 80);

    for (let i = 0; i < locationsPerArea; i++) {
      /* 🔹 Parking type (ENUM SAFE) */
      const t = Math.random();
      let locationType = "STREET";
      if (t > 0.7) locationType = "MALL";
      if (t > 0.85) locationType = "OFFICE";

      /* 🔹 Slot distribution (India realistic) */
      const totalSlots = rand(20, 120);
      const bikeSlots = Math.floor(totalSlots * 0.55);
      const carSlots = Math.floor(totalSlots * 0.3);
      const evSlots = Math.floor(totalSlots * 0.1);
      const scooterSlots =
        totalSlots - bikeSlots - carSlots - evSlots;

      const location = await ParkingLocation.create({
        name: `${area.name} Parking ${i + 1}`,
        type: locationType,
        address: `${area.name}, Mumbai`,
        geo: {
          type: "Point",
          coordinates: [
            area.lng + randomOffset(),
            area.lat + randomOffset(),
          ],
        },
        totalSlots,
        availableSlots: totalSlots,
        baseRate: rand(20, 60),
        evSlots,
        dynamicPricingEnabled: true,
        peakPricingEnabled: true,
        peakHours: [
          { start: 8, end: 11, multiplier: 1.3 },
          { start: 17, end: 21, multiplier: 1.5 },
        ],
      });

      /* 🔹 Create slots */
      const slots = [];

      for (let i = 1; i <= bikeSlots; i++)
        slots.push({
          location: location._id,
          slotNumber: `B${i}`,
          slotType: "BIKE",
        });

      for (let i = 1; i <= scooterSlots; i++)
        slots.push({
          location: location._id,
          slotNumber: `S${i}`,
          slotType: "BIKE",
        });

      for (let i = 1; i <= carSlots; i++)
        slots.push({
          location: location._id,
          slotNumber: `C${i}`,
          slotType: "CAR",
        });

      for (let i = 1; i <= evSlots; i++)
        slots.push({
          location: location._id,
          slotNumber: `EV${i}`,
          slotType: "EV",
        });

      await ParkingSlot.insertMany(slots);

      locationCount++;
      if (locationCount % 50 === 0) {
        console.log(`✅ Seeded ${locationCount} locations`);
      }
    }
  }

  console.log(`🎉 DONE: ${locationCount} parking locations seeded`);
  process.exit(0);
}

/* ============================
   RUN
============================ */
seed();
