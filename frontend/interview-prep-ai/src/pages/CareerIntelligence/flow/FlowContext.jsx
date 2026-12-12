import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import { CAREER_FLOW_API } from "../../../services/careerIntelligenceServices";
import { FLOW_STEPS } from "./flowUi";

// Shared state for the 5-step guided flow.
//
// The flow is an *optional* layer: if the backend flow endpoints are
// unreachable (older deployment, offline sandbox) the pages still work as
// standalone tools — `flow` simply stays null and steps save less state.

export const FlowContext = createContext(null);

const LAST_FLOW_KEY = "careerFlowId";

export const FlowProvider = ({ children }) => {
  const navigate = useNavigate();
  const [flow, setFlow] = useState(null);
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [flowApiAvailable, setFlowApiAvailable] = useState(true);
  const [error, setError] = useState("");

  const flowId = flow?._id || null;
  const completedSteps = flow?.completedSteps || [];
  const currentStep = flow?.currentStep || 1;

  const stepStatus = useCallback(
    (stepId) => {
      if (completedSteps.includes(stepId)) return "done";
      if (currentStep === stepId) return "active";
      return "locked";
    },
    [completedSteps, currentStep]
  );

  // Load the most relevant flow on mount (last opened → active → latest).
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const storedId = localStorage.getItem(LAST_FLOW_KEY);
        if (storedId) {
          try {
            const res = await CAREER_FLOW_API.getFlow(storedId);
            if (mounted && res.data?.flow) {
              setFlow(res.data.flow);
              setResume(res.data.resume || null);
              setLoading(false);
              return;
            }
          } catch (err) {
            if (err?.response?.status === 404) localStorage.removeItem(LAST_FLOW_KEY);
            else if (!err?.response) throw err;
          }
        }
        const listRes = await CAREER_FLOW_API.listFlows();
        if (!mounted) return;
        const candidate = listRes.data?.active || listRes.data?.items?.[0] || null;
        if (candidate) {
          const res = await CAREER_FLOW_API.getFlow(candidate._id);
          if (!mounted) return;
          setFlow(res.data.flow);
          setResume(res.data.resume || null);
          localStorage.setItem(LAST_FLOW_KEY, candidate._id);
        }
      } catch (err) {
        if (!mounted) return;
        // No response ⇒ the flow API isn't deployed here. Degrade gracefully.
        if (!err?.response) {
          setFlowApiAvailable(false);
        } else if (err.response.status !== 401) {
          setError(err.response?.data?.message || "Could not load your career flow.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const persistFlow = useCallback((nextFlow) => {
    if (!nextFlow) return;
    setFlow(nextFlow);
    if (nextFlow._id) localStorage.setItem(LAST_FLOW_KEY, nextFlow._id);
  }, []);

  // Step 1 returns { flow, resume } and replaces any previous in-progress flow.
  const startWithResume = useCallback(
    (data) => {
      persistFlow(data.flow);
      setResume(data.resume || null);
      return data.flow;
    },
    [persistFlow]
  );

  const refreshFlow = useCallback(
    async (id = flowId) => {
      if (!id) return null;
      try {
        const res = await CAREER_FLOW_API.getFlow(id);
        persistFlow(res.data.flow);
        setResume(res.data.resume || null);
        return res.data.flow;
      } catch {
        return null;
      }
    },
    [flowId, persistFlow]
  );

  // Create an empty flow lazily (used by step 2 when the user skipped step 1).
  const ensureFlow = useCallback(async () => {
    if (flowId) return flowId;
    try {
      const res = await CAREER_FLOW_API.createFlow({});
      persistFlow(res.data.flow);
      return res.data.flow._id;
    } catch (err) {
      if (!err?.response) setFlowApiAvailable(false);
      toast.error("Could not start a new career flow.");
      return null;
    }
  }, [flowId, persistFlow]);

  const goToStep = useCallback(
    (stepId) => {
      const step = FLOW_STEPS.find((s) => s.id === stepId) || FLOW_STEPS[0];
      navigate(step.path);
    },
    [navigate]
  );

  const resetFlow = useCallback(() => {
    localStorage.removeItem(LAST_FLOW_KEY);
    setFlow(null);
    setResume(null);
  }, []);

  const maxReachableStep = useMemo(() => {
    if (!flow) return 1;
    const done = [...completedSteps].sort((a, b) => a - b);
    let reachable = 1;
    for (const step of done) {
      if (step <= reachable) reachable = step + 1;
    }
    return Math.min(5, Math.max(reachable, currentStep));
  }, [flow, completedSteps, currentStep]);

  const value = useMemo(
    () => ({
      flow,
      flowId,
      resume,
      loading,
      error,
      flowApiAvailable,
      completedSteps,
      currentStep,
      maxReachableStep,
      stepStatus,
      setFlow: persistFlow,
      setResume,
      startWithResume,
      refreshFlow,
      ensureFlow,
      goToStep,
      resetFlow,
    }),
    [
      flow,
      flowId,
      resume,
      loading,
      error,
      flowApiAvailable,
      completedSteps,
      currentStep,
      maxReachableStep,
      stepStatus,
      persistFlow,
      startWithResume,
      refreshFlow,
      ensureFlow,
      goToStep,
      resetFlow,
    ]
  );

  return <FlowContext.Provider value={value}>{children}</FlowContext.Provider>;
};

export const useFlow = () => {
  const ctx = useContext(FlowContext);
  if (!ctx) throw new Error("useFlow must be used inside <FlowProvider>");
  return ctx;
};

// Helper: pull an axios error message with a sensible fallback.
export const apiError = (err, fallback = "Something went wrong. Please try again.") =>
  err?.response?.data?.message || (err?.code === "ECONNABORTED" ? "The request timed out — please retry." : fallback);
