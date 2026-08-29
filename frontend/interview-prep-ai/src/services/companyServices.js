import axiosInstance from "../utils/axiosInstance";

// Phase 1 foundation: additive placeholder for future calls.

export const companyServices = {
  // no-op placeholders
  getUnlocks: () => axiosInstance.get("/api/gamification/company-unlocks"),
};

