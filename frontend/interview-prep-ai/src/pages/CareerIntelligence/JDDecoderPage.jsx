import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  LuDownload,
  LuFileText,
  LuLink2,
  LuLoaderCircle,
  LuPencil,
  LuRefreshCw,
  LuSparkles,
  LuUpload,
} from "react-icons/lu";

import { CAREER_INTELLIGENCE_API } from "../../services/careerIntelligenceServices";
import {
  Badge,
  Card,
  Chip,
  Disclaimer,
  EmptyState,
  FadeIn,
  Label,
  PrimaryButton,
  SecondaryButton,
  Section,
  Skeleton,
  StatCard,
} from "./components/ui";
import { DistributionDonut } from "./components/charts";
import {
  buildJdMarkdown,
  downloadText,
  markdownToHtmlPage,
} from "./components/exporters";

const inputTabs = [
  { key: "paste", label: "Paste JD", icon: LuPencil },
  { key: "upload", label: "Upload PDF/DOCX", icon: LuUpload },
  { key: "url", label: "Import URL", icon: LuLink2 },
];

const JDDecoderPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const existingId = searchParams.get("job");

  const [tab, setTab] = useState("paste");
  const [jdText, setJdText] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [file, setFile] = useState(null);
  const [url, setUrl] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(!!existingId);
  const [skillFilter, setSkillFilter] = useState("all");

  // Load a previously saved analysis (?job=<id>) so users can revisit work.
  useEffect(() => {
    if (!existingId) return;
    let mounted = true;
    (async () => {
      try {
        const res = await CAREER_INTELLIGENCE_API.getJd(existingId);
        if (!mounted) return;
        setAnalysis(res.data.analysis);
        setJdText(res.data.analysis.rawJobDescription || "");
        setJobTitle(res.data.analysis.jobTitle || "");
        setCompanyName(res.data.analysis.companyName || "");
      } catch {
        toast.error("Could not load that analysis.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [existingId]);

  const handleUploadExtract = async () => {
    if (!file) {
      toast.error("Choose a PDF or DOCX file first.");
      return;
    }
    setExtracting(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await CAREER_INTELLIGENCE_API.uploadJdFile(formData);
      setJdText(res.data.text);
      toast.success(`Extracted text from ${res.data.filename}. Review it below, then analyze.`);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not extract text from the file.");
    } finally {
      setExtracting(false);
    }
  };

  const handleUrlImport = async () => {
    if (!url.trim()) {
      toast.error("Enter a job posting URL first.");
      return;
    }
    setExtracting(true);
    try {
      const res = await CAREER_INTELLIGENCE_API.importJdUrl({ url: url.trim() });
      setJdText(res.data.text);
      toast.success(`Imported "${res.data.title || "page"}". Review the text below, then analyze.`);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not import that URL.");
    } finally {
      setExtracting(false);
    }
  };

  const handleAnalyze = async () => {
    if (jdText.trim().length < 40) {
      toast.error("The job description needs at least 40 characters.");
      return;
    }
    setAnalyzing(true);
    try {
      const res = await CAREER_INTELLIGENCE_API.analyzeJd({
        jdText,
        jobTitle,
        companyName,
        inputSource: tab,
        inputReference: { filename: file?.name || "", url },
      });
      setAnalysis(res.data.analysis);
      toast.success(res.data.cached ? "Loaded your recent identical analysis." : "Job description decoded and saved.");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Analysis failed — please try again.");
    } finally {
      setAnalyzing(false);
    }
  };

  const handleExport = (format) => {
    if (!analysis) return;
    const md = buildJdMarkdown(analysis);
    const base = `intervyoprep-jd-${(analysis.jobTitle || "analysis").replace(/\s+/g, "-").toLowerCase()}`;
    if (format === "html") downloadText(`${base}.html`, markdownToHtmlPage("JD Decoder Report", md), "text/html");
    else downloadText(`${base}.md`, md);
    toast.success("Report downloaded.");
  };

  const distribution = useMemo(() => {
    if (!analysis) return [];
    const all = [...(analysis.requiredSkills || []), ...(analysis.preferredSkills || [])];
    const byCategory = new Map();
    for (const s of all) {
      const key = s.category || "Other";
      byCategory.set(key, (byCategory.get(key) || 0) + 1);
    }
    return [...byCategory.entries()].map(([name, count]) => ({ name, count }));
  }, [analysis]);

  const filteredRequired = useMemo(() => {
    if (!analysis) return [];
    return analysis.requiredSkills || [];
  }, [analysis]);

  return (
    <FadeIn className="space-y-6">
      {/* ---------- Input area ---------- */}
      <Card accent className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-app-heading">Job description input</h2>
            <p className="mt-1 text-sm text-app-muted-strong">
              Paste text, upload a PDF/DOCX, or import a public URL — you can edit everything before analysis.
            </p>
          </div>
          <div className="flex gap-1.5">
            {inputTabs.map((t) => {
              const Icon = t.icon;
              return (
                <Chip key={t.key} active={tab === t.key} onClick={() => setTab(t.key)}>
                  <span className="inline-flex items-center gap-1.5">
                    <Icon className="text-xs" /> {t.label}
                  </span>
                </Chip>
              );
            })}
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <Label>Job title</Label>
            <input
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="e.g. Senior Frontend Engineer"
              className="mt-1.5 h-10 w-full rounded-md border border-app-line bg-app-surface px-3 text-sm text-app-heading outline-none transition focus:border-[#08A48D] focus:ring-2 focus:ring-[#08A48D]/15"
            />
          </div>
          <div>
            <Label>Company name</Label>
            <input
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="e.g. Acme Corp"
              className="mt-1.5 h-10 w-full rounded-md border border-app-line bg-app-surface px-3 text-sm text-app-heading outline-none transition focus:border-[#08A48D] focus:ring-2 focus:ring-[#08A48D]/15"
            />
          </div>
        </div>

        {tab === "upload" && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <input
              type="file"
              accept=".pdf,.docx,.doc"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="text-xs text-app-muted file:mr-3 file:rounded-md file:border-0 file:bg-[#08A48D]/10 file:px-3 file:py-2 file:text-xs file:font-medium file:text-app-accent"
            />
            <SecondaryButton onClick={handleUploadExtract} disabled={extracting}>
              {extracting ? <LuLoaderCircle className="animate-spin" /> : <LuFileText />} Extract text
            </SecondaryButton>
          </div>
        )}

        {tab === "url" && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://company.com/jobs/role"
              className="h-10 min-w-[260px] flex-1 rounded-md border border-app-line bg-app-surface px-3 text-sm text-app-heading outline-none transition focus:border-[#08A48D] focus:ring-2 focus:ring-[#08A48D]/15"
            />
            <SecondaryButton onClick={handleUrlImport} disabled={extracting}>
              {extracting ? <LuLoaderCircle className="animate-spin" /> : <LuLink2 />} Import
            </SecondaryButton>
            <p className="w-full text-[11px] text-app-subtle">
              Only public http/https pages are fetched — private addresses are blocked for security.
            </p>
          </div>
        )}

        <div className="mt-4">
          <Label>Job description text (editable)</Label>
          <textarea
            value={jdText}
            onChange={(e) => setJdText(e.target.value)}
            rows={9}
            placeholder="Paste the full job description here…"
            className="mt-1.5 w-full resize-y rounded-md border border-app-line bg-app-surface px-3.5 py-3 text-sm leading-6 text-app-heading outline-none transition placeholder:text-app-subtle focus:border-[#08A48D] focus:ring-2 focus:ring-[#08A48D]/15"
          />
          <div className="mt-1 text-[11px] tabular-nums text-app-subtle">{jdText.length} characters</div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <PrimaryButton onClick={handleAnalyze} disabled={analyzing}>
            {analyzing ? <LuLoaderCircle className="animate-spin" /> : <LuSparkles />}
            {analysis ? "Re-analyze & save" : "Analyze & save"}
          </PrimaryButton>
          {analysis && (
            <>
              <SecondaryButton onClick={() => handleExport("md")}>
                <LuDownload /> Export .md
              </SecondaryButton>
              <SecondaryButton onClick={() => handleExport("html")}>
                <LuDownload /> Export .html
              </SecondaryButton>
              <PrimaryButton
                className="ml-auto"
                onClick={() => navigate(`/career-intelligence/skill-gap?job=${analysis._id}`)}
              >
                Next: Skill Gap Radar →
              </PrimaryButton>
            </>
          )}
        </div>
      </Card>

      {/* ---------- Results ---------- */}
      {loading && (
        <Card className="p-6">
          <Skeleton rows={6} />
        </Card>
      )}

      {!loading && !analysis && (
        <EmptyState
          title="Your decoded JD will appear here"
          detail="Requirements, complexity scoring, interview topics and generated questions — all separated into explicit vs AI-inferred, with explanations for every score."
        />
      )}

      {analysis && (
        <>
          <Disclaimer>{analysis.disclaimer}</Disclaimer>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Complexity score" value={`${analysis.complexityScore?.score ?? 0}/100`} sub={analysis.complexityScore?.level} />
            <StatCard label="Required skills" value={analysis.requiredSkills?.length ?? 0} sub={`${analysis.preferredSkills?.length ?? 0} preferred`} />
            <StatCard label="Role category" value={analysis.roleCategory?.name || "—"} sub={analysis.experienceAssessment?.level} />
            <StatCard label="Experience" value={analysis.experienceRequirement || "—"} sub={analysis.workArrangement || analysis.location || ""} />
          </div>

          <Card className="p-6">
            <Label>Why this complexity score?</Label>
            <p className="mt-2 text-sm leading-6 text-app-muted-strong">{analysis.complexityScore?.explanation}</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {(analysis.complexityScore?.factors || []).map((f) => (
                <div key={f.label} className="flex items-center justify-between rounded-md border border-app-line-soft bg-app-surface-2 px-3 py-2 text-xs">
                  <span className="text-app-muted-strong">{f.label}</span>
                  <span className="font-medium tabular-nums text-app-heading">{f.value} · w{f.weight}</span>
                </div>
              ))}
            </div>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-6">
              <Label>Technical skill distribution</Label>
              <div className="mt-4">
                <DistributionDonut segments={distribution} />
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label>Required vs preferred skills</Label>
                <div className="flex gap-1.5">
                  <Chip active={skillFilter === "all"} onClick={() => setSkillFilter("all")}>All</Chip>
                  <Chip active={skillFilter === "required"} onClick={() => setSkillFilter("required")}>Required</Chip>
                  <Chip active={skillFilter === "preferred"} onClick={() => setSkillFilter("preferred")}>Preferred</Chip>
                </div>
              </div>
              <div className="mt-4 space-y-4">
                {(skillFilter === "all" || skillFilter === "required") && (
                  <div>
                    <div className="text-[11px] font-medium uppercase tracking-wider text-app-accent">Required</div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {filteredRequired.map((s) => (
                        <Badge key={s.name} tone="teal">{s.name} · {s.requiredProficiency}/5</Badge>
                      ))}
                      {!filteredRequired.length && <span className="text-xs text-app-subtle">None listed</span>}
                    </div>
                  </div>
                )}
                {(skillFilter === "all" || skillFilter === "preferred") && (
                  <div>
                    <div className="text-[11px] font-medium uppercase tracking-wider text-app-muted">Preferred</div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {(analysis.preferredSkills || []).map((s) => (
                        <Badge key={s.name}>{s.name}</Badge>
                      ))}
                      {!(analysis.preferredSkills || []).length && (
                        <span className="text-xs text-app-subtle">None listed</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </Card>
          </div>

          <Section title="Responsibilities & deliverables">
            <ul className="space-y-2">
              {(analysis.responsibilities || []).map((r) => (
                <li key={r} className="flex items-start gap-2 text-sm leading-6 text-app-muted-strong">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#08A48D]" /> {r}
                </li>
              ))}
              {(analysis.deliverables || []).map((r) => (
                <li key={r} className="flex items-start gap-2 text-sm leading-6 text-app-muted-strong">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0dc4a8]" /> {r}
                </li>
              ))}
              {!(analysis.responsibilities || []).length && !(analysis.deliverables || []).length && (
                <li className="text-xs text-app-subtle">None extracted.</li>
              )}
            </ul>
          </Section>

          <Section title={`Hidden & implied requirements (${analysis.hiddenRequirements?.length ?? 0})`} defaultOpen={false}>
            <div className="space-y-3">
              {(analysis.hiddenRequirements || []).map((h) => (
                <div key={h.text} className="rounded-md border border-app-line-soft bg-app-surface-2 px-4 py-3">
                  <div className="text-sm font-medium text-app-body-strong">{h.text}</div>
                  <div className="mt-1 text-xs leading-5 text-app-muted">{h.explanation}</div>
                </div>
              ))}
              {!(analysis.hiddenRequirements || []).length && (
                <p className="text-xs text-app-subtle">Nothing implied beyond the explicit requirements.</p>
              )}
            </div>
          </Section>

          <Section title="Most important requirements & interview topics">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Top requirements</Label>
                <ol className="mt-2 space-y-2">
                  {(analysis.mostImportantRequirements || []).map((r, i) => (
                    <li key={r.text} className="text-sm leading-6 text-app-muted-strong">
                      <span className="font-semibold text-app-heading">{i + 1}.</span> {r.text}
                      <div className="text-xs text-app-subtle">{r.reason}</div>
                    </li>
                  ))}
                </ol>
              </div>
              <div>
                <Label>Potential interview topics (AI-inferred)</Label>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(analysis.inferredInterviewTopics || []).map((t) => (
                    <Badge key={t}>{t}</Badge>
                  ))}
                </div>
              </div>
            </div>
          </Section>

          <Section title={`Potential interview rounds — predictions (${analysis.interviewRounds?.length ?? 0})`} defaultOpen={false}>
            <div className="space-y-2.5">
              {(analysis.interviewRounds || []).map((r) => (
                <div key={r.round} className="flex items-start justify-between gap-3 rounded-md border border-app-line-soft px-4 py-3">
                  <div>
                    <div className="text-sm font-medium text-app-body-strong">{r.round}</div>
                    <div className="mt-0.5 text-xs leading-5 text-app-muted">{r.rationale}</div>
                  </div>
                  <Badge tone={r.likelihood === "reported" ? "violet" : "slate"}>{r.likelihood}</Badge>
                </div>
              ))}
            </div>
          </Section>

          <Section title={`Technical questions (AI-generated · ${analysis.technicalQuestions?.length ?? 0})`} defaultOpen={false}>
            <div className="space-y-2.5">
              {(analysis.technicalQuestions || []).map((q) => (
                <div key={q.question} className="rounded-md border border-app-line-soft px-4 py-3">
                  <div className="text-sm leading-6 text-app-body">{q.question}</div>
                  <div className="mt-1.5 flex gap-1.5">
                    <Badge>{q.topic || "general"}</Badge>
                    <Badge tone={q.difficulty === "hard" ? "red" : q.difficulty === "easy" ? "green" : "violet"}>{q.difficulty}</Badge>
                  </div>
                </div>
              ))}
            </div>
          </Section>

          <Section title={`HR questions & resume keywords`} defaultOpen={false}>
            <Label>HR questions</Label>
            <ul className="mt-2 space-y-1.5">
              {(analysis.hrQuestions || []).map((q) => (
                <li key={q} className="text-sm leading-6 text-app-muted-strong">• {q}</li>
              ))}
            </ul>
            <Label className="mt-5">Resume keyword recommendations</Label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(analysis.resumeKeywords || []).map((k) => (
                <Badge key={k} tone="teal">{k}</Badge>
              ))}
            </div>
          </Section>

          <Card className="flex flex-wrap items-center gap-3 p-5">
            <LuRefreshCw className="text-app-accent" />
            <p className="flex-1 text-xs leading-5 text-app-muted">
              Every analysis is saved to your account — revisit it any time from Saved Reports. Edit the
              text above and hit “Re-analyze” to create a new version.
            </p>
            <PrimaryButton onClick={() => navigate(`/career-intelligence/skill-gap?job=${analysis._id}`)}>
              Compare with my profile →
            </PrimaryButton>
          </Card>
        </>
      )}
    </FadeIn>
  );
};

export default JDDecoderPage;
