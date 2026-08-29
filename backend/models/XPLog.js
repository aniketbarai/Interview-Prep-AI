const mongoose = require("mongoose");

// Additive model: append-only XP history for audit + UI charts.
// No integration yet.

const xpLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },

    // Event source (e.g., session_created, mission_claimed, coach_scored)
    sourceType: { type: String, required: true, index: true },
    sourceId: { type: String, default: "" },

    xpDelta: { type: Number, required: true },
    coinsDelta: { type: Number, default: 0 },

    // Correlation for debugging/trace
    correlationId: { type: String, default: null },

    metadata: { type: Object, default: {} },
  },
  { timestamps: true }
);

xpLogSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model("XPLog", xpLogSchema);

