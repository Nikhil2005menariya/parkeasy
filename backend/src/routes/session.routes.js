const express = require("express");
const router = express.Router();

const auth = require("../middlewares/auth.middleware");
const { getMySessions } = require("../controllers/session.controller");

router.get("/my", auth, getMySessions);

module.exports = router;
