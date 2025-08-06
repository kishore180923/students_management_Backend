const User = require("../models/User");
const LoginToken = require("../models/LoginToken"); // ✅ Import LoginToken model
const { hashPassword, comparePassword } = require("../utils/hashPassword");
const jwt = require("jsonwebtoken");

// 🔐 JWT Token generator
const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, mobile: user.mobile },
    process.env.JWT_SECRET_KEY,
    { expiresIn: "7d" }
  );
};

// ✅ Register Controller
exports.registerUser = async (req, res) => {
  try {
    const { firstName, lastName, email, mobile, gender, password } = req.body;

    if (!firstName || !lastName || !email || !mobile || !gender || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const existing = await User.findOne({ mobile });
    if (existing) {
      return res.status(400).json({ message: "Mobile already registered" });
    }

    const hashedPassword = await hashPassword(password);
    const newUser = await User.create({
      firstName,
      lastName,
      email,
      mobile,
      gender,
      password: hashedPassword,
    });

    res.status(201).json({ message: "User Registered Successfully!" });
  } catch (err) {
    res.status(500).json({ message: "Server Error", error: err.message });
  }
};

// ✅ Login Controller
exports.loginUser = async (req, res) => {
  try {
    const { mobile, password } = req.body;

    if (!mobile || !password) {
      return res.status(400).json({
        success: false,
        message: "Mobile and password are required",
      });
    }

    // 🔍 Check if user exists
    const user = await User.findOne({ mobile }).select("+password");
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Mobile number not registered",
      });
    }

    // 🔑 Compare password
    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    // ✅ Generate and store token
    const token = generateToken(user);

    await LoginToken.create({
      userId: user._id,
      token,
      mobile: user.mobile,
    });

    // Remove password before sending user object
    const userWithoutPassword = user.toObject();
    delete userWithoutPassword.password;

    res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: userWithoutPassword,
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: err.message,
    });
  }
};
