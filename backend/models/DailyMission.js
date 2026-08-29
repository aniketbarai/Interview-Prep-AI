const mongoose = require("mongoose");

// Additive model: defines daily mission cards/config.
// Actual per-user assignment/claim handled later.

const dailyMissionSchema = new mongoose.Schema(
  {
    missionKey: { type: String, required: true, unique: true, index: true },
    missionType: { type: String, enum: ["daily"], default: "daily", index: true },

    format: {
      type: String,
      enum: ["practice", "coaching", "ranked", "boss"],
      required: true,
    },

    // Skill tags drive personalization later.
    skillTags: { type: [String], default: [] },

    difficulty: { type: String, enum: ["easy", "medium", "hard"], default: "easy", index: true },

    // Criteria config for completion evaluation later.
    completionCriteria: { type: Object, default: {} },

    rewardPlan: {
      xp: { type: Number, default: 0 },
      coins: { type: Number, default: 0 },
      chestChance: { type: Number, default: 0 },
    },

    // Maps to existing product modes (additive wrapper later)
    mappedMode: {
      type: String,
      enum: [
        "InterviewPrep",
        "ResumeReviewer",
        "ProjectReviewer",
        "CareerAdvisor",
        "HRInterviewer",
        "InterviewCoach",
      ],
      required: true,
    },

    activeFrom: { type: Date, default: null },
    activeTo: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("DailyMission", dailyMissionSchema);

