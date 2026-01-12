const express = require("express");
const router = express.Router();
const auth = require("../middlewares/auth.middleware");

const {
  createPaymentIntent,
  confirmPayment,
} = require("../controllers/payment.controller");

router.post("/intent", auth, createPaymentIntent);
router.post("/confirm", auth, confirmPayment);

module.exports = router;
