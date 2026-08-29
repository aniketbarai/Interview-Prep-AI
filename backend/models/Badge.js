const mongoose = require("mongoose");

// Additive model: defines badge visuals + identity. Unlock stored in UserAchievement.

const badgeSchema = new mongoose.Schema(
  {
    badgeKey: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },

    // UI metadata only; actual unlock criteria uses Achievement model.
    art: {
      type: {
        variant: { type: String, default: "icon" },
        iconKey: { type: String, default: null },
        gradient: { type: String, default: null },
      },
      default: {},
    },

    rarity: {
      type: String,
      enum: ["common", "rare", "epic", "legendary"],
      default: "common",
      index: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Badge", badgeSchema);

