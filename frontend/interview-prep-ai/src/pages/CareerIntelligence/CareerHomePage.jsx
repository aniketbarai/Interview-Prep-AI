import React from "react";
import { useNavigate } from "react-router-dom";
import {
  LuArrowRight,
  LuBuilding2,
  LuClock,
  LuFileSearch,
  LuLandmark,
  LuRoute,
  LuSparkles,
  LuTarget,
  LuTrendingUp,
} from "react-icons/lu";

import { FadeIn, Panel, Pill } from "./flow/flowUi";

// Landing page for /career-intelligence.
// Primary path = the guided 5-step flow; secondary = the deep-dive modules that
// already existed (and still hold their own saved analyses).

const steps = [
  {
    id: 1,
    title: "Current Skill Analyzer",
    detail:
      "Upload your resume once. Deterministic parsing extracts skills with evidence, tenure from date ranges and ATS hygiene — then you can correct anything.",
    outcome: "Resume profile, skill evidence, ATS score",
    icon: LuFileSearch,
    path: "/career-intelligence/start/skills",
  },
  {
    id: 2,
    title: "JD Decoder",
    detail:
      "Paste, upload or import the job description. Requirements are split into explicit, preferred and hidden, with per-skill required proficiency.",
    outcome: "Requirements, complexity score, predicted rounds",
    icon: LuTarget,
    path: "/career-intelligence/start/jd",
  },
  {
    id: 3,
    title: "Skill Gap Radar",
    detail:
      "Every JD skill is matched against your resume evidence. Gaps, importance, readiness and learning priority are all computed and explained.",
    outcome: "Skill-by-skill gaps, readiness %, learning plan",
    icon: LuRoute,
    path: "/career-intelligence/start/gap",
  },
  {
    id: 4,
    title: "Company Details",
    detail:
      "Researched from the JD, your resume's online presence hints and the company's public pages — with each claim labelled by how it was sourced.",
    outcome: "Company brief, tech stack, likely rounds, sources",
    icon: LuBuilding2,
    path: "/career-intelligence/start/company-intel",
  },
  {
    id: 5,
    title: "Preparation Details",
    detail:
      "A day-by-day plan built from your real gaps, a seven-category question bank and a final-week checklist. Progress is saved as you tick tasks off.",
    outcome: "Day-by-day plan, question bank, checklist",
    icon: LuSparkles,
    path: "/career-intelligence/start/preparation",
  },
];

const deepDives = [
  {
    title: "JD Decoder (standalone)",
    detail: "Decode and compare several job descriptions side by side, with saved analysis history.",
    icon: LuTarget,
    path: "/career-intelligence/jd-decoder",
  },
  {
    title: "Skill Gap Radar (standalone)",
    detail: "Run multiple assessments against different JDs and adjust self-ratings over time.",
    icon: LuRoute,
    path: "/career-intelligence/skill-gap",
  },
  {
    title: "Company Intelligence (standalone)",
    detail: "Deep research with a 7-day cache, source list and a company question bank.",
    icon: LuLandmark,
    path: "/career-intelligence/company",
  },
  {
    title: "Preparation Roadmap (standalone)",
    detail: "Editable 7/14/30-day roadmaps you can reschedule task by task.",
    icon: LuClock,
    path: "/career-intelligence/roadmap",
  },
  {
    title: "Saved Reports",
    detail: "Every saved analysis, versioned reports and exports in one place.",
    icon: LuTrendingUp,
    path: "/career-intelligence/reports",
  },
];

const CareerHomePage = () => {
  const navigate = useNavigate();

  return (
    <FadeIn className="space-y-6">
      <Panel accent className="p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-2xl">
            <Pill tone="teal">
              <LuSparkles className="text-[11px]" /> Guided flow
            </Pill>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight text-app-heading sm:text-3xl">
              Resume in, interview-ready plan out
            </h1>
            <p className="mt-2 text-sm leading-6 text-app-muted-strong">
              Five connected steps. Upload your resume once, then decode the job description you are targeting and let
              the suite compute your real gaps, research the company and build a preparation plan around the time you
              actually have.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate("/career-intelligence/start")}
                className="inline-flex h-10 items-center gap-2 rounded-md bg-[#08A48D] px-5 text-sm font-medium text-white transition-colors hover:bg-[#068270]"
              >
                Start with my resume <LuArrowRight />
              </button>
              <button
                type="button"
                onClick={() => navigate("/career-intelligence/start/skills")}
                className="inline-flex h-10 items-center gap-2 rounded-md border border-app-line bg-app-surface px-5 text-sm font-medium text-app-body transition-colors hover:border-[#08A48D]/40 hover:text-app-accent"
              >
                Continue a saved flow
              </button>
            </div>
          </div>
          <div className="rounded-lg border border-app-line-soft bg-app-surface-2 px-4 py-3 text-xs leading-5 text-app-muted-strong">
            <div className="font-semibold text-app-body-strong">Accuracy first</div>
            <p className="mt-1 max-w-xs">
              Skills, gaps, tenure and ATS checks are computed deterministically and unit-tested. AI writes the
              explanations — never the scores.
            </p>
          </div>
        </div>
      </Panel>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {steps.map((step) => {
          const Icon = step.icon;
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => navigate(step.path)}
              className="group flex h-full flex-col rounded-lg border border-app-line bg-app-surface p-4 text-left shadow-sm transition-colors hover:border-[#08A48D]/40 hover:bg-[#08A48D]/[0.03]"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#08A48D]/10 text-app-accent ring-1 ring-app-accent/25">
                  <Icon className="text-sm" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-app-subtle">Step {step.id}</span>
              </div>
              <h3 className="mt-2.5 text-sm font-semibold text-app-heading">{step.title}</h3>
              <p className="mt-1 flex-1 text-[11px] leading-4 text-app-muted">{step.detail}</p>
              <div className="mt-2 flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide text-app-accent">
                {step.outcome} <LuArrowRight className="opacity-0 transition-opacity group-hover:opacity-100" />
              </div>
            </button>
          );
        })}
      </div>

      <div>
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-semibold text-app-heading">Deep-dive modules</h2>
          <span className="text-[11px] text-app-muted">Already have saved work here? It is still available.</span>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {deepDives.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                className="flex items-start gap-3 rounded-lg border border-app-line bg-app-surface p-3.5 text-left transition-colors hover:border-[#08A48D]/40"
              >
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-app-surface-3 text-app-muted-strong">
                  <Icon className="text-xs" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-app-body-strong">{item.title}</div>
                  <div className="mt-0.5 text-[11px] leading-4 text-app-muted">{item.detail}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </FadeIn>
  );
};

export default CareerHomePage;
