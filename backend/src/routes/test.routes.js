const express = require("express");
const router = express.Router();

const authMiddleware = require("../middlewares/auth.middleware");
const roleMiddleware = require("../middlewares/role.middleware");

router.get("/user", authMiddleware, (req, res) => {
  res.json({
    message: "User access granted",
    user: req.user.email,
  });
});

router.get(
  "/admin",
  authMiddleware,
  roleMiddleware("ADMIN"),
  (req, res) => {
    res.json({
      message: "Admin access granted",
      admin: req.user.email,
    });
  }
);

module.exports = router;
