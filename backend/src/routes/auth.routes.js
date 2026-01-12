const express = require("express");
const router = express.Router();

const {
  sendOtp,
  verifyOtpAndSignup,
  loginWithPassword,
} = require("../controllers/auth.controller");

// Signup
router.post("/send-otp", sendOtp);
router.post("/verify-otp", verifyOtpAndSignup);

// Login
router.post("/login", loginWithPassword);

module.exports = router;
