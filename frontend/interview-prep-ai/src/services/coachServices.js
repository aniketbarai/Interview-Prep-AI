import axiosInstance from "../utils/axiosInstance";

// Phase 1 foundation: additive placeholder for future calls.

export const coachServices = {
  // no-op placeholders
  score: (payload) => axiosInstance.post("/api/coach/score", payload),
};

