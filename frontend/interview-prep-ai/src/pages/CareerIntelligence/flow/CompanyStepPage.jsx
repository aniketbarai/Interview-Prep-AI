import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  LuArrowRight,
  LuBuilding2,
  LuCalendarDays,
  LuExternalLink,
  LuGlobe,
  LuRefreshCw,
  LuSearch,
  LuShieldCheck,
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
} from "./flowUi";
import { apiError, useFlow } from "./FlowContext";

const sourceTone = (t) => (t === "verified" ? "green" : t === "candidateReported" ? "violet" : "slate");

const CompanyStepPage = () => {
  const navigate = useNavigate();
  const { flow, flowId, resume, completedSteps, currentStep, refreshFlow, goToStep } = useFlow();

  const [form, setForm] = useState({
    companyName: "",
    website: "",
    jobTitle: "",
    location: "",
    targetInterviewDate: "",
  });
  const [running, setRunning] = useState(false);
  const [mode, setMode] = useState("");
  const [prefillNote, setPrefillNote] = useState("");

  // Prefill from the decoded JD + resume hints (e.g. a work email domain).
  useEffect(() => {
    if (!flow) return;
    setForm((f) => ({
      companyName: f.companyName || flow.jd?.companyName || "",
      website: f.website || flow.company?.website || "",
      jobTitle: f.jobTitle || flow.jd?.jobTitle || "",
      location: f.location || flow.jd?.location || "",
      targetInterviewDate:
        f.targetInterviewDate ||
        (flow.company?.targetInterviewDate
          ? new Date(flow.company.targetInterviewDate).toISOString().slice(0, 10)
          : ""),
    }));
  }, [flow]);

  // If the resume has a company email domain, offer it as the website.
  useEffect(() => {
    const email = resume?.profile?.email || "";
    const domain = email.split("@")[1] || "";
    if (!domain || /gmail|yahoo|outlook|hotmail|icloud|proton|rediff/i.test(domain)) return;
    setPrefillNote(`Your resume email uses the domain ${domain} — we can research that site.`);
    setForm((f) => (f.website ? f : { ...f, website: `https://${domain}` }));
  }, [resume]);

  const company = flow?.company;
  const jobTitle = flow?.jd?.jobTitle || "";

  const research = async (refresh = false) => {
    if (!form.companyName.trim()) return toast.error("Enter the company name first.");
    setRunning(true);
    setMode(refresh ? "refresh" : "research");
    try {
      const res = await CAREER_FLOW_API.researchCompany(flowId, {
        ...form,
        targetInterviewDate: form.targetInterviewDate || null,
      });
      await refreshFlow(flowId);
      const status = res.data.company?.researchStatus;
      toast.success(
        status === "aiOnly"
          ? "No official pages were reachable — built an AI-only brief, clearly labelled."
          : `Company brief ready (${status === "full" ? "official sources verified" : "limited sources"}).`
      );
    } catch (err) {
      toast.error(apiError(err, "Company research failed."));
    } finally {
      setRunning(false);
      setMode("");
    }
  };

  const knowledgeOnly = async () => {
    if (!form.companyName.trim()) return toast.error("Enter the company name first.");
    setRunning(true);
    setMode("knowledge");
    try {
      await CAREER_FLOW_API.companyKnowledgeOnly(flowId, {
        companyName: form.companyName,
        website: form.website,
      });
      await refreshFlow(flowId);
      toast.success("Built a JD-only company brief — no web sources used.");
    } catch (err) {
      toast.error(apiError(err, "Could not build the company brief."));
    } finally {
      setRunning(false);
      setMode("");
    }
  };

  const statusBadge = useMemo(() => {
    const s = company?.researchStatus;
    if (s === "full") return { tone: "green", label: "Official sources verified" };
    if (s === "partial") return { tone: "violet", label: "Limited official sources" };
    if (s === "aiOnly") return { tone: "slate", label: "AI-only brief — no sources reachable" };
    return null;
  }, [company]);

  const targetDate = company?.targetInterviewDate;

  return (
    <FadeIn>
      <PageHeader
        step={4}
        title="Company Details"
        subtitle="Grounded in three inputs: the JD you decoded, your own online presence hints from the resume, and the company's public pages. Every claim is labelled by how it was sourced."
      />

      <Stepper
        currentStep={currentStep}
        completedSteps={completedSteps}
        flowId={flow?._id}
        onNavigate={(step) => goToStep(step.id)}
      />

      {!flow?.jd?.jobAnalysis && (
        <div className="mb-4">
          <Notice tone="warn" title="No JD attached">
            We can still research a company — but the brief is sharper with a decoded JD.{" "}
            <button type="button" onClick={() => goToStep(2)} className="font-medium underline">
              Decode a JD
            </button>
          </Notice>
        </div>
      )}

      <Panel accent className="p-6">
        <SectionTitle hint="Company name, website and role come prefilled from your JD wherever possible." />
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Company name *">
            <input
              value={form.companyName}
              onChange={(e) => setForm((f) => ({ ...f, companyName: e.target.value }))}
              placeholder="e.g. Acme Corp"
              className={inputClass}
            />
          </Field>
          <Field label="Website" hint={prefillNote || "Used for official pages only (home / about / careers)."}>
            <input
              value={form.website}
              onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
              placeholder="https://acme.com"
              className={inputClass}
            />
          </Field>
          <Field label="Role">
            <input
              value={form.jobTitle}
              onChange={(e) => setForm((f) => ({ ...f, jobTitle: e.target.value }))}
              placeholder="e.g. Backend Engineer"
              className={inputClass}
            />
          </Field>
          <Field label="Location">
            <input
              value={form.location}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              placeholder="e.g. Mumbai / Remote"
              className={inputClass}
            />
          </Field>
          <Field label="Interview date (optional)" hint="Drives the preparation timeline in Step 5.">
            <input
              type="date"
              value={form.targetInterviewDate}
              onChange={(e) => setForm((f) => ({ ...f, targetInterviewDate: e.target.value }))}
              className={inputClass}
            />
          </Field>
          <div className="flex items-end gap-2">
            <Button onClick={() => research(false)} loading={running && mode !== "knowledge" && mode !== "refresh"}>
              {!(running && mode !== "knowledge" && mode !== "refresh") && <LuSearch />} Research company
            </Button>
            {company && (
              <Button variant="secondary" onClick={() => research(true)} loading={mode === "refresh"} title="Ignore cache">
                <LuRefreshCw />
              </Button>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-app-line-soft pt-3">
          <Button variant="ghost" className="text-xs" onClick={knowledgeOnly} loading={mode === "knowledge"}>
            Skip web research — build a JD-only brief
          </Button>
          <span className="text-[11px] text-app-subtle">
            Only public http/https pages are fetched. Private, internal and metadata hosts are blocked.
          </span>
          {company && (
            <Button className="ml-auto" variant="secondary" onClick={() => navigate("/career-intelligence/preparation")}>
              Next: Preparation <LuArrowRight />
            </Button>
          )}
        </div>
      </Panel>

      {running && (
        <div className="mt-4">
          <LoadingBlock
            label={mode === "knowledge" ? "Building a JD-only brief…" : "Researching the company…"}
            hint="Fetching official pages, extracting verifiable facts, then predicting interview rounds and likely topics for your role."
            rows={6}
          />
        </div>
      )}

      {!running && !company && (
        <div className="mt-4">
          <Notice tone="neutral" title="Honest by design">
            If no reliable public source can be reached, we say so and mark the whole brief as AI-only — no invented
            funding rounds, tech stacks or interview processes.
          </Notice>
        </div>
      )}

      {!running && company && (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {statusBadge && (
              <Pill tone={statusBadge.tone}>
                <LuShieldCheck className="text-[11px]" /> {statusBadge.label}
              </Pill>
            )}
            {company.researchedAt && <Pill>Researched {new Date(company.researchedAt).toLocaleDateString()}</Pill>}
            <Pill>
              {company.sources?.length ?? 0} source{(company.sources?.length ?? 0) === 1 ? "" : "s"}
            </Pill>
            {targetDate && (
              <Pill tone="teal">
                <LuCalendarDays className="text-[11px]" /> {new Date(targetDate).toLocaleDateString()}
              </Pill>
            )}
          </div>

          {company.researchStatus === "aiOnly" && (
            <Notice tone="warn" title="AI-only brief">
              No official page could be fetched for {company.companyName}. Everything below is preparation material, not
              confirmed company fact. Verify on their careers page before the interview.
            </Notice>
          )}

          <div className="grid gap-4 lg:grid-cols-3">
            <Panel className="p-5 lg:col-span-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#08A48D]/10 text-app-accent ring-1 ring-app-accent/25">
                  <LuBuilding2 />
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-semibold tracking-tight text-app-heading">{company.companyName}</h2>
                  <div className="truncate text-xs text-app-muted">
                    {jobTitle || "General research"}
                    {form.location ? ` · ${form.location}` : ""}
                  </div>
                </div>
                {company.website && (
                  <a
                    href={company.website}
                    target="_blank"
                    rel="noreferrer"
                    className="ml-auto inline-flex items-center gap-1 text-[11px] text-app-accent hover:underline"
                  >
                    <LuGlobe className="text-xs" /> Website
                  </a>
                )}
              </div>
              <p className="mt-3 text-sm leading-6 text-app-body">{company.overview}</p>
              {company.mission && (
                <p className="mt-3 rounded-md border border-app-line-soft bg-app-surface-2 px-3 py-2 text-xs leading-5 text-app-muted-strong">
                  <span className="font-medium text-app-body-strong">Mission:</span> {company.mission}
                </p>
              )}
              {!!company.products?.length && (
                <div className="mt-3">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-app-muted">Products & services</div>
                  <div className="mt-1.5">
                    <Chips items={company.products} />
                  </div>
                </div>
              )}
              {!!company.values?.length && (
                <div className="mt-3">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-app-muted">Stated values</div>
                  <div className="mt-1.5">
                    <Chips items={company.values} tone="teal" />
                  </div>
                </div>
              )}
            </Panel>

            <div className="space-y-3">
              <Stat label="Sources fetched" value={company.sources?.length ?? 0} sub="Official pages only" />
              <Panel className="p-4">
                <div className="text-[11px] font-medium uppercase tracking-wider text-app-muted">Culture signals</div>
                <ul className="mt-1.5 space-y-1">
                  {(company.cultureSignals || []).slice(0, 5).map((c, i) => (
                    <li key={i} className="flex items-start gap-1.5 text-[11px] leading-4 text-app-muted-strong">
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#08A48D]" /> {c}
                    </li>
                  ))}
                  {!(company.cultureSignals || []).length && <li className="text-[11px] text-app-subtle">Not enough evidence.</li>}
                </ul>
              </Panel>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel className="p-5">
              <SectionTitle hint="Only labelled verified when traceable to a fetched page">Tech stack</SectionTitle>
              <div className="mt-3 space-y-1.5">
                {(company.techStack || []).slice(0, 12).map((t) => (
                  <div key={t.name} className="flex items-start justify-between gap-2 rounded-md border border-app-line-soft px-3 py-2">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-app-body-strong">{t.name}</div>
                      <div className="mt-0.5 text-[10px] leading-4 text-app-muted">{t.evidence || "No evidence recorded."}</div>
                    </div>
                    <Pill tone={t.verified ? "green" : "slate"}>{t.verified ? "verified" : "unverified"}</Pill>
                  </div>
                ))}
                {!(company.techStack || []).length && (
                  <p className="text-xs text-app-subtle">No technologies could be evidenced.</p>
                )}
              </div>
            </Panel>

            <Panel className="p-5">
              <SectionTitle hint="Predictions — never confirmed facts">Interview process (likely)</SectionTitle>
              <div className="mt-3 space-y-1.5">
                {(company.interviewProcess || []).map((r, i) => (
                  <div key={`${r.round}-${i}`} className="rounded-md border border-app-line-soft px-3 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-app-body-strong">{r.round}</span>
                      <Pill tone={r.likelihood === "reported" ? "violet" : "slate"}>{r.likelihood}</Pill>
                    </div>
                    <p className="mt-0.5 text-[10px] leading-4 text-app-muted">{r.rationale}</p>
                  </div>
                ))}
                {!(company.interviewProcess || []).length && <p className="text-xs text-app-subtle">No rounds predicted.</p>}
              </div>
            </Panel>
          </div>

          {!!company.qaPreparation?.length && (
            <Panel className="p-5">
              <SectionTitle hint="Each likely round mapped to the gaps you actually have">Round-by-round focus for you</SectionTitle>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {company.qaPreparation.map((item, i) => (
                  <div key={`${item.round}-${i}`} className="rounded-md border border-app-line-soft px-3 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-app-body-strong">{item.round}</span>
                      <Pill tone={item.likelihood === "reported" ? "violet" : "slate"}>{item.likelihood}</Pill>
                    </div>
                    {!!item.focusSkills?.length && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {item.focusSkills.map((s) => (
                          <Pill key={s} tone="red">
                            {s}
                          </Pill>
                        ))}
                      </div>
                    )}
                    <ul className="mt-1 space-y-0.5">
                      {(item.prepNotes || []).slice(0, 3).map((n, j) => (
                        <li key={j} className="text-[10px] leading-4 text-app-muted">
                          • {n}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel className="p-5">
              <SectionTitle hint="Preparation topics for this role and company">Likely interview topics</SectionTitle>
              <div className="mt-3">
                <Chips items={company.likelyTopics || []} tone="teal" />
              </div>
            </Panel>

            <Panel className="p-5">
              <SectionTitle hint="Each claim tagged by how it was sourced">What we found</SectionTitle>
              <div className="mt-3 space-y-1.5">
                {(company.recentSignals || []).slice(0, 8).map((f, i) => (
                  <div key={i} className="flex items-start justify-between gap-2 rounded-md border border-app-line-soft px-3 py-2">
                    <div className="min-w-0">
                      <p className="text-[11px] leading-4 text-app-body">{f.claim}</p>
                      {f.sourceIndex >= 0 && company.sources?.[f.sourceIndex] && (
                        <a
                          href={company.sources[f.sourceIndex].url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-app-accent hover:underline"
                        >
                          <LuExternalLink className="text-[9px]" /> {company.sources[f.sourceIndex].title || "source"}
                        </a>
                      )}
                    </div>
                    <Pill tone={sourceTone(f.sourceType)}>{f.sourceType}</Pill>
                  </div>
                ))}
                {!(company.recentSignals || []).length && (
                  <p className="text-xs text-app-subtle">No sourced claims recorded — sources were unavailable.</p>
                )}
              </div>
            </Panel>
          </div>

          <Panel className="p-5">
            <SectionTitle hint="Public pages used for this brief">Sources</SectionTitle>
            <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
              {(company.sources || []).map((s) => (
                <a
                  key={s.url}
                  href={s.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between gap-2 rounded-md border border-app-line-soft px-3 py-2 transition-colors hover:border-[#08A48D]/40 hover:bg-[#08A48D]/[0.04]"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium text-app-body-strong">{s.title || s.url}</div>
                    <div className="text-[10px] text-app-muted">
                      {s.type} · fetched {s.fetchedAt ? new Date(s.fetchedAt).toLocaleDateString() : "—"}
                    </div>
                  </div>
                  <LuExternalLink className="shrink-0 text-app-subtle" />
                </a>
              ))}
              {!(company.sources || []).length && (
                <p className="text-xs text-app-subtle">No sources — this brief is AI-only.</p>
              )}
            </div>
          </Panel>

          <Panel className="flex flex-wrap items-center gap-3 p-5">
            <p className="flex-1 text-xs leading-5 text-app-muted">
              Step 4 saved. Finally, we turn your gaps and this company brief into a day-by-day plan with a tailored
              question bank.
            </p>
            <Button onClick={() => navigate("/career-intelligence/preparation")}>
              Continue to Preparation Details <LuArrowRight />
            </Button>
          </Panel>
        </div>
      )}
    </FadeIn>
  );
};

export default CompanyStepPage;
