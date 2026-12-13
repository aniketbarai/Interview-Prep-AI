import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  LuArrowRight,
  LuFileText,
  LuLink2,
  LuPencil,
  LuSparkles,
  LuUpload,
  LuLoaderCircle,
} from "react-icons/lu";

import { CAREER_FLOW_API } from "../../../services/careerIntelligenceServices";
import {
  Button,
  Chips,
  Field,
  FadeIn,
  LoadingBlock,
  Notice,
  PageHeader,
  Panel,
  Pill,
  SectionTitle,
  Stat,
  Stepper,
  inputClass,
  textareaClass,
} from "./flowUi";
import { apiError, useFlow } from "./FlowContext";

const TABS = [
  { key: "paste", label: "Paste JD", icon: LuPencil },
  { key: "upload", label: "Upload PDF/DOCX", icon: LuUpload },
  { key: "url", label: "Import URL", icon: LuLink2 },
];

const JDStepPage = () => {
  const navigate = useNavigate();
  const { flow, flowId, completedSteps, currentStep, ensureFlow, refreshFlow, goToStep, resume } = useFlow();

  const [tab, setTab] = useState("paste");
  const [jdText, setJdText] = useState(flow?.jd?.jobAnalysis ? "" : "");
  const [jobTitle, setJobTitle] = useState(flow?.jd?.jobTitle || "");
  const [companyName, setCompanyName] = useState(flow?.jd?.companyName || "");
  const [location, setLocation] = useState(flow?.jd?.location || "");
  const [file, setFile] = useState(null);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(""); // "extract" | "decode"
  const [analysis, setAnalysis] = useState(null);

  const jdDoc = flow?.jd || null;

  const extractFile = async () => {
    if (!file) return toast.error("Choose a PDF or DOCX file first.");
    let id = flowId;
    if (!id) id = await ensureFlow();
    if (!id) return;
    setBusy("extract");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await CAREER_FLOW_API.uploadJdFile(id, formData);
      setJdText(res.data.text || "");
      toast.success(`Extracted text from ${res.data.filename}. Review it, then decode.`);
    } catch (err) {
      toast.error(apiError(err, "Could not extract text from that file."));
    } finally {
      setBusy("");
    }
  };

  const importUrl = async () => {
    if (!url.trim()) return toast.error("Enter the job posting URL first.");
    let id = flowId;
    if (!id) id = await ensureFlow();
    if (!id) return;
    setBusy("extract");
    try {
      const res = await CAREER_FLOW_API.importJdUrl(id, url.trim());
      setJdText(res.data.text || "");
      toast.success(`Imported “${res.data.title || "page"}”. Review the text, then decode.`);
    } catch (err) {
      toast.error(apiError(err, "Could not import that URL."));
    } finally {
      setBusy("");
    }
  };

  const decode = async () => {
    if (jdText.trim().length < 40) {
      return toast.error("The job description needs at least 40 characters.");
    }
    let id = flowId;
    if (!id) id = await ensureFlow();
    if (!id) return;

    setBusy("decode");
    try {
      const res = await CAREER_FLOW_API.decodeJd(id, {
        jdText,
        jobTitle,
        companyName,
        location,
        inputSource: tab,
        inputReference: { filename: file?.name || "", url },
      });
      setAnalysis(res.data.analysis);
      await refreshFlow(id);
      toast.success(
        res.data.cached ? "Loaded your recent identical analysis." : "Job description decoded and attached to your flow."
      );
    } catch (err) {
      toast.error(apiError(err, "Could not decode that job description."));
    } finally {
      setBusy("");
    }
  };

  const shown = analysis || jdDoc;

  const skillDistribution = useMemo(() => {
    const list = analysis?.requiredSkills || [];
    const map = new Map();
    for (const s of list) map.set(s.category, (map.get(s.category) || 0) + 1);
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [analysis]);

  return (
    <FadeIn>
      <PageHeader
        step={2}
        title="JD Decoder"
        subtitle="The job description is the specification for everything that follows. We separate explicit requirements from preferred and hidden ones, then score the posting's complexity."
      />

      <Stepper
        currentStep={currentStep}
        completedSteps={completedSteps}
        flowId={flow?._id}
        onNavigate={(step) => goToStep(step.id)}
      />

      {!resume && (
        <div className="mb-4">
          <Notice tone="warn" title="Step 1 is not complete">
            You can decode a JD now and add your resume later — but the Skill Gap Radar in Step 3 needs both.{" "}
            <button type="button" onClick={() => goToStep(1)} className="font-medium underline">
              Add my resume
            </button>
          </Notice>
        </div>
      )}

      <Panel accent className="p-6">
        <SectionTitle
          hint="Extracted text stays editable — fix anything before decoding."
          right={
            <div className="flex flex-wrap gap-1.5">
              {TABS.map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setTab(t.key)}
                    className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
 tab === t.key
 ? "border-[#08A48D]/40 bg-[#08A48D]/10 text-app-accent"
                        : "border-app-line bg-app-surface text-app-muted-strong hover:border-app-line-strong"
                    }`}
                  >
                    <Icon className="text-xs" /> {t.label}
                  </button>
                );
              })}
            </div>
          }
        >
          Job description
        </SectionTitle>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Field label="Job title">
            <input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="e.g. Senior Backend Engineer" className={inputClass} />
          </Field>
          <Field label="Company">
            <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="e.g. Acme Corp" className={inputClass} />
          </Field>
          <Field label="Location">
            <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Bengaluru / Remote" className={inputClass} />
          </Field>
        </div>

        {tab === "upload" && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <input
              type="file"
              accept=".pdf,.docx,.doc"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="text-xs text-app-muted file:mr-3 file:rounded-md file:border-0 file:bg-[#08A48D]/10 file:px-3 file:py-2 file:text-xs file:font-medium file:text-app-accent"
            />
            <Button variant="secondary" onClick={extractFile} loading={busy === "extract"}>
              {busy !== "extract" && <LuFileText />} Extract text
            </Button>
          </div>
        )}

        {tab === "url" && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://company.com/careers/role"
              className={`${inputClass} min-w-[260px] flex-1`}
            />
            <Button variant="secondary" onClick={importUrl} loading={busy === "extract"}>
              {busy !== "extract" && <LuLink2 />} Import
            </Button>
            <p className="w-full text-[11px] text-app-subtle">
              Only public http/https pages are fetched; private and internal addresses are blocked.
            </p>
          </div>
        )}

        <div className="mt-4">
          <Field label="Job description text (editable)">
            <textarea
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              rows={9}
              placeholder="Paste the full job description here…"
              className={textareaClass}
            />
          </Field>
          <div className="mt-1 flex items-center justify-between">
            <span className="text-[11px] tabular-nums text-app-subtle">{jdText.length} characters</span>
            <span className="text-[11px] text-app-subtle">Minimum 40 characters</span>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button onClick={decode} loading={busy === "decode"}>
            {busy !== "decode" && <LuSparkles />} {shown ? "Decode again" : "Decode job description"}
          </Button>
          {jdDoc && (
            <Button variant="secondary" onClick={() => navigate("/career-intelligence/gap")}>
              Continue to Skill Gap <LuArrowRight />
            </Button>
          )}
        </div>
      </Panel>

      {busy === "decode" && (
        <div className="mt-4">
          <LoadingBlock
            label="Decoding the job description…"
            hint="Extracting requirements, separating explicit from implied expectations, scoring complexity and drafting interview-round predictions."
            rows={5}
          />
        </div>
      )}

      {!busy && shown && (
        <div className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Complexity" value={`${shown.complexityScore?.score ?? shown.complexityScore ?? 0}/100`} sub={shown.complexityScore?.level || "Demand score"} />
            <Stat label="Required skills" value={shown.requiredCount ?? analysis?.requiredSkills?.length ?? 0} sub="Explicit in the JD" />
            <Stat label="Preferred skills" value={shown.preferredCount ?? analysis?.preferredSkills?.length ?? 0} sub="Nice to have" />
            <Stat
              label="Experience"
              value={analysis?.experienceRequirement || jdDoc?.experienceRequirement || "—"}
              sub={
                [analysis?.workArrangement || jdDoc?.workArrangement, analysis?.employmentType || jdDoc?.employmentType]
                  .filter(Boolean)
                  .join(" · ") || "—"
              }
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Panel className="p-5 lg:col-span-2">
              <SectionTitle hint="Highest-signal requirements from the posting">
                Key requirements
              </SectionTitle>
              <ul className="mt-3 space-y-2">
                {(shown.keyRequirements || analysis?.mostImportantRequirements?.map((r) => r.text) || []).map((req, i) => (
                  <li key={i} className="flex items-start gap-2.5 rounded-md border border-app-line-soft px-3 py-2 text-xs leading-5 text-app-body">
                    <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#08A48D]/10 text-[9px] font-bold text-app-accent">
                      {i + 1}
                    </span>
                    {typeof req === "string" ? req : req.text}
                  </li>
                ))}
                {!(shown.keyRequirements || []).length && !analysis?.mostImportantRequirements?.length && (
                  <li className="text-xs text-app-subtle">No requirements extracted.</li>
                )}
              </ul>

              {analysis?.mostImportantRequirements?.length > 0 && (
                <div className="mt-4 border-t border-app-line-soft pt-3">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-app-muted">Why these matter</div>
                  <ul className="mt-2 space-y-1.5">
                    {analysis.mostImportantRequirements.slice(0, 5).map((r, i) => (
                      <li key={i} className="text-[11px] leading-4 text-app-muted">
                        <span className="font-medium text-app-body">{r.text}</span> — {r.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Panel>

            <Panel className="p-5">
              <SectionTitle hint="Where the posting is demanding">Complexity breakdown</SectionTitle>
              <div className="mt-3 space-y-2">
                {(analysis?.complexityScore?.factors || []).map((f) => (
                  <div key={f.label}>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-app-muted-strong">{f.label}</span>
                      <span className="tabular-nums text-app-muted">{f.value}</span>
                    </div>
                    <div className="mt-1 h-1 overflow-hidden rounded-full bg-app-surface-3">
                      <div className="h-full rounded-full bg-[#08A48D]" style={{ width: `${Math.min(100, (f.value / 12) * 100)}%` }} />
                    </div>
                  </div>
                ))}
                {!analysis?.complexityScore?.factors?.length && (
                  <p className="text-[11px] leading-5 text-app-muted">
                    {analysis?.complexityScore?.explanation || "Re-decode to see the factor breakdown."}
                  </p>
                )}
              </div>
            </Panel>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel className="p-5">
              <SectionTitle hint="Explicitly asked for">Required skills</SectionTitle>
              <div className="mt-3 space-y-1.5">
                {(analysis?.requiredSkills || []).map((s) => (
                  <div key={s.name} className="flex items-center justify-between gap-2 rounded-md border border-app-line-soft px-3 py-1.5">
                    <span className="truncate text-xs text-app-body">{s.name}</span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      <Pill>{s.category}</Pill>
                      <Pill tone="teal">needs {s.requiredProficiency}/5</Pill>
                    </span>
                  </div>
                ))}
                {!(analysis?.requiredSkills || []).length && (
                  <p className="text-xs text-app-subtle">
                    {jdDoc ? "Required skills are stored with the analysis — open Step 3 to see them compared." : "Decode to extract skills."}
                  </p>
                )}
              </div>
            </Panel>

            <Panel className="p-5">
              <SectionTitle hint="Explicit vs implied">Preferred & hidden expectations</SectionTitle>
              <div className="mt-3">
                <div className="text-[11px] font-medium uppercase tracking-wider text-app-muted">Preferred</div>
                <div className="mt-1.5">
                  <Chips items={analysis?.preferredSkills?.map((s) => s.name) || []} />
                </div>
              </div>
              <div className="mt-4">
                <div className="text-[11px] font-medium uppercase tracking-wider text-app-muted">Hidden / implied</div>
                <ul className="mt-1.5 space-y-1.5">
                  {(shown.hiddenRequirements || []).slice(0, 5).map((h, i) => (
                    <li key={i} className="rounded-md border border-violet-100 bg-violet-50/50 px-3 py-2 text-[11px] leading-4 text-violet-900 dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-violet-200">
                      <span className="font-medium">{h.text}</span>
                      {h.explanation ? ` — ${h.explanation}` : ""}
                    </li>
                  ))}
                  {!(shown.hiddenRequirements || []).length && <li className="text-xs text-app-subtle">None identified.</li>}
                </ul>
              </div>
              {!!skillDistribution.length && (
                <div className="mt-4 border-t border-app-line-soft pt-3">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-app-muted">Requirement mix</div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {skillDistribution.map(([category, count]) => (
                      <Pill key={category}>
                        {category}: {count}
                      </Pill>
                    ))}
                  </div>
                </div>
              )}
            </Panel>
          </div>

          <Panel className="p-5">
            <SectionTitle hint="Predictions for preparation — never company-confirmed facts">
              Possible interview rounds
            </SectionTitle>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {(analysis?.interviewRounds || []).map((r, i) => (
                <div key={`${r.round}-${i}`} className="rounded-md border border-app-line-soft px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-app-body-strong">{r.round}</span>
                    <Pill tone={r.likelihood === "reported" ? "violet" : "slate"}>{r.likelihood}</Pill>
                  </div>
                  <p className="mt-1 text-[11px] leading-4 text-app-muted">{r.rationale}</p>
                </div>
              ))}
              {!(analysis?.interviewRounds || []).length && (
                <p className="text-xs text-app-subtle">Decode the JD to see predicted rounds.</p>
              )}
            </div>
          </Panel>

          <Panel className="flex flex-wrap items-center gap-3 p-5">
            <p className="flex-1 text-xs leading-5 text-app-muted">
              Step 2 saved. Next, match this JD against your resume — every skill gets a required level, your evidenced
              level and an explained gap.
            </p>
            <Button onClick={() => navigate("/career-intelligence/gap")}>
              Continue to Skill Gap <LuArrowRight />
            </Button>
          </Panel>
        </div>
      )}

      {!busy && !shown && (
        <div className="mt-4">
          <Notice tone="neutral" title="What the decoder produces">
            Job identity, required vs preferred skills with per-skill proficiency, responsibilities, hidden requirements,
            keywords and predicted interview rounds — each clearly labelled as stated or inferred.
          </Notice>
        </div>
      )}
    </FadeIn>
  );
};

export default JDStepPage;
