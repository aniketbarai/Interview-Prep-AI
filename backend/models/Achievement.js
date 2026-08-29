const mongoose = require("mongoose");

// Additive model: defines badge/achievement criteria and reward metadata
// No integration yet.

const achievementSchema = new mongoose.Schema(
  {
    achievementKey: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },

    // Criteria is stored as a flexible schema/config.
    // Example: { type: 'event_threshold', eventType: 'PIN_TOGGLED', threshold: 10 }
    criteria: { type: Object, required: true, default: {} },

    rarity: {
      type: String,
      enum: ["common", "rare", "epic", "legendary"],
      default: "common",
      index: true,
    },

    badgeKey: { type: String, default: null },
    titleKey: { type: String, default: null },

    rewardPlan: {
      xp: { type: Number, default: 0 },
      coins: { type: Number, default: 0 },
      chestChance: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Achievement", achievementSchema);

