import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  LuArrowRight,
  LuBuilding2,
  LuCircleCheck,
  LuFileSearch,
  LuRoute,
  LuSparkles,
  LuTarget,
  LuTrash2,
} from "react-icons/lu";

import { CAREER_FLOW_API } from "../../../services/careerIntelligenceServices";
import { Button, EmptyPanel, FadeIn, Notice, PageHeader, Panel, Pill, ProgressBar, SectionTitle } from "./flowUi";
import { FLOW_STEPS } from "./flowUi";

const STEP_ICONS = {
  1: LuFileSearch,
  2: LuTarget,
  3: LuRoute,
  4: LuBuilding2,
  5: LuSparkles,
};

const FlowEntryPage = () => {
  const navigate = useNavigate();
  const [state, setState] = useState({ loading: true, items: [], active: null, error: "" });

  const load = () => {
    CAREER_FLOW_API.listFlows()
      .then((res) => setState({ loading: false, items: res.data.items || [], active: res.data.active || null, error: "" }))
      .catch((err) =>
        setState({
          loading: false,
          items: [],
          active: null,
          error: err?.response ? err.response.data?.message || "Could not load your flows." : "",
        })
      );
  };

  useEffect(load, []);

  const resumeFlow = (flow) => {
    localStorage.setItem("careerFlowId", flow._id);
    const nextStep = Math.min(5, Math.max(1, flow.currentStep || 1));
    navigate(FLOW_STEPS.find((s) => s.id === nextStep)?.path || FLOW_STEPS[0].path);
  };

  const removeFlow = async (flow) => {
    if (!window.confirm("Delete this career flow and its preparation plan?")) return;
    try {
      await CAREER_FLOW_API.deleteFlow(flow._id);
      toast.success("Flow deleted.");
      load();
    } catch {
      toast.error("Could not delete that flow.");
    }
  };

  // No backend support for flows at all → send users to the standalone step 1.
  const backendMissing = !state.loading && !state.error && state.items.length === 0 && !state.active;

  return (
    <FadeIn>
      <PageHeader
        step={1}
        title="Career Intelligence"
        subtitle="Five connected steps that take you from “here is my resume” to an interview-ready preparation pack. Every number is computed and explained; AI writes the narrative."
        right={
          <Button onClick={() => navigate(FLOW_STEPS[0].path)}>
            <LuSparkles /> Start a new flow
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {FLOW_STEPS.map((step) => {
          const Icon = STEP_ICONS[step.id];
          return (
            <Panel key={step.id} className="p-4">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#08A48D]/10 text-app-accent ring-1 ring-app-accent/25">
                  <Icon className="text-sm" />
                </div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-app-subtle">Step {step.id}</div>
              </div>
              <h3 className="mt-2.5 text-sm font-semibold text-app-heading">{step.label}</h3>
              <p className="mt-1 text-[11px] leading-4 text-app-muted">{step.description}</p>
            </Panel>
          );
        })}
      </div>

      <div className="mt-6">
        <SectionTitle hint="Flows you started earlier — progress is saved per step.">Your flows</SectionTitle>
      </div>

      {state.loading && (
        <div className="mt-3 space-y-2">
          {[0, 1].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-lg bg-app-surface-3" />
          ))}
        </div>
      )}

      {!state.loading && state.error && (
        <div className="mt-3">
          <Notice tone="error" title="Could not load your flows">
            {state.error}
          </Notice>
        </div>
      )}

      {!state.loading && !state.error && (backendMissing || state.items.length === 0) && (
        <div className="mt-3">
          <EmptyPanel
            title="No flows yet"
            detail="Start with your resume — it is parsed once and reused in every later step."
            action={<Button onClick={() => navigate(FLOW_STEPS[0].path)}>Upload my resume</Button>}
          />
        </div>
      )}

      {!state.loading && state.items.length > 0 && (
        <div className="mt-3 space-y-2">
          {state.items.map((flow) => {
            const done = (flow.completedSteps || []).length;
            const status = flow.status === "completed" ? "Completed" : flow.status === "archived" ? "Archived" : "In progress";
            return (
              <Panel key={flow._id} className="flex flex-wrap items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-sm font-semibold text-app-heading">
                      {flow.jd?.jobTitle || flow.title || "Career flow"}
                      {flow.jd?.companyName ? <span className="font-normal text-app-muted"> @ {flow.jd.companyName}</span> : null}
                    </h3>
                    <Pill tone={flow.status === "completed" ? "green" : flow.status === "archived" ? "slate" : "teal"}>{status}</Pill>
                    <Pill>{done}/5 steps</Pill>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-app-muted">
                    <span>
                      Last activity{" "}
                      {flow.lastActivityAt ? new Date(flow.lastActivityAt).toLocaleDateString() : "—"}
                    </span>
                    {typeof flow.gapAnalysis?.readiness === "number" && <span>· Readiness {flow.gapAnalysis.readiness}%</span>}
                    {typeof flow.preparation?.completionPercentage === "number" && (
                      <span>· Plan {flow.preparation.completionPercentage}% done</span>
                    )}
                  </div>
                  <ProgressBar value={(done / 5) * 100} className="mt-2 h-1.5 max-w-md" />
                </div>
                <div className="flex items-center gap-2">
                  {flow.status === "completed" ? (
                    <Pill tone="green">
                      <LuCircleCheck className="text-[11px]" /> Ready
                    </Pill>
                  ) : null}
                  <Button variant="secondary" onClick={() => removeFlow(flow)} title="Delete flow">
                    <LuTrash2 />
                  </Button>
                  <Button onClick={() => resumeFlow(flow)}>
                    Continue <LuArrowRight />
                  </Button>
                </div>
              </Panel>
            );
          })}
        </div>
      )}

      <div className="mt-6">
        <Notice tone="neutral" title="How the numbers work">
          Skills, gaps, tenure and ATS checks are deterministic and unit-tested (a resume mention is exposure, not
          mastery). AI only adds explanations, learning resources and questions — with template fallbacks, so the flow
          always completes even if the model is unavailable.
        </Notice>
      </div>
    </FadeIn>
  );
};

export default FlowEntryPage;
