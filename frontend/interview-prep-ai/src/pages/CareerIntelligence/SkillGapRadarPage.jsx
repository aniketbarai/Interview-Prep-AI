import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  LuDownload,
  LuLoaderCircle,
  LuSave,
  LuSparkles,
  LuThumbsDown,
  LuThumbsUp,
} from "react-icons/lu";

import { CAREER_INTELLIGENCE_API } from "../../services/careerIntelligenceServices";
import {
  Badge,
  Card,
  Chip,
  EmptyState,
  FadeIn,
  Label,
  PrimaryButton,
  SecondaryButton,
  Section,
  Skeleton,
  SkillMeter,
  VerifiedTag,
} from "./components/ui";
import { GapBarChart, PriorityMatrix, RadarChart } from "./components/charts";
import { buildSkillGapMarkdown, downloadText } from "./components/exporters";

const SkillGapRadarPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [jdList, setJdList] = useState([]);
  const [selectedJd, setSelectedJd] = useState(searchParams.get("job") || "");
  const [resumeText, setResumeText] = useState("");
  const [file, setFile] = useState(null);
  const [assessing, setAssessing] = useState(false);
  const [assessment, setAssessment] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selfDraft, setSelfDraft] = useState({});
  const [savingSelf, setSavingSelf] = useState(false);
  const [showSelfForm, setShowSelfForm] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await CAREER_INTELLIGENCE_API.listJd({ limit: 50 });
        setJdList(res.data.items || []);
      } catch {
        /* non-fatal — dropdown stays empty, user can pick from URL param */
      }
    })();
  }, []);

  // Pre-load an existing assessment if we were routed here with one.
  useEffect(() => {
    const assessmentId = searchParams.get("assessment");
    if (!assessmentId) return;
    setLoading(true);
    CAREER_INTELLIGENCE_API.getSkillGap(assessmentId)
      .then((res) => setAssessment(res.data.assessment))
      .catch(() => toast.error("Could not load that assessment."))
      .finally(() => setLoading(false));
  }, [searchParams]);

  const handleAssess = async () => {
    if (!selectedJd) {
      toast.error("Pick a job description to compare against.");
      return;
    }
    setAssessing(true);
    try {
      let res;
      if (file) {
        const formData = new FormData();
        formData.append("resume", file);
        formData.append("jobAnalysisId", selectedJd);
        formData.append("resumeText", resumeText || "");
        res = await CAREER_INTELLIGENCE_API.assessSkillGapMultipart(formData);
      } else {
        res = await CAREER_INTELLIGENCE_API.assessSkillGap({
          jobAnalysisId: selectedJd,
          resumeText,
        });
      }
      setAssessment(res.data.assessment);
      setSelfDraft({});
      toast.success("Skill gap analysis complete and saved.");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Assessment failed — please try again.");
    } finally {
      setAssessing(false);
    }
  };

  const handleSaveSelf = async () => {
    if (!assessment) return;
    setSavingSelf(true);
    try {
      const res = await CAREER_INTELLIGENCE_API.updateSelfAssessments(assessment._id, selfDraft);
      setAssessment(res.data.assessment);
      setShowSelfForm(false);
      toast.success("Self-assessments applied — gaps and readiness recalculated.");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not save your self-assessment.");
    } finally {
      setSavingSelf(false);
    }
  };

  const handleExport = () => {
    if (!assessment) return;
    downloadText(
      "intervyoprep-skill-gap-report.md",
      buildSkillGapMarkdown(assessment)
    );
    toast.success("Report downloaded.");
  };

  return (
    <FadeIn className="space-y-6">
      {/* ---------- Input ---------- */}
      <Card accent className="p-6">
        <h2 className="text-lg font-semibold tracking-tight text-app-heading">Compare your profile to a JD</h2>
        <p className="mt-1 text-sm text-app-muted-strong">
          Uses your resume text, manually added skills and self-assessments. A skill is never assumed
          mastered just because it appears on your resume — every estimate carries its evidence.
        </p>

        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <div>
            <Label>Job description (from JD Decoder)</Label>
            <select
              value={selectedJd}
              onChange={(e) => setSelectedJd(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-md border border-app-line bg-app-surface px-3 text-sm text-app-heading outline-none transition focus:border-[#08A48D] focus:ring-2 focus:ring-[#08A48D]/15"
            >
              <option value="">Select a saved JD…</option>
              {jdList.map((jd) => (
                <option key={jd._id} value={jd._id}>
                  {jd.jobTitle || "Untitled"} — {jd.companyName || "Unknown"}
                </option>
              ))}
            </select>
            {!jdList.length && (
              <p className="mt-2 text-[11px] text-app-subtle">
                No saved JDs yet — decode one first.{" "}
                <button type="button" onClick={() => navigate("/career-intelligence/jd-decoder")} className="text-app-accent underline">
                  Go to JD Decoder
                </button>
              </p>
            )}
          </div>
          <div>
            <Label>Resume file (PDF/DOCX, optional)</Label>
            <input
              type="file"
              accept=".pdf,.docx,.doc"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="mt-1.5 w-full text-xs text-app-muted file:mr-3 file:rounded-md file:border-0 file:bg-[#08A48D]/10 file:px-3 file:py-2 file:text-xs file:font-medium file:text-app-accent"
            />
          </div>
        </div>

        <div className="mt-4">
          <Label>Resume / profile text (paste alternative)</Label>
          <textarea
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
            rows={5}
            placeholder="Paste your resume text or list your skills and projects…"
            className="mt-1.5 w-full resize-y rounded-md border border-app-line bg-app-surface px-3.5 py-3 text-sm leading-6 text-app-heading outline-none transition placeholder:text-app-subtle focus:border-[#08A48D] focus:ring-2 focus:ring-[#08A48D]/15"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <PrimaryButton onClick={handleAssess} disabled={assessing}>
            {assessing ? <LuLoaderCircle className="animate-spin" /> : <LuSparkles />} Run Skill Gap Radar
          </PrimaryButton>
          {assessment && (
            <>
              <SecondaryButton onClick={handleExport}>
                <LuDownload /> Export report
              </SecondaryButton>
              <SecondaryButton onClick={() => setShowSelfForm((s) => !s)}>
                Adjust self-assessment
              </SecondaryButton>
              <PrimaryButton
                className="ml-auto"
                onClick={() => navigate(`/career-intelligence/company?job=${assessment.jobAnalysis?._id || selectedJd}`)}
              >
                Next: Company Intelligence →
              </PrimaryButton>
            </>
          )}
        </div>

        {showSelfForm && assessment && (
          <div className="mt-5 rounded-lg border border-app-line bg-app-surface-2 p-5">
            <Label>Rate your own proficiency (0–5) — these are treated as verified</Label>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {assessment.skills.map((s) => (
                <div key={s.name} className="rounded-md border border-app-line bg-app-surface px-3 py-2.5">
                  <div className="flex items-center justify-between text-xs font-medium text-app-body">
                    <span className="truncate">{s.name}</span>
                    <span className="tabular-nums text-app-accent">
                      {selfDraft[s.name] ?? s.currentProficiency}/5
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="5"
                    step="1"
                    value={selfDraft[s.name] ?? s.currentProficiency}
                    onChange={(e) =>
                      setSelfDraft((d) => ({ ...d, [s.name]: Number(e.target.value) }))
                    }
                    className="mt-1.5 w-full accent-[#08A48D]"
                  />
                </div>
              ))}
            </div>
            <div className="mt-4 flex gap-3">
              <PrimaryButton onClick={handleSaveSelf} disabled={savingSelf}>
                {savingSelf ? <LuLoaderCircle className="animate-spin" /> : <LuSave />} Save & recompute
              </PrimaryButton>
              <SecondaryButton onClick={() => setShowSelfForm(false)}>Cancel</SecondaryButton>
            </div>
          </div>
        )}
      </Card>

      {/* ---------- Results ---------- */}
      {loading && (
        <Card className="p-6">
          <Skeleton rows={6} />
        </Card>
      )}

      {!loading && !assessment && (
        <EmptyState
          title="Radar, gap bars and a readiness score will appear here"
          detail="Each skill gets required vs current proficiency, evidence, confidence and a learning priority — with verified results clearly separated from AI estimates."
        />
      )}

      {assessment && (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="flex flex-col items-center justify-center p-6">
              <Label>Overall job readiness</Label>
              <div className="mt-3 text-5xl font-semibold tracking-tight text-app-heading">
                {assessment.readinessScore?.value ?? 0}%
              </div>
              <p className="mt-2 max-w-xs text-center text-xs leading-5 text-app-muted">
                {assessment.readinessScore?.explanation}
              </p>
            </Card>
            <Card className="p-6 lg:col-span-2">
              <Label>Current vs required — by category</Label>
              <div className="mt-2">
                <RadarChart data={assessment.categories || []} />
              </div>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-6">
              <Label>Skill gap breakdown</Label>
              <div className="mt-4">
                <GapBarChart data={assessment.skills || []} />
              </div>
            </Card>
            <Card className="p-6">
              <Label>Skill priority matrix</Label>
              <div className="mt-2">
                <PriorityMatrix data={assessment.priorityMatrix || []} />
              </div>
            </Card>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="p-6">
              <div className="flex items-center gap-2">
                <LuThumbsUp className="text-app-accent" />
                <Label>Strengths</Label>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {(assessment.strengths || []).map((s) => (
                  <Badge key={s} tone="green">{s}</Badge>
                ))}
                {!(assessment.strengths || []).length && (
                  <span className="text-xs text-app-subtle">Add your resume or self-assessments to surface strengths.</span>
                )}
              </div>
            </Card>
            <Card className="p-6">
              <div className="flex items-center gap-2">
                <LuThumbsDown className="text-rose-500" />
                <Label>Weaknesses (top gaps)</Label>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {(assessment.weaknesses || []).map((s) => (
                  <Badge key={s} tone="red">{s}</Badge>
                ))}
                {!(assessment.weaknesses || []).length && (
                  <span className="text-xs text-app-subtle">No gaps detected — nice.</span>
                )}
              </div>
            </Card>
          </div>

          <Section
            title={`Per-skill recommendations (${assessment.skills?.length ?? 0})`}
            defaultOpen
            right={<Chip active={false}>sorted by learning priority</Chip>}
          >
            <div className="space-y-3">
              {(assessment.skills || []).map((s) => (
                <details key={s.name} className="group rounded-lg border border-app-line bg-app-surface">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#08A48D]/10 text-xs font-bold text-app-accent">
                        {s.learningPriority}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-app-heading">{s.name}</div>
                        <div className="text-[11px] text-app-muted">{s.category}</div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <SkillMeter current={s.currentProficiency} required={s.requiredProficiency} />
                      <VerifiedTag verified={s.verified} />
                    </div>
                  </summary>
                  <div className="space-y-3 border-t border-app-line-soft px-4 py-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <Label>Evidence & confidence ({s.confidence}%)</Label>
                        <p className="mt-1 text-xs leading-5 text-app-muted-strong">{s.evidence}</p>
                      </div>
                      <div>
                        <Label>Why it's required</Label>
                        <p className="mt-1 text-xs leading-5 text-app-muted-strong">{s.recommendation?.whyRequired}</p>
                      </div>
                    </div>
                    {s.recommendation?.whatYouLack && (
                      <div>
                        <Label>What you're missing</Label>
                        <p className="mt-1 text-xs leading-5 text-app-muted-strong">{s.recommendation.whatYouLack}</p>
                      </div>
                    )}
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <Label>Learning topics</Label>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {(s.recommendation?.learningTopics || []).map((t) => (
                            <Badge key={t}>{t}</Badge>
                          ))}
                        </div>
                      </div>
                      <div>
                        <Label>Practice exercises</Label>
                        <ul className="mt-1 space-y-1">
                          {(s.recommendation?.exercises || []).map((e) => (
                            <li key={e} className="text-xs leading-5 text-app-muted-strong">• {e}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                    {s.recommendation?.miniProject && (
                      <div className="rounded-md border border-[#08A48D]/25 bg-[#08A48D]/[0.06] px-4 py-3">
                        <Label>Mini-project idea</Label>
                        <p className="mt-1 text-xs leading-5 text-app-body">{s.recommendation.miniProject}</p>
                      </div>
                    )}
                    {(s.recommendation?.interviewQuestions || []).length > 0 && (
                      <div>
                        <Label>Interview questions to practice</Label>
                        <ul className="mt-1 space-y-1">
                          {s.recommendation.interviewQuestions.map((q) => (
                            <li key={q} className="text-xs leading-5 text-app-muted-strong">• {q}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2">
                      {!!s.recommendation?.estimatedHours && (
                        <Badge tone="teal">~{s.recommendation.estimatedHours}h estimated</Badge>
                      )}
                      {(s.recommendation?.milestones || []).map((m) => (
                        <Badge key={m}>{m}</Badge>
                      ))}
                    </div>
                  </div>
                </details>
              ))}
            </div>
          </Section>

          <Card className="flex flex-wrap items-center gap-3 p-5">
            <p className="flex-1 text-xs leading-5 text-app-muted">
              Self-assessment changes update your gaps immediately — reports built on older numbers get
              flagged as stale instead of silently disappearing.
            </p>
            <PrimaryButton
              onClick={() => navigate(`/career-intelligence/company?job=${assessment.jobAnalysis?._id || selectedJd}`)}
            >
              Research the company →
            </PrimaryButton>
          </Card>
        </>
      )}
    </FadeIn>
  );
};

export default SkillGapRadarPage;
