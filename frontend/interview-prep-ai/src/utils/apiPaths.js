// Prefer an explicit override. In local dev, default to the local backend;
// otherwise use the deployed API. (Logged to the console at startup — see
// utils/networkDiagnostics.js.)
const isLocalHost =
  typeof window !== "undefined" &&
  ["localhost", "127.0.0.1"].includes(window.location.hostname);

export const BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (isLocalHost
    ? "http://localhost:5000"
    : "https://intervyoprep.onrender.com");

export const API_PATHS = {
  AUTH: {
    REGISTER: "/api/auth/register", // Signup
    LOGIN: "/api/auth/login", // Authenticate user & return JWT token
    GOOGLE: "/api/auth/google", // Firebase Google ID token exchange
    GET_PROFILE: "/api/auth/profile", // Get logged-in user details
    UPDATE_PROFILE: "/api/auth/profile", // PATCH — update the signed-in user's name
  },

  IMAGE: {
    UPLOAD_IMAGE: "/api/auth/upload-image", // Upload profile picture
  },

  AI: {
    GENERATE_QUESTIONS: "/api/ai/generate-questions", 
    // Generate interview questions and answers using Gemini

    GENERATE_EXPLANATION: "/api/ai/generate-explanation", 
    // Generate concept explanation using Gemini
  },

  SESSION: {
    CREATE: "/api/sessions/create", 
    // Create a new interview session with questions

    GET_ALL: "/api/sessions/my-sessions", 
    // Get all user sessions

    GET_ONE: (id) => `/api/sessions/${id}`, 
    // Get session details with questions

    DELETE: (id) => `/api/sessions/${id}`, 
    // Delete a session
  },

  QUESTION: {
    ADD_TO_SESSION: "/api/questions/add", 
    // Add more questions to a session

    PIN: (id) => `/api/questions/${id}/pin`, 
    // Pin or Unpin a question

    UPDATE_NOTE: (id) => `/api/questions/${id}/note`, 
    // Update/Add a note to a question
  },
};