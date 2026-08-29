const mongoose = require("mongoose");

// Additive model: defines reward configuration options (coins/xp/chest contents)
// Chest system may reference these rules later.

const rewardSchema = new mongoose.Schema(
  {
    rewardKey: { type: String, required: true, unique: true, index: true },

    rewardType: {
      type: String,
      enum: ["XP", "COINS", "CHEST", "TITLE"],
      required: true,
    },

    xp: { type: Number, default: 0 },
    coins: { type: Number, default: 0 },

    // If chest-based, define chest contents rules.
    chestRule: { type: Object, default: {} },

    // Used for display only
    display: { type: Object, default: {} },

    active: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Reward", rewardSchema);

