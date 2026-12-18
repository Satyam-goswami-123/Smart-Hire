const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, default: "" },
    provider: { type: String, enum: ["Email", "Google"], default: "Email" },
    photoURL: { type: String, default: null },
    emailVerified: { type: Boolean, default: false },
    profileCompleted: { type: Boolean, default: false },
    planId: { type: String, enum: ["free", "pack_9", "unlimited_50"], default: "free" },
    usedCount: { type: Number, default: 0 },
    maxAnalyses: { type: Number, default: 10 }, // null for unlimited_50
    retentionDays: { type: Number, default: 15 },
    activatedAt: { type: Date, default: Date.now },
    planExpiresAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
