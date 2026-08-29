import axiosInstance from "../utils/axiosInstance";

// Phase 1 foundation: additive placeholder for future calls.

export const rewardServices = {
  // no-op placeholders
  getChests: () => axiosInstance.get("/api/rewards/chests"),
};

