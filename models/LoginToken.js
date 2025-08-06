// models/LoginToken.js
const mongoose = require("mongoose");

const loginTokenSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  token: {
    type: String,
    required: true,
  },
  mobile: {
    type: String,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: '7d', // Token will auto-delete after 7 days
  },
});

module.exports = mongoose.model("LoginToken", loginTokenSchema);
