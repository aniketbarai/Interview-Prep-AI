const mongoose = require("mongoose");

// Additive model: stores which achievements a user has unlocked.

const userAchievementSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    achievement: { type: mongoose.Schema.Types.ObjectId, ref: "Achievement", required: true, index: true },

    unlockedAt: { type: Date, default: Date.now, index: true },
    sourceEventIds: { type: [String], default: [] },

    metadata: { type: Object, default: {} },
  },
  { timestamps: true }
);

// One unlocked achievement per user
userAchievementSchema.index({ user: 1, achievement: 1 }, { unique: true });

module.exports = mongoose.model("UserAchievement", userAchievementSchema);

