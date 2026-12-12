import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  LuArrowRight,
  LuCircleAlert,
  LuCircleCheck,
  LuDownload,
  LuLoaderCircle,
  LuSave,
  LuSparkles,
  LuTarget,
  LuTrendingUp,
} from "react-icons/lu";

import { CAREER_FLOW_API } from "../../../services/careerIntelligenceServices";
import {
  Button,
  Chips,
  FadeIn,
  LevelBar,
  LoadingBlock,
  Notice,
  PageHeader,
  Panel,
  Pill,
  ProgressBar,
  ReadinessRing,
  SectionTitle,
  Stat,
  Stepper,
} from "./flowUi";
import { apiError, useFlow } from "./FlowContext";
import { downloadText } from "../components/exporters";

const SourcePill = ({ skill }) => {
  if (skill.verified) return <Pill tone="green">verified</Pill>;
  if (skill.evidenceSource === "resume") return <Pill tone="teal">from resume</Pill>;
  if (skill.evidenceSource === "none") return <Pill tone="red">no evidence</Pill>;
  return <Pill>{skill.evidenceSource}</Pill>;
};

const buildMarkdown = (gap, flow) => {
  const lines = [
    `# Skill Gap Report — ${flow?.jd?.jobTitle || "Role"}${flow?.jd?.companyName ? ` @ ${flow.jd.companyName}` : ""}`,
    ``,
    `**Readiness:** ${gap.readiness}% · **Match rate:** ${gap.matchRate}% · **Coverage:** ${gap.coverage.matched}/${gap.coverage.total} skills`,
    gap.experienceFit?.explanation ? `**Experience:** ${gap.experienceFit.explanation}` : "",
    gap.educationFit?.explanation ? `**Education:** ${gap.educationFit.explanation}` : "",
    ``,
    `## Skill comparison`,
    `| Skill | Required | You | Gap | Importance | Evidence |`,
    `|---|---|---|---|---|---|`,
    ...gap.skills.map(
      (s) =>
        `| ${s.name} | ${s.requiredProficiency}/5 | ${s.currentProficiency}/5 | ${s.gap} | ${s.isCore ? "required" : "preferred"} | ${s.evidenceSource} |`
    ),
    ``,
    `## Priority gaps`,
    ...gap.skills
      .filter((s) => s.gap > 0)
      .slice(0, 10)
      .map((s) => `- **${s.name}** (gap ${s.gap}) — ${s.whatYouLack || s.note}`),
    ``,
    `## Recommended learning`,
    ...gap.skills
      .filter((s) => s.gap > 0 && s.resourcePlan?.topics?.length)
      .slice(0, 8)
      .flatMap((s) => [
        `### ${s.name} (~${s.resourcePlan.estimatedHours}h)`,
        ...s.resourcePlan.topics.map((t) => `- ${t}`),
        s.resourcePlan.miniProject ? `- **Mini-project:** ${s.resourcePlan.miniProject}` : "",
      ]),
  ];
  return lines.filter(Boolean).join("\n");
};

