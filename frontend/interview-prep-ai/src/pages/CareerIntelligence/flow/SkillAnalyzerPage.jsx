import React, { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  LuArrowRight,
  LuFileText,
  LuGitBranch,
  LuGraduationCap,
  LuLoaderCircle,
  LuPencil,
  LuSparkles,
  LuUpload,
  LuAward,
  LuTarget,
} from "react-icons/lu";

import { CAREER_FLOW_API } from "../../../services/careerIntelligenceServices";
import {
  Button,
  Chips,
  Field,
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
  StatusDot,
  Stepper,
  inputClass,
  textareaClass,
} from "./flowUi";
import { apiError, useFlow } from "./FlowContext";
import { useNavigate } from "react-router-dom";

const SkillAnalyzerPage = () => {
  const navigate = useNavigate();
  const { flow, resume, loading, completedSteps, currentStep, startWithResume, goToStep } = useFlow();

  const [tab, setTab] = useState("upload");
  const [file, setFile] = useState(null);
  const [pasteText, setPasteText] = useState("");
  const [analysing, setAnalysing] = useState(false);
  const [result, setResult] = useState(null); // { flow, resume, skillDepth, missingSignals }
  const [previousResumes, setPreviousResumes] = useState([]);
  const fileInput = useRef(null);

  // Reuse a previously analysed resume instead of asking for the upload again.
  useEffect(() => {
    CAREER_FLOW_API.listResumes()
      .then((res) => setPreviousResumes(res.data.items || []))
      .catch(() => {});
  }, [result?.flow?._id]);

  const activeResume = result?.resume || resume;
  const activeFlow = result?.flow || flow;

  const handleAnalyse = async () => {
    if (tab === "upload" && !file) {
      toast.error("Choose a PDF or DOCX resume first.");
      return;
    }
    if (tab === "paste" && pasteText.trim().split(/\s+/).filter(Boolean).length < 20) {
      toast.error("Paste at least a few lines of your resume (20+ words).");
      return;
    }

    setAnalysing(true);
    try {
      let res;
      if (tab === "upload") {
        const formData = new FormData();
        formData.append("resume", file);
        res = await CAREER_FLOW_API.analyzeResumeFile(formData);
      } else {
        res = await CAREER_FLOW_API.analyzeResume({ resumeText: pasteText });
      }
      setResult(res.data);
      startWithResume(res.data);
      toast.success("Resume analysed — your skill profile is ready.");
    } catch (err) {
      toast.error(apiError(err, "Could not analyse that resume."));
    } finally {
      setAnalysing(false);
    }
  };

  const usePrevious = async (item) => {
    setAnalysing(true);
    try {
      // Create a new flow that reuses the stored resume profile (no re-upload).
      const created = await CAREER_FLOW_API.createFlow({ title: `${item.profile?.headline || "My"} preparation`, resumeProfileId: item._id });
      const full = await CAREER_FLOW_API.getFlow(created.data.flow._id);
      setResult({ flow: full.data.flow, resume: full.data.resume });
      startWithResume({ flow: full.data.flow, resume: full.data.resume });
      toast.success("Reused your saved resume.");
    } catch (err) {
      toast.error(apiError(err, "Could not reuse that resume."));
    } finally {
      setAnalysing(false);
    }
  };

  const profile = activeResume?.profile;
  const ats = activeResume?.ats;
  const strength = activeResume?.profileStrength;
  const analysis = activeFlow?.skillAnalysis;
  const skillDepth = result?.skillDepth || [];
  const missingSignals = result?.missingSignals || [];

  const skillGroups = useMemo(() => {
    const groups = new Map();
    for (const skill of profile?.skills || []) {
      if (!groups.has(skill.category)) groups.set(skill.category, []);
      groups.get(skill.category).push(skill);
    }
    return [...groups.entries()];
  }, [profile]);

  const depthFor = (name) => skillDepth.find((d) => d.name?.toLowerCase() === name.toLowerCase());

  return (
    <FadeIn>
      <PageHeader
        step={1}
        title="Current Skill Analyzer"
        subtitle="Start with your resume. We extract your skills with evidence, compute your real tenure and score how well the resume parses before anything else in the flow uses it."
        right={
          completedSteps.includes(1) && (
            <Button variant="secondary" onClick={() => navigate("/career-intelligence/preparation")}>
              Resume where I left off
            </Button>
          )
        }
      />

      <Stepper
        currentStep={currentStep}
        completedSteps={completedSteps}
        flowId={activeFlow?._id}
        onNavigate={(step) => goToStep(step.id)}
      />

      {/* ---------------- Input ---------------- */}
      <Panel accent className="p-6">
        <SectionTitle
          hint="Your resume is parsed once and reused for every step. Only the extracted text is stored — not the original file."
          right={
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setTab("upload")}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
 tab === "upload"
                    ? "border-[#08A48D]/40 bg-[#08A48D]/10 text-app-accent"
                    : "border-app-line bg-app-surface text-app-muted-strong hover:border-app-line-strong"
                }`}
              >
                <LuUpload className="text-xs" /> Upload
              </button>
              <button
                type="button"
                onClick={() => setTab("paste")}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
 tab === "paste"
                    ? "border-[#08A48D]/40 bg-[#08A48D]/10 text-app-accent"
                    : "border-app-line bg-app-surface text-app-muted-strong hover:border-app-line-strong"
                }`}
              >
                <LuPencil className="text-xs" /> Paste text
              </button>
            </div>
          }
        >
          Add your resume
        </SectionTitle>

        {tab === "upload" ? (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const dropped = e.dataTransfer.files?.[0];
              if (dropped) setFile(dropped);
            }}
            className="mt-4 flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-app-line-strong bg-app-surface-2 px-6 py-8 text-center"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-md bg-[#08A48D]/10 text-app-accent ring-1 ring-app-accent/25">
              <LuFileText className="text-lg" />
            </div>
            <p className="mt-3 text-sm font-medium text-app-body-strong">
              {file ? file.name : "Drag your resume here, or choose a file"}
            </p>
            <p className="mt-1 text-xs text-app-muted">PDF or DOC / DOCX · max 8 MB · text-based files only</p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <input
                ref={fileInput}
                type="file"
                accept=".pdf,.docx,.doc"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="hidden"
              />
              <Button variant="secondary" onClick={() => fileInput.current?.click()}>
                <LuUpload /> {file ? "Change file" : "Choose file"}
              </Button>
              <Button onClick={handleAnalyse} loading={analysing} disabled={!file}>
                {!analysing && <LuSparkles />} Analyse my resume
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-4">
            <Field label="Resume text">
              <textarea
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                rows={10}
                placeholder="Paste your full resume here — sections like Skills, Experience, Projects and Education are detected automatically…"
                className={textareaClass}
              />
            </Field>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span className="text-[11px] tabular-nums text-app-subtle">
                {pasteText.trim().split(/\s+/).filter(Boolean).length} words
              </span>
              <Button className="ml-auto" onClick={handleAnalyse} loading={analysing}>
                {!analysing && <LuSparkles />} Analyse my resume
              </Button>
            </div>
          </div>
        )}

        {!!previousResumes.length && (
          <div className="mt-5 border-t border-app-line-soft pt-4">
            <div className="text-[11px] font-medium uppercase tracking-wider text-app-muted">
              Or reuse a resume you already analysed
            </div>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {previousResumes.slice(0, 4).map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => usePrevious(item)}
                  disabled={analysing}
                  className="flex items-center justify-between gap-3 rounded-md border border-app-line px-3 py-2.5 text-left transition-colors hover:border-[#08A48D]/40 hover:bg-[#08A48D]/[0.04] disabled:opacity-60"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium text-app-body-strong">
                      {item.profile?.name || item.fileName || "Resume"}
                    </div>
                    <div className="truncate text-[11px] text-app-muted">
                      {item.profile?.headline || item.profile?.seniority || "—"} · {item.profile?.years ?? 0}y · ATS{" "}
                      {item.ats?.score ?? 0}
                    </div>
                  </div>
                  <LuArrowRight className="shrink-0 text-app-subtle" />
                </button>
              ))}
            </div>
          </div>
        )}
      </Panel>

      {analysing && (
        <div className="mt-4">
          <LoadingBlock
            label="Reading your resume…"
            hint="Extracting sections, matching skills against 120+ technologies, computing tenure from date ranges and running ATS checks."
            rows={5}
          />
        </div>
      )}

      {/* ---------------- Results ---------------- */}
      {!analysing && activeResume && (
        <div className="mt-4 space-y-4">
          {activeFlow?.skillAnalysis?.aiEnriched === false && (
            <Notice tone="warn" title="Numbers are complete — narrative is rule-based">
              The AI narrative step was unavailable, so the summary below is generated from the deterministic analysis.
              All scores, skills and ATS checks are unaffected.
            </Notice>
          )}

          <div className="grid gap-4 lg:grid-cols-3">
            <Panel className="p-5 lg:col-span-2">
              <SectionTitle hint="Who you are, as the market reads it">Profile summary</SectionTitle>
              <p className="mt-3 text-sm leading-6 text-app-body">
                {analysis?.summary || "Run the analysis to generate a summary."}
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <Stat label="Experience" value={`${profile?.years ?? 0} yrs`} sub={profile?.seniority} />
                <Stat label="Skills detected" value={profile?.skills?.length ?? 0} sub={`${skillGroups.length} categories`} />
                <Stat
                  label="ATS score"
                  value={`${ats?.score ?? 0}/100`}
                  tone={(ats?.score ?? 0) >= 80 ? "green" : (ats?.score ?? 0) >= 60 ? "amber" : "red"}
                  sub={`${ats?.passed ?? 0} passed · ${(ats?.warnings ?? 0) + (ats?.failed ?? 0)} to fix`}
                />
              </div>

              {profile?.experience?.length > 0 && (
                <div className="mt-4 border-t border-app-line-soft pt-3">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-app-muted">Experience timeline</div>
                  <div className="mt-2 space-y-1.5">
                    {profile.experience.slice(0, 4).map((exp, i) => (
                      <div key={`${exp.role}-${i}`} className="flex items-baseline justify-between gap-3 text-xs">
                        <span className="min-w-0 truncate font-medium text-app-body-strong">
                          {exp.role}
                          {exp.company ? <span className="font-normal text-app-muted"> · {exp.company}</span> : null}
                        </span>
                        <span className="shrink-0 tabular-nums text-app-subtle">{exp.dates || "—"}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Panel>

            <Panel className="flex flex-col justify-center p-5">
              <div className="text-[11px] font-medium uppercase tracking-wider text-app-muted">Profile strength</div>
              <div className="mt-3">
                <ReadinessRing
                  value={strength?.value ?? 0}
                  label="Strength"
                  caption={analysis?.careerTrajectory || "Weighted mix of breadth, evidence, ATS hygiene and online presence."}
                />
              </div>
              <div className="mt-3 space-y-1.5 border-t border-app-line-soft pt-3">
                {(strength?.factors || []).slice(0, 4).map((f) => (
                  <div key={f.label}>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-app-muted-strong">{f.label}</span>
                      <span className="tabular-nums text-app-muted">{Math.round(f.value)}</span>
                    </div>
                    <ProgressBar value={f.value} className="mt-1 h-1" />
                  </div>
                ))}
              </div>
            </Panel>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel className="p-5">
              <SectionTitle hint="Genuinely evidenced — not just listed">
                <span className="inline-flex items-center gap-1.5">
                  <LuAward className="text-app-accent" /> Standout skills
                </span>
              </SectionTitle>
              <div className="mt-3">
                <Chips items={analysis?.standoutSkills || profile?.skills?.slice(0, 6).map((s) => s.name) || []} tone="green" />
              </div>
              <div className="mt-4 border-t border-app-line-soft pt-3">
                <SectionTitle hint="What is missing that recruiters look for">Improvement areas</SectionTitle>
                <ul className="mt-2 space-y-1.5">
                  {(analysis?.improvementAreas || []).map((area, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs leading-5 text-app-muted-strong">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-500" /> {area}
                    </li>
                  ))}
                  {!(analysis?.improvementAreas || []).length && (
                    <li className="text-xs text-app-subtle">No major issues detected.</li>
                  )}
                </ul>
              </div>
              {!!analysis?.suggestedRoles?.length && (
                <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-app-line-soft pt-3">
                  <LuTarget className="text-xs text-app-accent" />
                  <span className="mr-1 text-[11px] font-medium uppercase tracking-wider text-app-muted">Realistic next roles</span>
                  {analysis.suggestedRoles.map((role) => (
                    <Pill key={role} tone="teal">
                      {role}
                    </Pill>
                  ))}
                </div>
              )}
            </Panel>

            <Panel className="p-5">
              <SectionTitle hint="Each check is deterministic and explainable">Resume / ATS health</SectionTitle>
              <div className="mt-3 space-y-2">
                {(ats?.checks || []).map((check) => (
                  <div key={check.label} className="flex items-start gap-2.5 rounded-md border border-app-line-soft px-3 py-2">
                    <span className="mt-1.5">
                      <StatusDot status={check.status} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-app-body-strong">{check.label}</span>
                        <Pill tone={check.status === "pass" ? "green" : check.status === "warn" ? "amber" : "red"}>
                          {check.status}
                        </Pill>
                      </div>
                      <p className="mt-0.5 text-[11px] leading-4 text-app-muted">{check.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
              {!!missingSignals.length && (
                <div className="mt-3">
                  <Notice tone="warn" title="Signals a recruiter would miss">
                    {missingSignals.join(" · ")}
                  </Notice>
                </div>
              )}
            </Panel>
          </div>

          {/* Skills table */}
          <Panel className="p-5">
            <SectionTitle
              hint="Click through to Step 3 to see exactly how these compare to a specific job."
              right={<Pill tone="slate">{profile?.skills?.length ?? 0} skills</Pill>}
            >
              Skills by category
            </SectionTitle>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {skillGroups.map(([category, skills]) => (
                <div key={category} className="rounded-lg border border-app-line-soft bg-app-surface-2 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-app-muted-strong">{category}</span>
                    <span className="text-[10px] tabular-nums text-app-subtle">{skills.length}</span>
                  </div>
                  <div className="mt-2 space-y-1.5">
                    {skills.map((skill) => {
                      const depth = depthFor(skill.name);
                      return (
                        <div key={skill.name} className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs text-app-body">{skill.name}</span>
                          <span className="flex shrink-0 items-center gap-1">
                            {skill.inExperience && <Pill tone="teal">job</Pill>}
                            {skill.inProjects && <Pill tone="blue">project</Pill>}
                            {depth && (
                              <Pill
                                tone={
                                  depth.level === "strong" || depth.level === "expert"
                                    ? "green"
                                    : depth.level === "working"
                                      ? "slate"
                                      : "amber"
                                }
                              >
                                {depth.level}
                              </Pill>
                            )}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
              {!skillGroups.length && <p className="text-xs text-app-subtle">No skills recognised in this resume.</p>}
            </div>

            <div className="mt-4 grid gap-3 border-t border-app-line-soft pt-4 sm:grid-cols-3">
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-app-muted">
                  <LuGraduationCap /> Education
                </div>
                <p className="mt-1 text-xs leading-5 text-app-muted-strong">
                  {(profile?.education?.degrees || []).map((d) => d.degree).join(", ") || "Not detected"}
                  {profile?.education?.institution ? ` — ${profile.education.institution}` : ""}
                </p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-app-muted">
                  <LuAward /> Certifications
                </div>
                <p className="mt-1 text-xs leading-5 text-app-muted-strong">
                  {(profile?.certifications || []).join(", ") || "None detected"}
                </p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-app-muted">
                  <LuGitBranch /> Links
                </div>
                <p className="mt-1 truncate text-xs leading-5 text-app-muted-strong">
                  {[profile?.github, profile?.linkedin, profile?.portfolio].filter(Boolean).join(" · ") || "None detected"}
                </p>
              </div>
            </div>
          </Panel>

          <Panel className="flex flex-wrap items-center gap-3 p-5">
            <p className="flex-1 text-xs leading-5 text-app-muted">
              Step 1 saved. Next, decode the job description you are targeting — the same resume is used automatically for
              the gap analysis.
            </p>
            <Button onClick={() => navigate("/career-intelligence/jd")}>
              Continue to JD Decoder <LuArrowRight />
            </Button>
          </Panel>
        </div>
      )}

      {!analysing && !activeResume && !loading && (
        <div className="mt-4">
          <Notice tone="neutral" title="Nothing is assumed">
            A skill appearing on your resume is treated as evidence of exposure, not mastery. Every proficiency we derive
            shows the evidence behind it — and you can override any of it in Step 3.
          </Notice>
        </div>
      )}
    </FadeIn>
  );
};

export default SkillAnalyzerPage;
