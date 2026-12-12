import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  LuArrowLeft,
  LuCalendarDays,
  LuCheck,
  LuClock,
  LuDownload,
  LuLoaderCircle,
  LuRefreshCw,
  LuRoute,
  LuSparkles,
} from "react-icons/lu";

import { CAREER_FLOW_API } from "../../../services/careerIntelligenceServices";
import {
  Button,
  Field,
  FadeIn,
  LoadingBlock,
  Notice,
  PageHeader,
  Panel,
  Pill,
  ProgressBar,
  SectionTitle,
  Stat,
  Stepper,
  inputClass,
} from "./flowUi";
import { apiError, useFlow } from "./FlowContext";
import { downloadText } from "../components/exporters";

const TYPE_TONE = {
  learn: "teal",
  practice: "blue",
  project: "violet",
  mock: "red",
  review: "amber",
  research: "slate",
};

const QUESTION_TABS = [
  { key: "technical", label: "Technical" },
  { key: "hr", label: "Behavioural" },
  { key: "company", label: "Company" },
  { key: "basedOnResume", label: "Your resume" },
  { key: "systemDesign", label: "System design" },
  { key: "toAskInterviewer", label: "Ask them" },
  { key: "behaviourNotes", label: "Delivery tips" },
];

const PreparationStepPage = () => {
  const navigate = useNavigate();
  const { flow, flowId, completedSteps, currentStep, refreshFlow, goToStep } = useFlow();

  const prep = flow?.preparation;
  const gap = flow?.gapAnalysis;
  const [days, setDays] = useState(prep?.requestsDays || 7);
  const [hoursPerDay, setHoursPerDay] = useState(prep?.hoursPerDay || 2);
  const [targetDate, setTargetDate] = useState(
    prep?.targetInterviewDate
      ? new Date(prep.targetInterviewDate).toISOString().slice(0, 10)
      : flow?.company?.targetInterviewDate
        ? new Date(flow.company.targetInterviewDate).toISOString().slice(0, 10)
        : ""
  );
  const [running, setRunning] = useState(false);
  const [qTab, setQTab] = useState("technical");
  const [openDay, setOpenDay] = useState(1);

  const generate = async () => {
    if (!gap?.skills?.length) {
      toast.error("Complete Step 3 (Skill Gap Radar) first — the plan is built from your real gaps.");
      return goToStep(3);
    }
    setRunning(true);
    try {
      const res = await CAREER_FLOW_API.generatePreparation(flowId, {
        days,
        hoursPerDay,
        targetInterviewDate: targetDate || null,
      });
      await refreshFlow(flowId);
      const note = res.data.meta?.compressionNote;
      toast.success(note || "Preparation plan ready.");
    } catch (err) {
      toast.error(apiError(err, "Could not generate the preparation plan."));
    } finally {
      setRunning(false);
    }
  };

  const toggleTask = async (task) => {
    try {
      await CAREER_FLOW_API.updatePrepTask(flowId, task._id, { completed: !task.completed });
      await refreshFlow(flowId);
    } catch (err) {
      toast.error(apiError(err, "Could not update that task."));
    }
  };

  const exportPack = () => {
    if (!prep) return;
    const q = prep.questionBank || {};
    const md = [
      `# Preparation pack — ${flow?.jd?.jobTitle || "Role"}${flow?.jd?.companyName ? ` @ ${flow.jd.companyName}` : ""}`,
      ``,
      `**Readiness:** ${gap?.readiness ?? 0}% · **Plan:** ${prep.requestsDays} days × ${prep.hoursPerDay}h (${prep.totalHours}h)`,
      ``,
      `## Gaps to close`,
      ...(gap?.skills || []).filter((s) => s.gap > 0).map((s) => `- **${s.name}** — ${s.note}`),
      ``,
      `## Day-by-day plan`,
      ...(prep.plan || []).flatMap((d) => [
        ``,
        `### Day ${d.day} · ${d.phaseLabel} (${d.date})`,
        ...d.tasks.map((t) => `- [${t.completed ? "x" : " "}] **${t.title}** (${t.estimatedMinutes}m) — ${t.description}`),
      ]),
      ``,
      `## Question bank`,
      ...QUESTION_TABS.flatMap((tab) => [
        `### ${tab.label}`,
        ...(q[tab.key] || []).map((x) => `- ${x}`),
        ``,
      ]),
      `## Checklist`,
      ...(prep.checklist || []).map((c) => `- [ ] ${c}`),
    ].join("\n");
    downloadText(`preparation-${(flow?.jd?.jobTitle || "role").replace(/\s+/g, "-").toLowerCase()}.md`, md);
    toast.success("Preparation pack downloaded.");
  };

  const stats = useMemo(() => {
    if (!prep?.plan?.length) return null;
    const allTasks = prep.plan.flatMap((d) => d.tasks);
    return {
      tasks: allTasks.length,
      done: allTasks.filter((t) => t.completed).length,
      perDay: Math.round(prep.totalHours / Math.max(1, prep.plan.length) * 10) / 10,
    };
  }, [prep]);

  return (
    <FadeIn>
      <PageHeader
        step={5}
        title="Preparation Details"
        subtitle="A day-by-day plan built from the gaps you actually have, a question bank tailored to this role and company, and a final-week checklist."
        right={
          prep && (
            <Button variant="secondary" onClick={exportPack}>
              <LuDownload /> Export pack
            </Button>
          )
        }
      />

      <Stepper
        currentStep={currentStep}
        completedSteps={completedSteps}
        flowId={flow?._id}
        onNavigate={(step) => goToStep(step.id)}
      />

      {!gap?.skills?.length && (
        <div className="mb-4">
          <Notice tone="warn" title="Step 3 is required">
            The preparation plan is generated from your computed skill gaps.{" "}
            <button type="button" className="font-medium underline" onClick={() => goToStep(3)}>
              Run the Skill Gap Radar
            </button>
          </Notice>
        </div>
      )}

      <Panel accent className="p-6">
        <SectionTitle hint="Priorities and durations come from your gaps × importance × time budget. The AI only polishes wording." />
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-500">Plan length</span>
            <div className="mt-1.5 flex gap-1.5">
              {[7, 14, 30].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDays(d)}
                  className={`h-10 flex-1 rounded-md border text-xs font-medium transition-colors ${
                    days === d
                      ? "border-[#08A48D]/40 bg-[#08A48D]/10 text-[#068270]"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                  }`}
                >
                  {d} days
                </button>
              ))}
            </div>
          </div>
          <Field label="Hours per day">
            <input
              type="number"
              min="0.5"
              max="12"
              step="0.5"
              value={hoursPerDay}
              onChange={(e) => setHoursPerDay(Number(e.target.value))}
              className={inputClass}
            />
          </Field>
          <Field label="Interview date (optional)" hint="Compresses the plan if it is sooner.">
            <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className={inputClass} />
          </Field>
          <div className="flex items-end">
            <Button className="w-full" onClick={generate} loading={running} disabled={!gap?.skills?.length}>
              {!running && (prep ? <LuRefreshCw /> : <LuSparkles />)} {prep ? "Regenerate" : "Generate plan"}
            </Button>
          </div>
        </div>

        {stats && (
          <div className="mt-5 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-4">
            <Stat label="Plan" value={`${prep.requestsDays} days`} sub={`${prep.hoursPerDay}h/day`} />
            <Stat label="Total effort" value={`${prep.totalHours}h`} sub={`~${stats.perDay}h/day`} />
            <Stat label="Tasks done" value={`${stats.done}/${stats.tasks}`} sub={`${prep.completionPercentage}% complete`} tone="teal" />
            <Stat label="Readiness" value={`${gap?.readiness ?? 0}%`} sub={prep.targetInterviewDate ? `Interview ${new Date(prep.targetInterviewDate).toLocaleDateString()}` : "No date set"} />
          </div>
        )}

        {stats && (
          <div className="mt-4">
            <div className="flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-slate-500">
              <span>Progress</span>
              <span className="tabular-nums">{prep.completionPercentage}%</span>
            </div>
            <ProgressBar value={prep.completionPercentage} className="mt-2 h-2.5" />
          </div>
        )}
      </Panel>

      {running && (
        <div className="mt-4">
          <LoadingBlock
            label="Building your preparation plan…"
            hint="Ordering tasks by gap priority, fitting them into your daily budget, writing the question bank and polishing each task."
            rows={7}
          />
        </div>
      )}

      {!running && !prep && (
        <div className="mt-4">
          <Notice tone="neutral" title="What you get">
            A realistic day-by-day schedule (foundation → build → interview simulation), a question bank across seven
            categories, and a final-week checklist. Tick tasks off as you go — progress is saved.
          </Notice>
        </div>
      )}

      {!running && prep?.plan?.length > 0 && (
        <div className="mt-4 space-y-4">
          {prep.plan.some((d) => d.phase === "eve") && (
            <Notice tone="warn" title="Interview-eve recap included">
              Your plan ends the day before the interview with a light recap only — cramming the night before hurts more
              than it helps.
            </Notice>
          )}

          {/* Phase overview */}
          <div className="grid gap-3 sm:grid-cols-3">
            {(prep.phases || []).map((p) => (
              <Panel key={p.key} className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#068270]">{p.label}</span>
                  <Pill tone="teal">
                    {p.days.length} day{p.days.length === 1 ? "" : "s"}
                  </Pill>
                </div>
                <p className="mt-1.5 text-[11px] leading-4 text-slate-500">{p.detail}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {p.days.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setOpenDay(d)}
                      className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] tabular-nums text-slate-500 hover:border-[#08A48D]/40 hover:text-[#068270]"
                    >
                      D{d}
                    </button>
                  ))}
                </div>
              </Panel>
            ))}
          </div>

          {/* Day list */}
          <Panel className="p-5">
            <SectionTitle hint="Click a day to expand. Tick tasks as you complete them.">
              Day-by-day plan
            </SectionTitle>
            <div className="mt-3 space-y-2">
              {prep.plan.map((day) => {
                const isOpen = openDay === day.day;
                const done = day.tasks.filter((t) => t.completed).length;
                return (
                  <div key={day.day} className={`rounded-lg border ${isOpen ? "border-[#08A48D]/30" : "border-slate-200"}`}>
                    <button
                      type="button"
                      onClick={() => setOpenDay(isOpen ? null : day.day)}
                      className="flex w-full items-center gap-3 px-3 py-2.5 text-left"
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[11px] font-bold ${
                          done === day.tasks.length && day.tasks.length
                            ? "bg-[#08A48D] text-white"
                            : "bg-[#08A48D]/10 text-[#068270]"
                        }`}
                      >
                        {done === day.tasks.length && day.tasks.length ? <LuCheck /> : `D${day.day}`}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-semibold text-slate-800">
                          {day.phaseLabel || day.focus}
                        </span>
                        <span className="block truncate text-[11px] text-slate-500">
                          {day.date} · {day.tasks.length} task{day.tasks.length === 1 ? "" : "s"} ·{" "}
                          {Math.round(day.totalMinutes / 6) / 10}h
                        </span>
                      </span>
                      <span className="shrink-0 text-[11px] tabular-nums text-slate-400">
                        {done}/{day.tasks.length}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="border-t border-slate-100 px-3 py-2.5">
                        <div className="space-y-2">
                          {day.tasks.map((task, ti) => (
                            <div
                              key={task._id || `${day.day}-${ti}`}
                              className={`rounded-md border px-3 py-2 transition-colors ${
                                task.completed ? "border-emerald-200 bg-emerald-50/40" : "border-slate-100"
                              }`}
                            >
                              <div className="flex items-start gap-2.5">
                                <button
                                  type="button"
                                  onClick={() => toggleTask(task)}
                                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                                    task.completed
                                      ? "border-[#08A48D] bg-[#08A48D] text-white"
                                      : "border-slate-300 bg-white hover:border-[#08A48D]"
                                  }`}
                                  aria-label={task.completed ? "Mark incomplete" : "Mark complete"}
                                >
                                  {task.completed && <LuCheck className="text-[10px]" />}
                                </button>
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span
                                      className={`text-xs font-medium ${
                                        task.completed ? "text-slate-500 line-through" : "text-slate-800"
                                      }`}
                                    >
                                      {task.title}
                                    </span>
                                    <Pill tone={TYPE_TONE[task.type] || "slate"}>{task.type}</Pill>
                                    <span className="inline-flex items-center gap-0.5 text-[10px] text-slate-400">
                                      <LuClock className="text-[9px]" /> {task.estimatedMinutes}m
                                    </span>
                                  </div>
                                  <p className="mt-0.5 text-[11px] leading-4 text-slate-500">{task.description}</p>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Panel>

          {/* Question bank */}
          <Panel className="p-5">
            <SectionTitle
              hint="Preparation questions tailored to this role, company and your resume — not claims about what they will ask."
              right={
                <div className="flex flex-wrap gap-1">
                  {QUESTION_TABS.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => setQTab(t.key)}
                      className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                        qTab === t.key
                          ? "border-[#08A48D]/40 bg-[#08A48D]/10 text-[#068270]"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              }
            >
              Question bank
            </SectionTitle>
            <ul className="mt-3 space-y-1.5">
              {(prep.questionBank?.[qTab] || []).map((q, i) => (
                <li key={i} className="flex items-start gap-2 rounded-md border border-slate-100 px-3 py-2 text-xs leading-5 text-slate-700">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#08A48D]" /> {q}
                </li>
              ))}
              {!(prep.questionBank?.[qTab] || []).length && (
                <li className="text-xs text-slate-400">No questions in this category.</li>
              )}
            </ul>

            {!!prep.questionBank?.answerFrameworks?.length && (
              <div className="mt-4 border-t border-slate-100 pt-3">
                <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">How to structure answers</div>
                <div className="mt-2 space-y-2">
                  {prep.questionBank.answerFrameworks.map((f, i) => (
                    <div key={i} className="rounded-md border border-slate-100 bg-slate-50/60 px-3 py-2">
                      <div className="text-[11px] font-medium text-slate-800">{f.question}</div>
                      <p className="mt-0.5 text-[11px] leading-4 text-slate-600">{f.framework}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Panel>

          {/* Checklist */}
          <Panel className="p-5">
            <SectionTitle hint="Work top to bottom in the final week">Final-week checklist</SectionTitle>
            <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
              {(prep.checklist || []).map((c, i) => (
                <li key={`check-${i}`} className="flex items-start gap-2 rounded-md border border-slate-100 px-3 py-2 text-[11px] leading-4 text-slate-600">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#08A48D]" /> {c}
                </li>
              ))}
            </ul>
          </Panel>

          <Panel className="flex flex-wrap items-center gap-3 p-5">
            <p className="flex-1 text-xs leading-5 text-slate-500">
              Steps 1–5 complete. Every artifact is saved — revisit any step, correct a rating, and regenerate the plan
              without losing your progress.
            </p>
            <Button variant="secondary" onClick={() => navigate("/career-intelligence/reports")}>
              Saved reports
            </Button>
            <Button onClick={() => navigate("/career-assistant/interview")}>Practise a mock interview →</Button>
          </Panel>
        </div>
      )}
    </FadeIn>
  );
};

export default PreparationStepPage;