const SkillGapStepPage = () => {
  const navigate = useNavigate();
  const { flow, flowId, resume, completedSteps, currentStep, refreshFlow, goToStep } = useFlow();

  const [running, setRunning] = useState(false);
  const [selfOpen, setSelfOpen] = useState(false);
  const [selfDraft, setSelfDraft] = useState({});
  const [savingSelf, setSavingSelf] = useState(false);
  const [filter, setFilter] = useState("gaps"); // gaps | all | matched
  const [distance, setDistance] = useState(7);

  const gap = flow?.gapAnalysis;
  const hasResume = !!resume;
  const hasJd = !!flow?.jd?.jobAnalysis;
  const skills = gap?.skills || [];

  const runAnalysis = async () => {
    if (!hasResume) {
      toast.error("Upload your resume in Step 1 first.");
      return goToStep(1);
    }
    if (!hasJd) {
      toast.error("Decode a job description in Step 2 first.");
      return goToStep(2);
    }
    setRunning(true);
    try {
      const res = await CAREER_FLOW_API.analyzeGap(flowId, { days: distance, hoursPerDay: 2 });
      await refreshFlow(flowId);
      toast.success("Skill gaps computed — every number is explained below.");
    } catch (err) {
      toast.error(apiError(err, "Could not compute the skill gap."));
    } finally {
      setRunning(false);
    }
  };

  const saveSelf = async () => {
    if (!Object.keys(selfDraft).length) {
      toast.error("Adjust at least one slider first.");
      return;
    }
    setSavingSelf(true);
    try {
      const res = await CAREER_FLOW_API.updateSelfAssessment(flowId, selfDraft);
      await refreshFlow(flowId);
      setSelfOpen(false);
      setSelfDraft({});
      toast.success("Recalculated from your own ratings — these now count as verified.");
    } catch (err) {
      toast.error(apiError(err, "Could not save your ratings."));
    } finally {
      setSavingSelf(false);
    }
  };

  const rows = useMemo(() => {
    if (filter === "gaps") return skills.filter((s) => s.gap > 0);
    if (filter === "matched") return skills.filter((s) => s.matched);
    return skills;
  }, [skills, filter]);

  const grouped = useMemo(() => {
    const map = new Map();
    for (const skill of rows) {
      if (!map.has(skill.category)) map.set(skill.category, []);
      map.get(skill.category).push(skill);
    }
    return [...map.entries()];
  }, [rows]);

  const exportReport = () => {
    if (!gap) return;
    downloadText(
      `skill-gap-${(flow?.jd?.jobTitle || "role").replace(/\s+/g, "-").toLowerCase()}.md`,
      buildMarkdown(gap, flow)
    );
    toast.success("Skill gap report downloaded.");
  };

  const counts = useMemo(() => {
    const g = skills.filter((s) => s.gap > 0);
    return {
      gaps: g.length,
      core: g.filter((s) => s.isCore).length,
      strengths: skills.filter((s) => s.matched && s.gap === 0).length,
      missing: skills.filter((s) => !s.matched).length,
    };
  }, [skills]);

  return (
    <FadeIn>
      <PageHeader
        step={3}
        title="Skill Gap Radar"
        subtitle="Your resume is matched against the JD skill by skill. Required level, evidenced level and the gap are all computed — never guessed — and you can correct any rating yourself."
      />

      <Stepper
        currentStep={currentStep}
        completedSteps={completedSteps}
        flowId={flow?._id}
        onNavigate={(step) => goToStep(step.id)}
      />

      {(!hasResume || !hasJd) && (
        <div className="mb-4 space-y-2">
          {!hasResume && (
            <Notice tone="warn" title="Resume missing">
              Step 3 needs your resume.{" "}
              <button type="button" className="font-medium underline" onClick={() => goToStep(1)}>
                Complete Step 1
              </button>
            </Notice>
          )}
          {!hasJd && (
            <Notice tone="warn" title="Job description missing">
              Step 3 needs a decoded JD.{" "}
              <button type="button" className="font-medium underline" onClick={() => goToStep(2)}>
                Complete Step 2
              </button>
            </Notice>
          )}
        </div>
      )}

      <Panel accent className="p-6">
        <SectionTitle
          hint={
            hasResume && hasJd
              ? `${resume?.profile?.name || "Your resume"} (${resume?.profile?.skills?.length ?? 0} skills) vs ${flow?.jd?.jobTitle || "the role"} (${flow?.jd?.requiredCount ?? 0} required skills)`
              : "Complete steps 1 and 2 to run the comparison."
          }
          right={
            gap && (
              <div className="flex flex-wrap gap-1.5">
                <Button variant="secondary" onClick={exportReport}>
                  <LuDownload /> Export
                </Button>
                <Button variant="secondary" onClick={() => setSelfOpen((o) => !o)}>
                  Correct my levels
                </Button>
              </div>
            )
          }
        >
          Compare resume to JD
        </SectionTitle>

        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div>
            <span className="block text-[11px] font-medium uppercase tracking-wider text-app-muted">Days until interview</span>
            <div className="mt-1.5 flex gap-1.5">
              {[7, 14, 30].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDistance(d)}
                  className={`h-9 rounded-md border px-3 text-xs font-medium transition-colors ${
 distance === d
 ? "border-[#08A48D]/40 bg-[#08A48D]/10 text-app-accent"
                      : "border-app-line bg-app-surface text-app-muted-strong hover:border-app-line-strong"
                  }`}
                >
                  {d}d
                </button>
              ))}
            </div>
          </div>
          <Button onClick={runAnalysis} loading={running} disabled={!hasResume || !hasJd}>
            {!running && <LuSparkles />} {gap ? "Recompute gaps" : "Compute skill gaps"}
          </Button>
          {gap && (
            <Button variant="secondary" className="ml-auto" onClick={() => navigate("/career-intelligence/company-intel")}>
              Next: Company Details <LuArrowRight />
            </Button>
          )}
        </div>

        {gap && (
          <div className="mt-5 border-t border-app-line-soft pt-4">
            <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-app-muted">
              <span>Overall readiness for this role</span>
              <span className="tabular-nums">{gap.readiness}%</span>
            </div>
            <ProgressBar value={gap.readiness} className="mt-2 h-2.5" />
            <p className="mt-2 text-xs leading-5 text-app-muted-strong">{gap.summary}</p>
          </div>
        )}
      </Panel>

      {running && (
        <div className="mt-4">
          <LoadingBlock
            label="Matching your skills…"
            hint="Comparing each requirement with resume evidence, computing gaps and drafting learning resources for the priority gaps."
            rows={6}
          />
        </div>
      )}

      {!running && !gap && hasResume && hasJd && (
        <div className="mt-4">
          <Notice tone="neutral" title="Nothing is assumed">
            A skill listed on your resume counts as exposure, not mastery. Percentage weights are importance × coverage, so
            a missing <em>required</em> skill hurts more than a missing <em>preferred</em> one.
          </Notice>
        </div>
      )}

      {!running && gap && (
        <div className="mt-4 space-y-4">
          {!gap.aiEnriched && (
            <Notice tone="warn" title="Numbers are final — learning tips are rule-based">
              The AI enrichment step was unavailable, so per-skill learning resources use the deterministic template. All
              scores, gaps and readiness values are unaffected.
            </Notice>
          )}

          <div className="grid gap-4 lg:grid-cols-4">
            <Panel className="p-5 lg:col-span-2">
              <ReadinessRing value={gap.readiness} caption={gap.summary} />
              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-app-line-soft pt-3">
                <div className="text-xs">
                  <span className="block text-[10px] uppercase tracking-wider text-app-muted">Match rate</span>
                  <span className="font-semibold text-app-heading">{gap.matchRate}%</span>
                  <span className="text-app-subtle"> of {gap.coverage.total} skills</span>
                </div>
                <div className="text-xs">
                  <span className="block text-[10px] uppercase tracking-wider text-app-muted">Core coverage</span>
                  <span className="font-semibold text-app-heading">
                    {gap.coverage.requiredMatched}/{gap.coverage.requiredTotal}
                  </span>
                  <span className="text-app-subtle"> required met</span>
                </div>
              </div>
            </Panel>

            <Stat label="Gaps to close" value={counts.gaps} sub={`${counts.core} core · ${counts.gaps - counts.core} preferred`} tone="red" />
            <Stat label="Strengths" value={counts.strengths} sub="Already at required level" tone="green" />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Panel className="p-4">
              <div className="flex items-center gap-2">
                <LuCircleAlert className="text-rose-500" />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-app-muted-strong">Must learn (core gaps)</span>
              </div>
              <div className="mt-2">
                <Chips items={gap.mustLearn || []} tone="red" />
              </div>
              <p className="mt-2 text-[11px] leading-4 text-app-muted">
                {gap.experienceFit?.explanation || "Experience requirement evaluated from the JD."}
              </p>
            </Panel>
            <Panel className="p-4">
              <div className="flex items-center gap-2">
                <LuCircleCheck className="text-emerald-500" />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-app-muted-strong">Strengths to lead with</span>
              </div>
              <div className="mt-2">
                <Chips items={gap.strengths || []} tone="green" />
              </div>
              <p className="mt-2 text-[11px] leading-4 text-app-muted">
                {gap.educationFit?.explanation || "Education requirement evaluated from the JD."}
              </p>
            </Panel>
          </div>

          {/* Self-assessment editor */}
          {selfOpen && (
            <Panel className="p-5">
              <SectionTitle hint="0 = unknown, 3 = intermediate, 5 = expert. Your ratings override the resume estimate and count as verified.">
                Correct your proficiency
              </SectionTitle>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {skills.map((skill) => (
                  <div key={skill.name} className="rounded-md border border-app-line bg-app-surface-2 px-3 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-medium text-app-body">{skill.name}</span>
                      <span className="shrink-0 tabular-nums text-[11px] text-app-accent">
                        {(selfDraft[skill.name] ?? skill.currentProficiency)}/5
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="5"
                      step="1"
                      value={selfDraft[skill.name] ?? skill.currentProficiency}
                      onChange={(e) => setSelfDraft((d) => ({ ...d, [skill.name]: Number(e.target.value) }))}
                      className="mt-1.5 w-full accent-[#08A48D]"
                    />
                    <div className="mt-0.5 text-[10px] text-app-subtle">Required {skill.requiredProficiency}/5</div>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex gap-2">
                <Button onClick={saveSelf} loading={savingSelf}>
                  {!savingSelf && <LuSave />} Save & recalculate
                </Button>
                <Button variant="ghost" onClick={() => setSelfOpen(false)}>
                  Cancel
                </Button>
              </div>
            </Panel>
          )}

          {/* Skill table */}
          <Panel className="p-5">
            <SectionTitle
              right={
                <div className="flex gap-1.5">
                  {[
                    { key: "gaps", label: `Gaps (${counts.gaps})` },
                    { key: "matched", label: `Matched (${gap.coverage.matched})` },
                    { key: "all", label: `All (${skills.length})` },
                  ].map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setFilter(f.key)}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
 filter === f.key
 ? "border-[#08A48D]/40 bg-[#08A48D]/10 text-app-accent"
                          : "border-app-line bg-app-surface text-app-muted-strong hover:border-app-line-strong"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              }
              hint="Required vs your evidenced level. Dashed line = required."
            >
              Skill-by-skill comparison
            </SectionTitle>

            <div className="mt-4 space-y-4">
              {grouped.map(([category, list]) => (
                <div key={category}>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-app-muted">{category}</span>
                    <span className="text-[10px] text-app-subtle">{list.length}</span>
                  </div>
                  <div className="mt-2 space-y-1.5">
                    {list.map((skill) => {
                      const rec = skill.resourcePlan || {};
                      const expandable = skill.gap > 0 && rec.topics?.length;
                      return (
                        <details key={skill.name} className="group rounded-md border border-app-line-soft bg-app-surface px-3 py-2 open:bg-app-surface-2">
                          <summary className="flex cursor-pointer flex-wrap items-center gap-2 [&::-webkit-details-marker]:hidden">
                            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${skill.gap > 0 ? "bg-rose-500" : "bg-emerald-500"}`} />
                            <span className="min-w-0 flex-1 truncate text-xs font-medium text-app-body-strong">{skill.name}</span>
                            {skill.isCore ? <Pill tone="slate">required</Pill> : <Pill tone="blue">preferred</Pill>}
                            <SourcePill skill={skill} />
                            <LevelBar current={skill.currentProficiency} required={skill.requiredProficiency} compact />
                            {skill.gap > 0 ? (
                              <Pill tone="red">gap {skill.gap}</Pill>
                            ) : (
                              <Pill tone="green">met</Pill>
                            )}
                          </summary>
                          <div className="mt-2 grid gap-2 border-t border-app-line-soft pt-2 sm:grid-cols-2">
                            <div>
                              <p className="text-[11px] leading-4 text-app-muted-strong">{skill.note}</p>
                              {skill.whyItMatters && (
                                <p className="mt-1 text-[11px] leading-4 text-app-muted">
                                  <span className="font-medium text-app-body">Why it matters:</span> {skill.whyItMatters}
                                </p>
                              )}
                              {skill.whatYouLack && (
                                <p className="mt-1 text-[11px] leading-4 text-app-muted">
                                  <span className="font-medium text-app-body">What you lack:</span> {skill.whatYouLack}
                                </p>
                              )}
                            </div>
                            {expandable && (
                              <div className="rounded-md border border-app-line-soft bg-app-surface p-2">
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-semibold uppercase tracking-wider text-app-muted">
                                    Learning plan
                                  </span>
                                  {!!rec.estimatedHours && (
                                    <span className="text-[10px] tabular-nums text-app-subtle">~{rec.estimatedHours}h</span>
                                  )}
                                </div>
                                {!!rec.topics?.length && (
                                  <ul className="mt-1 space-y-0.5">
                                    {rec.topics.slice(0, 5).map((t, i) => (
                                      <li key={i} className="flex items-start gap-1.5 text-[11px] leading-4 text-app-muted-strong">
                                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#08A48D]" /> {t}
                                      </li>
                                    ))}
                                  </ul>
                                )}
                                {rec.miniProject && (
                                  <p className="mt-1.5 rounded bg-[#08A48D]/[0.06] px-2 py-1 text-[10px] leading-4 text-app-accent">
                                    <span className="font-semibold">Mini-project:</span> {rec.miniProject}
                                  </p>
                                )}
                                {!!rec.interviewQuestions?.length && (
                                  <ul className="mt-1.5 space-y-0.5">
                                    {rec.interviewQuestions.slice(0, 3).map((q, i) => (
                                      <li key={i} className="text-[10px] leading-4 text-app-muted">
                                        • {q}
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            )}
                          </div>
                        </details>
                      );
                    })}
                  </div>
                </div>
              ))}
              {!grouped.length && <p className="text-xs text-app-subtle">No skills in this view.</p>}
            </div>
          </Panel>

          <Panel className="flex flex-wrap items-center gap-3 p-5">
            <p className="flex-1 text-xs leading-5 text-app-muted">
              Step 3 saved. Next, we gather company intel — from the JD, your resume's online presence hints and the
              company's public pages, with every claim labelled by source.
            </p>
            <Button onClick={() => navigate("/career-intelligence/company-intel")}>
              Continue to Company Details <LuArrowRight />
            </Button>
          </Panel>
        </div>
      )}
    </FadeIn>
  );
};

export default SkillGapStepPage;
