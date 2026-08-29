const mongoose = require("mongoose");

// Additive model: defines seasonal leaderboard configuration.

const leaderboardSchema = new mongoose.Schema(
  {
    seasonId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },

    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },

    scoringModelVersion: { type: String, default: "v1" },

    // Which metric ranks the leaderboard (overall coach score, XP, etc.)
    rankMetric: {
      type: String,
      enum: ["COACH_OVERALL", "XP", "COMPOSITE"],
      default: "COACH_OVERALL",
      index: true,
    },

    active: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Leaderboard", leaderboardSchema);

