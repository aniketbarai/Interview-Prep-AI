const mongoose = require("mongoose");

// Optional additive convenience model for future dashboards.
// Not requested in tasks list; we should avoid unnecessary models.
// This file exists only if you choose to use daily aggregation later.

const xpLogDailySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    dateKey: { type: String, required: true, index: true }, // YYYY-MM-DD in user timezone

    xpDelta: { type: Number, default: 0 },
    coinsDelta: { type: Number, default: 0 },

    metadata: { type: Object, default: {} },
  },
  { timestamps: true }
);

xpLogDailySchema.index({ user: 1, dateKey: 1 }, { unique: true });

module.exports = mongoose.model("XPLogDaily", xpLogDailySchema);

