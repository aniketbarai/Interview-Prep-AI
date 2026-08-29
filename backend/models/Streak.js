const mongoose = require("mongoose");

// Additive model: tracks streak state per user.
// Energy system and daily reward claim logic will integrate later.

const streakSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },

    currentStreak: { type: Number, default: 0 },
    bestStreak: { type: Number, default: 0 },

    lastClaimDate: { type: Date, default: null },

    // Optional history for UI later
    history: {
      type: [
        {
          date: { type: Date, required: true },
          claimed: { type: Boolean, default: false },
          missionKey: { type: String, default: null },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Streak", streakSchema);

