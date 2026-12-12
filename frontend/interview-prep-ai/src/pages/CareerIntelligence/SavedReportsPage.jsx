import React, { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  LuDownload,
  LuFileText,
  LuLoaderCircle,
  LuPlus,
  LuSparkles,
  LuTrash2,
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
  Skeleton,
} from "./components/ui";

const listTabs = [
  { key: "reports", label: "Reports" },
  { key: "jd", label: "JD analyses" },
  { key: "skills", label: "Skill assessments" },
  { key: "research", label: "Company research" },
  { key: "roadmaps", label: "Roadmaps" },
];

const SavedReportsPage = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [tab, setTab] = useState(location.state?.generate ? "reports" : "reports");
  const [showGenerate, setShowGenerate] = useState(!!location.state?.generate);
  const [loading, setLoading] = useState(true);
  const [reports, setReports] = useState({ items: [], total: 0, page: 1, limit: 10 });
  const [jdList, setJdList] = useState([]);
  const [skillList, setSkillList] = useState([]);
  const [researchList, setResearchList] = useState([]);
  const [roadmapList, setRoadmapList] = useState([]);
  const [genForm, setGenForm] = useState({ jobAnalysisId: "", skillAssessmentId: "", companyResearchId: "", roadmapId: "" });
  const [generating, setGenerating] = useState(false);
  const [openReport, setOpenReport] = useState(null);

  const loadAll = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const [repRes, jdRes, skillRes, resRes, roadRes] = await Promise.all([
        CAREER_INTELLIGENCE_API.listReports({ page, limit: 10 }),
        CAREER_INTELLIGENCE_API.listJd({ limit: 50 }),
        CAREER_INTELLIGENCE_API.listSkillGaps(),
        CAREER_INTELLIGENCE_API.listResearch(),
        CAREER_INTELLIGENCE_API.listRoadmaps(),
      ]);
      setReports(repRes.data);
      setJdList(jdRes.data.items || []);
      setSkillList(skillRes.data.items || []);
      setResearchList(resRes.data.items || []);
      setRoadmapList(roadRes.data.items || []);
      setGenForm((f) => ({
        ...f,
        jobAnalysisId: f.jobAnalysisId || jdRes.data.items?.[0]?._id || "",
        skillAssessmentId: f.skillAssessmentId || skillRes.data.items?.[0]?._id || "",
        companyResearchId: f.companyResearchId || resRes.data.items?.[0]?._id || "",
        roadmapId: f.roadmapId || roadRes.data.items?.[0]?._id || "",
      }));
    } catch {
      toast.error("Could not load your saved work.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleGenerate = async () => {
    if (!genForm.jobAnalysisId) {
      toast.error("Pick at least a job description.");
      return;
    }
    setGenerating(true);
    try {
      const res = await CAREER_INTELLIGENCE_API.createReport({
        ...genForm,
        skillAssessmentId: genForm.skillAssessmentId || null,
        companyResearchId: genForm.companyResearchId || null,
        roadmapId: genForm.roadmapId || null,
      });
      toast.success(`Report v${res.data.report.version} generated — earlier versions are preserved.`);
      setShowGenerate(false);
      setOpenReport(res.data.report);
      loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Report generation failed.");
    } finally {
      setGenerating(false);
    }
  };

  const openDetail = async (item) => {
    try {
      const res = await CAREER_INTELLIGENCE_API.getReport(item._id);
      setOpenReport(res.data.report);
    } catch {
      toast.error("Could not open that report.");
    }
  };

  const handleDeleteJd = async (item) => {
    if (!window.confirm(`Delete "${item.jobTitle || "this analysis"}" and all dependent records?`)) return;
    try {
      await CAREER_INTELLIGENCE_API.deleteJd(item._id);
      toast.success("Analysis deleted.");
      loadAll();
    } catch {
      toast.error("Could not delete the analysis.");
    }
  };

  return (
    <FadeIn className="space-y-6">
      <Card accent className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-app-heading">Your saved work</h2>
          <p className="mt-1 text-sm text-app-muted-strong">
            Every analysis is preserved with version history — nothing is silently overwritten.
          </p>
        </div>
        <PrimaryButton onClick={() => setShowGenerate((s) => !s)}>
          <LuPlus /> {showGenerate ? "Hide generator" : "Generate report"}
        </PrimaryButton>
      </Card>

      {showGenerate && (
        <Card className="p-6">
          <Label>Generate a unified Career Intelligence Report</Label>
          <p className="mt-1 text-xs leading-5 text-app-muted">
            Reports bundle your JD analysis, skill gaps, company research and roadmap into one
            document. Each generation creates a new version — earlier versions stay listed below.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { key: "jobAnalysisId", label: "JD analysis *", list: jdList, render: (i) => `${i.jobTitle || "Untitled"} — ${i.companyName || "?"}` },
              { key: "skillAssessmentId", label: "Skill assessment", list: skillList, render: (i) => `${i.readinessScore}% ready` },
              { key: "companyResearchId", label: "Company research", list: researchList, render: (i) => `${i.companyName} (${i.researchStatus})` },
              { key: "roadmapId", label: "Roadmap", list: roadmapList, render: (i) => `${i.duration}-day · ${i.completionPercentage}%` },
            ].map(({ key, label, list, render }) => (
              <div key={key}>
                <Label>{label}</Label>
                <select
                  value={genForm[key]}
                  onChange={(e) => setGenForm((f) => ({ ...f, [key]: e.target.value }))}
                  className="mt-1.5 h-10 w-full rounded-md border border-app-line bg-app-surface px-3 text-sm text-app-heading outline-none focus:border-[#08A48D] focus:ring-2 focus:ring-[#08A48D]/15"
                >
                  <option value="">None</option>
                  {list.map((i) => (
                    <option key={i._id} value={i._id}>{render(i)}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          <PrimaryButton className="mt-5" onClick={handleGenerate} disabled={generating}>
            {generating ? <LuLoaderCircle className="animate-spin" /> : <LuSparkles />} Generate report
          </PrimaryButton>
        </Card>
      )}

      {openReport && (
        <Card className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-app-heading">{openReport.title}</h3>
                <Badge tone="teal">v{openReport.version}</Badge>
                {openReport.stale && <Badge tone="red">stale — sources changed</Badge>}
              </div>
              <div className="mt-1 text-xs text-app-muted">
                Generated {new Date(openReport.createdAt).toLocaleString()}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {["md", "html", "json"].map((format) => (
                <a
                  key={format}
                  href={CAREER_INTELLIGENCE_API.exportReportUrl(openReport._id, format)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-app-line bg-app-surface px-3.5 text-xs font-medium text-app-body transition-colors hover:border-[#08A48D]/40 hover:text-app-accent"
                >
                  <LuDownload /> .{format}
                </a>
              ))}
              <SecondaryButton className="h-9 px-3 text-xs" onClick={() => setOpenReport(null)}>Close</SecondaryButton>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <Label>Executive summary</Label>
              <p className="mt-1.5 text-sm leading-6 text-app-muted-strong">{openReport.reportData?.executiveSummary || "—"}</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Role summary</Label>
                <p className="mt-1.5 text-xs leading-5 text-app-muted-strong">{openReport.reportData?.roleSummary || "—"}</p>
              </div>
              <div>
                <Label>Research summary</Label>
                <p className="mt-1.5 text-xs leading-5 text-app-muted-strong">{openReport.reportData?.researchSummary || "—"}</p>
              </div>
            </div>
            <div>
              <Label>Readiness: {openReport.reportData?.readiness?.score ?? 0}%</Label>
              <p className="mt-1.5 text-xs leading-5 text-app-muted-strong">{openReport.reportData?.readiness?.explanation}</p>
            </div>
            <div>
              <Label>Preparation checklist</Label>
              <ul className="mt-1.5 space-y-1.5">
                {(openReport.reportData?.checklist || []).map((c) => (
                  <li key={c} className="flex items-start gap-2 text-xs leading-5 text-app-muted-strong">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#08A48D]" /> {c}
                  </li>
                ))}
              </ul>
            </div>
            {!!openReport.reportData?.possibleRounds?.length && (
              <div>
                <Label>Possible interview rounds (predictions)</Label>
                <div className="mt-1.5 space-y-1">
                  {openReport.reportData.possibleRounds.map((r) => (
                    <div key={r.round} className="text-xs leading-5 text-app-muted-strong">
                      <span className="font-medium text-app-body-strong">{r.round}</span> — {r.likelihood}: {r.rationale}
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Technical questions</Label>
                <ul className="mt-1.5 space-y-1">
                  {(openReport.reportData?.technicalQuestions || []).slice(0, 10).map((q) => (
                    <li key={q} className="text-xs leading-5 text-app-muted-strong">• {q}</li>
                  ))}
                </ul>
              </div>
              <div>
                <Label>HR questions</Label>
                <ul className="mt-1.5 space-y-1">
                  {(openReport.reportData?.hrQuestions || []).slice(0, 10).map((q) => (
                    <li key={q} className="text-xs leading-5 text-app-muted-strong">• {q}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </Card>
      )}

      <div className="flex flex-wrap gap-1.5">
        {listTabs.map((t) => (
          <Chip key={t.key} active={tab === t.key} onClick={() => setTab(t.key)}>
            {t.label}
          </Chip>
        ))}
      </div>

      {loading && (
        <Card className="p-6">
          <Skeleton rows={5} />
        </Card>
      )}

      {!loading && tab === "reports" && (
        <Card className="divide-y divide-app-line-soft">
          {(reports.items || []).length === 0 ? (
            <EmptyState
              title="No reports yet"
              detail="Generate your first unified Career Intelligence Report — each version is kept forever."
              action={<PrimaryButton onClick={() => setShowGenerate(true)}>Generate report</PrimaryButton>}
            />
          ) : (
            (reports.items || []).map((item) => (
              <div key={item._id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium text-app-heading">{item.title}</span>
                    <Badge tone="teal">v{item.version}</Badge>
                    {item.stale && <Badge tone="red">stale</Badge>}
                  </div>
                  <div className="mt-0.5 text-xs text-app-muted">
                    {item.jobAnalysis?.jobTitle || "—"} @ {item.jobAnalysis?.companyName || "—"} ·{" "}
                    {new Date(item.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <div className="flex gap-2">
                  <SecondaryButton className="h-8 px-3 text-xs" onClick={() => openDetail(item)}>
                    <LuFileText /> Open
                  </SecondaryButton>
                  <a
                    href={CAREER_INTELLIGENCE_API.exportReportUrl(item._id, "md")}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-app-line bg-app-surface px-3 text-xs font-medium text-app-body transition-colors hover:border-[#08A48D]/40 hover:text-app-accent"
                  >
                    <LuDownload /> .md
                  </a>
                </div>
              </div>
            ))
          )}
          {reports.total > reports.limit && (
            <div className="flex items-center justify-between px-5 py-4">
              <span className="text-xs text-app-muted">
                Page {reports.page} of {Math.ceil(reports.total / reports.limit)} · {reports.total} reports
              </span>
              <div className="flex gap-2">
                <SecondaryButton
                  className="h-8 px-3 text-xs"
                  disabled={reports.page <= 1}
                  onClick={() => loadAll(reports.page - 1)}
                >
                  Previous
                </SecondaryButton>
                <SecondaryButton
                  className="h-8 px-3 text-xs"
                  disabled={reports.page >= Math.ceil(reports.total / reports.limit)}
                  onClick={() => loadAll(reports.page + 1)}
                >
                  Next
                </SecondaryButton>
              </div>
            </div>
          )}
        </Card>
      )}

      {!loading && tab === "jd" && (
        <Card className="divide-y divide-app-line-soft">
          {(jdList || []).length === 0 ? (
            <EmptyState title="No JD analyses saved" action={<PrimaryButton onClick={() => navigate("/career-intelligence/jd-decoder")}>Decode a JD</PrimaryButton>} />
          ) : (
            jdList.map((item) => (
              <div key={item._id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div>
                  <div className="text-sm font-medium text-app-heading">{item.jobTitle || "Untitled role"}</div>
                  <div className="mt-0.5 text-xs text-app-muted">
                    {item.companyName || "—"} · {item.inputSource} · {new Date(item.createdAt).toLocaleDateString()} ·
                    complexity {item.complexityScore?.score ?? "—"}/100
                  </div>
                </div>
                <div className="flex gap-2">
                  <SecondaryButton className="h-8 px-3 text-xs" onClick={() => navigate(`/career-intelligence/jd-decoder?job=${item._id}`)}>
                    Open
                  </SecondaryButton>
                  <button
                    type="button"
                    onClick={() => handleDeleteJd(item)}
                    className="flex h-8 w-8 items-center justify-center rounded-md border border-app-line text-app-subtle transition-colors hover:border-rose-200 dark:border-rose-800/70 hover:text-rose-600 dark:text-rose-400"
                    aria-label="Delete analysis"
                  >
                    <LuTrash2 className="text-xs" />
                  </button>
                </div>
              </div>
            ))
          )}
        </Card>
      )}

      {!loading && tab === "skills" && (
        <Card className="divide-y divide-app-line-soft">
          {(skillList || []).length === 0 ? (
            <EmptyState title="No skill assessments yet" action={<PrimaryButton onClick={() => navigate("/career-intelligence/skill-gap")}>Run Skill Gap Radar</PrimaryButton>} />
          ) : (
            skillList.map((item) => (
              <div key={item._id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div>
                  <div className="text-sm font-medium text-app-heading">
                    {item.jobAnalysis?.jobTitle || "Assessment"} @ {item.jobAnalysis?.companyName || "—"}
                  </div>
                  <div className="mt-0.5 text-xs text-app-muted">
                    {item.skillCount} skills · {item.resumeProvided ? "resume used" : "no resume"} ·{" "}
                    {new Date(item.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone="teal">{item.readinessScore}% ready</Badge>
                  <SecondaryButton className="h-8 px-3 text-xs" onClick={() => navigate(`/career-intelligence/skill-gap?assessment=${item._id}`)}>
                    Open
                  </SecondaryButton>
                </div>
              </div>
            ))
          )}
        </Card>
      )}

      {!loading && tab === "research" && (
        <Card className="divide-y divide-app-line-soft">
          {(researchList || []).length === 0 ? (
            <EmptyState title="No company research saved" action={<PrimaryButton onClick={() => navigate("/career-intelligence/company")}>Research a company</PrimaryButton>} />
          ) : (
            researchList.map((item) => (
              <div key={item._id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div>
                  <div className="text-sm font-medium text-app-heading">{item.companyName}</div>
                  <div className="mt-0.5 text-xs text-app-muted">
                    {item.jobTitle || "General"} · {item.researchStatus} ·{" "}
                    {new Date(item.researchDate).toLocaleDateString()} · {item.sources?.length ?? 0} sources
                  </div>
                </div>
                <SecondaryButton className="h-8 px-3 text-xs" onClick={() => navigate(`/career-intelligence/company?research=${item._id}`)}>
                  Open
                </SecondaryButton>
              </div>
            ))
          )}
        </Card>
      )}

      {!loading && tab === "roadmaps" && (
        <Card className="divide-y divide-app-line-soft">
          {(roadmapList || []).length === 0 ? (
            <EmptyState title="No roadmaps yet" action={<PrimaryButton onClick={() => navigate("/career-intelligence/roadmap")}>Build a roadmap</PrimaryButton>} />
          ) : (
            roadmapList.map((item) => (
              <div key={item._id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div>
                  <div className="text-sm font-medium text-app-heading">
                    {item.jobAnalysis?.jobTitle || "Roadmap"} @ {item.jobAnalysis?.companyName || "—"}
                  </div>
                  <div className="mt-0.5 text-xs text-app-muted">
                    {item.duration} days · {new Date(item.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone="teal">{item.completionPercentage}% done</Badge>
                  <SecondaryButton className="h-8 px-3 text-xs" onClick={() => navigate("/career-intelligence/roadmap")}>
                    Open
                  </SecondaryButton>
                </div>
              </div>
            ))
          )}
        </Card>
      )}
    </FadeIn>
  );
};

export default SavedReportsPage;
