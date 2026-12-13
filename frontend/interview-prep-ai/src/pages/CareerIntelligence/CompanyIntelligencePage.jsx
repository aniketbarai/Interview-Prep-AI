import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  LuBuilding2,
  LuExternalLink,
  LuLoaderCircle,
  LuRefreshCw,
  LuSearch,
  LuShieldCheck,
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
} from "./components/ui";

const questionTabs = [
  { key: "technical", label: "Technical" },
  { key: "hr", label: "HR" },
  { key: "company", label: "Company" },
  { key: "resumeBased", label: "From your resume" },
  { key: "projectBased", label: "Projects" },
  { key: "toAsk", label: "Ask the interviewer" },
];

const sourceTypeTone = (t) =>
  t === "verified" ? "green" : t === "candidateReported" ? "violet" : "slate";

const CompanyIntelligencePage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [form, setForm] = useState({
    companyName: "",
    companyWebsite: "",
    jobTitle: "",
    location: "",
    targetInterviewDate: "",
    jobAnalysisId: searchParams.get("job") || "",
  });
  const [jdList, setJdList] = useState([]);
  const [researching, setResearching] = useState(false);
  const [research, setResearch] = useState(null);
  const [qTab, setQTab] = useState("technical");

  useEffect(() => {
    CAREER_INTELLIGENCE_API.listJd({ limit: 50 })
      .then((res) => setJdList(res.data.items || []))
      .catch(() => {});
    const researchId = searchParams.get("research");
    if (researchId) {
      CAREER_INTELLIGENCE_API.getResearch(researchId)
        .then((res) => setResearch(res.data.research))
        .catch(() => toast.error("Could not load that research."));
    }
  }, [searchParams]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleResearch = async (refresh = false) => {
    if (!form.companyName.trim()) {
      toast.error("Enter a company name first.");
      return;
    }
    setResearching(true);
    try {
      const res = await CAREER_INTELLIGENCE_API.researchCompany({
        ...form,
        jobAnalysisId: form.jobAnalysisId || null,
        refresh,
      });
      setResearch(res.data.research);
      toast.success(
        res.data.cached && !refresh
          ? "Loaded recent research (7-day cache)."
          : "Company research complete and saved."
      );
    } catch (err) {
      toast.error(err?.response?.data?.message || "Research failed — please try again.");
    } finally {
      setResearching(false);
    }
  };

  return (
    <FadeIn className="space-y-6">
      {/* ---------- Input ---------- */}
      <Card accent className="p-6">
        <h2 className="text-lg font-semibold tracking-tight text-app-heading">Company research</h2>
        <p className="mt-1 text-sm text-app-muted-strong">
          Gathers public information from official sources where reachable and clearly labels every
          AI-generated prediction. Nothing is presented as a confirmed company fact without a source.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <Label>Company name *</Label>
            <input
              value={form.companyName}
              onChange={set("companyName")}
              placeholder="e.g. Acme Corp"
              className="mt-1.5 h-10 w-full rounded-md border border-app-line bg-app-surface px-3 text-sm text-app-heading outline-none transition focus:border-[#08A48D] focus:ring-2 focus:ring-[#08A48D]/15"
            />
          </div>
          <div>
            <Label>Company website</Label>
            <input
              value={form.companyWebsite}
              onChange={set("companyWebsite")}
              placeholder="https://acme.com"
              className="mt-1.5 h-10 w-full rounded-md border border-app-line bg-app-surface px-3 text-sm text-app-heading outline-none transition focus:border-[#08A48D] focus:ring-2 focus:ring-[#08A48D]/15"
            />
          </div>
          <div>
            <Label>Job title</Label>
            <input
              value={form.jobTitle}
              onChange={set("jobTitle")}
              placeholder="e.g. Backend Engineer"
              className="mt-1.5 h-10 w-full rounded-md border border-app-line bg-app-surface px-3 text-sm text-app-heading outline-none transition focus:border-[#08A48D] focus:ring-2 focus:ring-[#08A48D]/15"
            />
          </div>
          <div>
            <Label>Location</Label>
            <input
              value={form.location}
              onChange={set("location")}
              placeholder="e.g. Mumbai / Remote"
              className="mt-1.5 h-10 w-full rounded-md border border-app-line bg-app-surface px-3 text-sm text-app-heading outline-none transition focus:border-[#08A48D] focus:ring-2 focus:ring-[#08A48D]/15"
            />
          </div>
          <div>
            <Label>Interview date (optional)</Label>
            <input
              type="date"
              value={form.targetInterviewDate}
              onChange={set("targetInterviewDate")}
              className="mt-1.5 h-10 w-full rounded-md border border-app-line bg-app-surface px-3 text-sm text-app-heading outline-none transition focus:border-[#08A48D] focus:ring-2 focus:ring-[#08A48D]/15"
            />
          </div>
          <div>
            <Label>Linked JD (personalises the research)</Label>
            <select
              value={form.jobAnalysisId}
              onChange={set("jobAnalysisId")}
              className="mt-1.5 h-10 w-full rounded-md border border-app-line bg-app-surface px-3 text-sm text-app-heading outline-none transition focus:border-[#08A48D] focus:ring-2 focus:ring-[#08A48D]/15"
            >
              <option value="">None</option>
              {jdList.map((jd) => (
                <option key={jd._id} value={jd._id}>
                  {jd.jobTitle || "Untitled"} — {jd.companyName || "Unknown"}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <PrimaryButton onClick={() => handleResearch(false)} disabled={researching}>
            {researching ? <LuLoaderCircle className="animate-spin" /> : <LuSearch />} Research company
          </PrimaryButton>
          {research && (
            <>
              <SecondaryButton onClick={() => handleResearch(true)} disabled={researching}>
                <LuRefreshCw /> Re-research (ignore cache)
              </SecondaryButton>
              <PrimaryButton
                className="ml-auto"
                onClick={() => navigate("/career-intelligence/reports", { state: { generate: true } })}
              >
                Generate full report →
              </PrimaryButton>
            </>
          )}
        </div>
      </Card>

      {/* ---------- Results ---------- */}
      {researching && (
        <Card className="p-6">
          <Skeleton rows={6} />
        </Card>
      )}

      {!researching && !research && (
        <EmptyState
          title="Research findings with source links will appear here"
          detail="Company overview, verified findings, tech-stack evidence, predicted interview rounds and tailored question banks — every claim traceable or explicitly labelled as an AI prediction."
        />
      )}

      {research && (
        <>
          <Disclaimer>{research.disclaimer}</Disclaimer>

          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={research.researchStatus === "full" ? "green" : research.researchStatus === "partial" ? "violet" : "slate"}>
              <LuShieldCheck className="text-xs" />
              {research.researchStatus === "full"
                ? "Official sources verified"
                : research.researchStatus === "partial"
                  ? "Limited sources available"
                  : "No sources reachable — AI predictions only"}
            </Badge>
            <Badge>Researched {new Date(research.researchDate).toLocaleDateString()}</Badge>
            <Badge>{research.sources?.length ?? 0} source{(research.sources?.length ?? 0) === 1 ? "" : "s"}</Badge>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="p-6 lg:col-span-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#08A48D]/10 text-app-accent ring-1 ring-app-accent/25">
                  <LuBuilding2 />
                </div>
                <div>
                  <h2 className="text-lg font-semibold tracking-tight text-app-heading">{research.companyName}</h2>
                  <div className="text-xs text-app-muted">
                    {research.overview?.industry || "Industry unknown"} · {research.jobTitle || "General research"}
                  </div>
                </div>
              </div>
              <p className="mt-4 text-sm leading-6 text-app-muted-strong">{research.overview?.summary || "No summary available."}</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-md border border-app-line-soft bg-app-surface-2 px-4 py-3">
                  <Label>Business model</Label>
                  <p className="mt-1 text-xs leading-5 text-app-muted-strong">{research.overview?.businessModel || "—"}</p>
                </div>
                <div className="rounded-md border border-app-line-soft bg-app-surface-2 px-4 py-3">
                  <Label>Mission / values</Label>
                  <p className="mt-1 text-xs leading-5 text-app-muted-strong">
                    {research.overview?.mission || "—"}
                    {!!research.overview?.values?.length && ` · ${research.overview.values.join(", ")}`}
                  </p>
                </div>
              </div>
              {!!research.overview?.products?.length && (
                <div className="mt-4">
                  <Label>Products & services</Label>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {research.overview.products.map((p) => (
                      <Badge key={p}>{p}</Badge>
                    ))}
                  </div>
                </div>
              )}
            </Card>

            <Card className="p-6">
              <Label>Preparation scorecard</Label>
              <div className="mt-3 text-4xl font-semibold tracking-tight text-app-heading">
                {research.scorecard?.overall ?? 0}
                <span className="text-base font-normal text-app-subtle">/100</span>
              </div>
              <p className="mt-1.5 text-xs leading-5 text-app-muted">{research.scorecard?.explanation}</p>
              <div className="mt-4 space-y-2">
                {(research.scorecard?.items || []).map((i) => (
                  <div key={i.name}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-app-muted-strong">{i.name}</span>
                      <span className="tabular-nums font-medium text-app-heading">{i.score}</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-app-surface-3">
                      <div className="h-full rounded-full bg-[#08A48D]" style={{ width: `${i.score}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Section title={`Research findings (${research.findings?.length ?? 0})`}>
            <div className="space-y-2.5">
              {(research.findings || []).map((f, i) => (
                <div key={`${f.claim}-${i}`} className="flex items-start justify-between gap-3 rounded-md border border-app-line-soft px-4 py-3">
                  <div>
                    <div className="text-sm leading-6 text-app-body">{f.claim}</div>
                    <div className="mt-1 text-[11px] text-app-subtle">
                      {f.category}
                      {f.sourceIndex >= 0 && research.sources?.[f.sourceIndex] && (
                        <> · source: <a href={research.sources[f.sourceIndex].url} target="_blank" rel="noreferrer" className="text-app-accent underline">{research.sources[f.sourceIndex].title || "link"}</a></>
                      )}
                    </div>
                  </div>
                  <Badge tone={sourceTypeTone(f.sourceType)}>{f.sourceType}</Badge>
                </div>
              ))}
              {!(research.findings || []).length && (
                <p className="text-xs text-app-subtle">No findings recorded.</p>
              )}
            </div>
          </Section>

          <div className="grid gap-4 lg:grid-cols-2">
            <Section title="Tech stack (evidence-based only)">
              <div className="space-y-2">
                {(research.techStack || []).map((t) => (
                  <div key={t.name} className="flex items-start justify-between gap-3 rounded-md border border-app-line-soft px-4 py-2.5">
                    <div>
                      <div className="text-sm font-medium text-app-body-strong">{t.name}</div>
                      <div className="mt-0.5 text-[11px] leading-4 text-app-muted">{t.evidence || "No evidence recorded."}</div>
                    </div>
                    <Badge tone={t.verified ? "green" : "slate"}>{t.verified ? "verified" : "unverified"}</Badge>
                  </div>
                ))}
                {!(research.techStack || []).length && (
                  <p className="text-xs text-app-subtle">No technologies could be verified from sources.</p>
                )}
              </div>
            </Section>

            <Section title="Possible interview rounds (predictions)">
              <div className="space-y-2">
                {(research.potentialRounds || []).map((r) => (
                  <div key={r.round} className="flex items-start justify-between gap-3 rounded-md border border-app-line-soft px-4 py-2.5">
                    <div>
                      <div className="text-sm font-medium text-app-body-strong">{r.round}</div>
                      <div className="mt-0.5 text-[11px] leading-4 text-app-muted">{r.rationale}</div>
                    </div>
                    <Badge tone={r.likelihood === "reported" ? "violet" : "slate"}>{r.likelihood}</Badge>
                  </div>
                ))}
                {!(research.potentialRounds || []).length && (
                  <p className="text-xs text-app-subtle">No rounds predicted.</p>
                )}
              </div>
            </Section>
          </div>

          <Section
            title="Company-specific question bank (AI-generated)"
            right={
              <div className="flex flex-wrap gap-1">
                {questionTabs.map((t) => (
                  <Chip key={t.key} active={qTab === t.key} onClick={(e) => { e.stopPropagation(); setQTab(t.key); }}>
                    {t.label}
                  </Chip>
                ))}
              </div>
            }
          >
            <ul className="space-y-2">
              {(research.generatedQuestions?.[qTab] || []).map((q) => (
                <li key={q} className="flex items-start gap-2.5 rounded-md border border-app-line-soft px-4 py-2.5 text-sm leading-6 text-app-body">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#08A48D]" /> {q}
                </li>
              ))}
              {!(research.generatedQuestions?.[qTab] || []).length && (
                <li className="text-xs text-app-subtle">No questions in this category.</li>
              )}
            </ul>
          </Section>

          <Section title={`Sources (${research.sources?.length ?? 0})`} defaultOpen={false}>
            <div className="space-y-2">
              {(research.sources || []).map((s) => (
                <a
                  key={s.url}
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between gap-3 rounded-md border border-app-line-soft px-4 py-2.5 transition-colors hover:border-[#08A48D]/40 hover:bg-[#08A48D]/[0.04]"
                >
                  <div>
                    <div className="text-sm font-medium text-app-body-strong">{s.title || s.url}</div>
                    <div className="mt-0.5 text-[11px] text-app-muted">
                      {s.type} · fetched {new Date(s.fetchedAt).toLocaleDateString()}
                    </div>
                  </div>
                  <LuExternalLink className="shrink-0 text-app-subtle" />
                </a>
              ))}
              {!(research.sources || []).length && (
                <p className="text-xs text-app-subtle">No sources — findings are AI predictions only.</p>
              )}
            </div>
          </Section>

          <Card className="flex flex-wrap items-center gap-3 p-5">
            <p className="flex-1 text-xs leading-5 text-app-muted">
              Research is cached for 7 days per company + role. Use “Re-research” for fresh data.
            </p>
            <PrimaryButton onClick={() => navigate("/career-intelligence/roadmap")}>
              Build my preparation roadmap →
            </PrimaryButton>
          </Card>
        </>
      )}
    </FadeIn>
  );
};

export default CompanyIntelligencePage;
