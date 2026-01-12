const express = require("express");
const router = express.Router();
const auth = require("../middlewares/auth.middleware");
const role = require("../middlewares/role.middleware");

const {
  locationUtilization,
  demandByHour,
  heatmap,
} = require("../controllers/analytics.controller");

router.get("/utilization/:locationId", auth, role("ADMIN"), locationUtilization);
router.get("/demand/hour/:locationId", auth, role("ADMIN"), demandByHour);
router.get("/heatmap",heatmap);

module.exports = router;
