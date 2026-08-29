import axiosInstance from "../utils/axiosInstance";

// Phase 1 foundation: additive placeholder for future calls.

export const missionServices = {
  // no-op placeholders
  getDailyMission: () => axiosInstance.get("/api/missions/daily"),
};

