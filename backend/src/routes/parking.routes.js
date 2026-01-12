const express = require("express");
const router = express.Router();

const authMiddleware = require("../middlewares/auth.middleware");
const roleMiddleware = require("../middlewares/role.middleware");
const {
  createParkingLocation,
  getNearbyParking,
} = require("../controllers/parking.controller");

/* ADMIN ONLY */
router.post(
  "/",
  authMiddleware,
  roleMiddleware("ADMIN"),
  createParkingLocation
);

/* USER */
router.get("/nearby", authMiddleware, getNearbyParking);

module.exports = router;
