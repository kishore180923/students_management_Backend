const express = require("express");
const router = express.Router();
const { registerUser, loginUser } = require("../controllers/authController");

// POST routes for signup and login
router.post("/signup", registerUser);
router.post("/login", loginUser);

module.exports = router;
