import axiosInstance from "../utils/axiosInstance";
import { API_PATHS } from "../utils/apiPaths";

let firebaseAuthSingleton;

const getFirebaseAuth = async () => {
  if (firebaseAuthSingleton) {
    return firebaseAuthSingleton;
  }

  const [{ initializeApp }, { getAuth, GoogleAuthProvider, signInWithPopup }] = await Promise.all([
    import("firebase/app"),
    import("firebase/auth"),
  ]);

  const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  };

  // Fail early with a clear message instead of a cryptic Firebase error later.
  const envVarNames = {
    apiKey: "VITE_FIREBASE_API_KEY",
    authDomain: "VITE_FIREBASE_AUTH_DOMAIN",
    projectId: "VITE_FIREBASE_PROJECT_ID",
    appId: "VITE_FIREBASE_APP_ID",
  };
  const missing = Object.entries(firebaseConfig)
    .filter(([, value]) => !value)
    .map(([key]) => envVarNames[key]);

  if (missing.length > 0) {
    const error = new Error(
      `Firebase config is incomplete (missing: ${missing.join(", ")}). ` +
        "Set the VITE_FIREBASE_* variables in frontend/interview-prep-ai/.env (and in your host's environment for deployed builds)."
    );
    error.code = "auth/configuration-not-found";
    throw error;
  }

  const app = initializeApp(firebaseConfig, "intervyo-prep");
  const auth = getAuth(app);
  const googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: "select_account" });

  firebaseAuthSingleton = { auth, googleProvider, signInWithPopup };
  return firebaseAuthSingleton;
};

export const signInWithGoogle = async () => {
  try {
    const { auth, googleProvider, signInWithPopup } = await getFirebaseAuth();
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;
    const token = await user.getIdToken();

    const response = await axiosInstance.post(API_PATHS.AUTH.GOOGLE, {
      token,
    });

    const userData = response.data;
    if (userData?.token) {
      localStorage.setItem("token", userData.token);
    }

    return userData;
  } catch (error) {
    throw error;
  }
};
