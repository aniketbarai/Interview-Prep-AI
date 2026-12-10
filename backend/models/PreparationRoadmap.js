const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, default: "" },
    skill: { type: String, default: "" },
    // 'learn' | 'practice' | 'project' | 'mock' | 'review'
    type: {
      type: String,
      enum: ["learn", "practice", "project", "mock", "review"],
      default: "learn",
    },
    estimatedMinutes: { type: Number, default: 60 },
    completed: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
    notes: { type: String, default: "" },
    rescheduledFrom: { type: Number, default: null },
    userEdited: { type: Boolean, default: false },
  },
  { _id: true }
);

const daySchema = new mongoose.Schema(
  {
    day: { type: Number, required: true },
    date: { type: String, default: "" },
    focus: { type: String, default: "" },
    tasks: [taskSchema],
    progress: { type: Number, min: 0, max: 100, default: 0 },
  },
  { _id: false }
);

const preparationRoadmapSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    jobAnalysis: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "JobAnalysis",
      required: true,
      index: true,
    },
    skillAssessment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SkillAssessment",
      required: true,
    },

    duration: { type: Number, enum: [7, 14, 30], default: 7 },
    hoursPerDay: { type: Number, min: 0.5, max: 12, default: 2 },
    targetInterviewDate: { type: Date, default: null },

    days: [daySchema],
    completionPercentage: { type: Number, min: 0, max: 100, default: 0 },
    regenerateCount: { type: Number, default: 0 },

    promptVersion: { type: String, default: "" },
  },
  { timestamps: true }
);

preparationRoadmapSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model("PreparationRoadmap", preparationRoadmapSchema);
