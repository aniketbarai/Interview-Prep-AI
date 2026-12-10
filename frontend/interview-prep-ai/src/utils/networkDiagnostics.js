import { BASE_URL } from "./apiPaths";

// Logs the effective API base URL once so "which backend am I talking to?"
// is never a guess when debugging auth/network failures.
if (typeof window !== "undefined" && !window.__apiBaseLogged) {
  window.__apiBaseLogged = true;
  console.info(`[IntervyoPrep] API base URL: ${BASE_URL}`);
}

export const HEALTH_URL = `${BASE_URL}/api/auth/health`;

// Probe the backend to find out WHY a request failed at the network level.
//  - cors fetch succeeds            -> backend reachable AND CORS allows this origin
//  - cors fetch fails, no-cors
//    fetch succeeds (opaque)        -> server responded, but this origin is blocked (CORS)
//                                      or the server returned an error page (e.g. 503)
//  - both fail                      -> backend not reachable at all (down / sleeping / wrong URL)
export const probeBackend = async () => {
  try {
    const res = await fetch(HEALTH_URL, { mode: "cors", cache: "no-store" });
    return { reachable: true, corsAllowed: res.ok, status: res.status };
  } catch {
    // cors-mode failed: distinguish "blocked by CORS / error page" from "host unreachable"
    try {
      await fetch(HEALTH_URL, { mode: "no-cors", cache: "no-store" });
      return { reachable: true, corsAllowed: false, status: "opaque" };
    } catch {
      return { reachable: false, corsAllowed: false, status: null };
    }
  }
};

// Human-readable, actionable message for network-level request failures
// (axios error with a request but no response).
export const describeNetworkError = async (error) => {
  const target = BASE_URL;

  const isTimeout =
    error?.code === "ECONNABORTED" ||
    /timeout/i.test(error?.message || "");

  if (isTimeout) {
    return (
      `Request to ${target} timed out. If the backend is on a free host ` +
      "(e.g. Render free tier) it may be waking up from sleep — wait a minute and try again."
    );
  }

  const probe = await probeBackend();

  if (probe.reachable && probe.corsAllowed) {
    return (
      `Backend at ${target} is reachable and healthy (health check ${probe.status}), ` +
      "so the failure is unexpected — check the browser Network tab and console for details."
    );
  }

  if (probe.reachable && !probe.corsAllowed) {
    return (
      `Backend at ${target} responded but blocked this page (origin ` +
      `${window.location.origin}) — a CORS / server error problem. ` +
      "On the backend, set FRONTEND_URL to include this origin (comma-separated), " +
      "and make sure the service is running the latest code from main. " +
      "Also check the backend logs for a503/crash-loop."
    );
  }

  return (
    `Backend at ${target} is not responding (down, sleeping, or wrong URL). ` +
    "Check: 1) the backend service is running (Render dashboard → Logs), " +
    "2) its URL is correct (set VITE_API_BASE_URL in frontend/interview-prep-ai/.env for custom setups), " +
    "3) for local dev, start the backend with `npm run dev` in backend/."
  );
};
