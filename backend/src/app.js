const express = require("express");
const cors = require("cors");

const app = express();

/* =======================
   CORS CONFIGURATION
======================= */
app.use(
  cors({
    origin: [
      "http://localhost:8080", // frontend
      "http://localhost:5173", // vite (optional)
    ],
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

/* =======================
   BODY PARSERS
======================= */
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* =======================
   ROUTES
======================= */
const authRoutes = require("./routes/auth.routes");
const parkingRoutes = require("./routes/parking.routes");
const slotRoutes = require("./routes/slot.routes");
const analyticsRoutes = require("./routes/analytics.routes");
const paymentRoutes = require("./routes/payment.routes");
const sessionRoutes = require("./routes/session.routes");

app.use("/api/auth", authRoutes);
app.use("/api/parking", parkingRoutes);
app.use("/api/slots", slotRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/sessions", sessionRoutes);


module.exports = app;
