const mongoose = require("mongoose");

// Additive model: stores per-user mission state.

const userMissionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },

    // We intentionally reference by missionKey string to avoid tight coupling.
    // The mission definition is stored in DailyMission for now.
    missionKey: { type: String, required: true, index: true },

    status: {
      type: String,
      enum: ["ACTIVE", "COMPLETED", "CLAIMED", "EXPIRED"],
      default: "ACTIVE",
      index: true,
    },

    assignedAt: { type: Date, default: Date.now },
    completedAt: { type: Date, default: null },
    claimedAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null },

    attemptCount: { type: Number, default: 0 },

    // Completion proof pointers (sessionId, reportId, conversationId) stored for audit later.
    completionPointers: {
      sessionId: { type: String, default: null },
      reportId: { type: String, default: null },
      conversationId: { type: String, default: null },
    },

    rewardSnapshot: {
      xpGranted: { type: Number, default: 0 },
      coinsGranted: { type: Number, default: 0 },
      chestId: { type: String, default: null },
    },

    idempotencyKey: { type: String, default: null, index: true },
  },
  { timestamps: true }
);

userMissionSchema.index({ user: 1, missionKey: 1, status: 1 });

module.exports = mongoose.model("UserMission", userMissionSchema);

