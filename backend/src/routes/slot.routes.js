const express = require("express");
const router = express.Router();

const authMiddleware = require("../middlewares/auth.middleware");
const roleMiddleware = require("../middlewares/role.middleware");

const {
  createSlots,
  getSlotsByLocation,
  occupySlot,
  freeSlot,
} = require("../controllers/slot.controller");

/* ADMIN ONLY */
router.post(
  "/",
  authMiddleware,
  roleMiddleware("ADMIN"),
  createSlots
);

/* USER */
router.get(
  "/location/:locationId",
  authMiddleware,
  getSlotsByLocation
);

router.post(
  "/occupy/:slotId",
  authMiddleware,
  occupySlot
);

router.post(
  "/free/:slotId",
  authMiddleware,
  freeSlot
);

module.exports = router;
