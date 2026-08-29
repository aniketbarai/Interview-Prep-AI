import axiosInstance from "../utils/axiosInstance";

// Phase 1 foundation: additive placeholder for future calls.

export const leaderboardServices = {
  // no-op placeholders
  getSeasons: () => axiosInstance.get("/api/leaderboards/seasons"),
};

