const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const User = require("../models/User");
const Otp = require("../models/Otp");
const { generateOTP, hashOTP } = require("../utils/otp");

/**
 * SEND OTP — SIGNUP ONLY
 */
exports.sendOtp = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const otp = generateOTP();
    const otpHash = hashOTP(otp);

    await Otp.deleteMany({ email });

    await Otp.create({
      email,
      otpHash,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });

    // DEV MODE (email integration later)
    console.log(`DEV OTP for ${email}: ${otp}`);

    res.json({ message: "OTP sent for signup" });
  } catch (err) {
    res.status(500).json({ message: "Failed to send OTP" });
  }
};

/**
 * VERIFY OTP + CREATE ACCOUNT
 */
exports.verifyOtpAndSignup = async (req, res) => {
  try {
    const { email, otp, password, role } = req.body;

    if (!email || !otp || !password) {
      return res.status(400).json({ message: "Missing fields" });
    }

    const record = await Otp.findOne({ email });

    if (!record || record.expiresAt < new Date()) {
      return res.status(400).json({ message: "OTP expired" });
    }

    if (hashOTP(otp) !== record.otpHash) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    let user = await User.findOne({ email });

    if (!user) {
      user = await User.create({
        email,
        password: hashedPassword,
        role: role === "ADMIN" ? "ADMIN" : "USER",
        isVerified: true,
      });
    }

    await Otp.deleteMany({ email });

    res.json({ message: "Signup successful" });
  } catch (err) {
    res.status(500).json({ message: "Signup failed" });
  }
};

/**
 * LOGIN WITH PASSWORD
 */
exports.loginWithPassword = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Missing credentials" });
    }

    const user = await User.findOne({ email }).select("+password");

    if (!user || !user.isVerified) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      role: user.role,
    });
  } catch (err) {
    res.status(500).json({ message: "Login failed" });
  }
};
