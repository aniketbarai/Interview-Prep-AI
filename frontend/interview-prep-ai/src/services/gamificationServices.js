import axiosInstance from "../utils/axiosInstance";

// Phase 1 foundation: additive placeholder for future calls.

export const gamificationServices = {
  // no-op placeholders
  getProgress: () => axiosInstance.get("/api/gamification/progress"),
};

