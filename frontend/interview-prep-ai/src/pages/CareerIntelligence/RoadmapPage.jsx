import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  LuCheck,
  LuClock,
  LuLoaderCircle,
  LuPencil,
  LuRefreshCw,
  LuRoute,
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

const durations = [7, 14, 30];

const RoadmapPage = () => {
  const navigate = useNavigate();
  const [jdList, setJdList] = useState([]);
  const [assessmentList, setAssessmentList] = useState([]);
  const [form, setForm] = useState({
    jobAnalysisId: "",
    skillAssessmentId: "",
    duration: 7,
    hoursPerDay: 2,
    targetInterviewDate: "",
  });
  const [generating, setGenerating] = useState(false);
  const [roadmap, setRoadmap] = useState(null);
  const [editingTask, setEditingTask] = useState(null);
  const [editDraft, setEditDraft] = useState({ title: "", description: "" });

  useEffect(() => {
    Promise.all([CAREER_INTELLIGENCE_API.listJd({ limit: 50 }), CAREER_INTELLIGENCE_API.listSkillGaps()])
      .then(([jdRes, skillRes]) => {
        const jds = jdRes.data.items || [];
        const assessments = skillRes.data.items || [];
        setJdList(jds);
        setAssessmentList(assessments);
        // Smart defaults: most recent assessment's JD + that assessment.
        if (assessments.length) {
          setForm((f) => ({
            ...f,
            jobAnalysisId: assessments[0].jobAnalysis?._id || f.jobAnalysisId,
            skillAssessmentId: assessments[0]._id,
          }));
        }
      })
      .catch(() => {});
  }, []);

  // Keep assessment choices in sync with the picked JD.
  const assessmentsForJd = assessmentList.filter(
    (a) => !form.jobAnalysisId || a.jobAnalysis?._id === form.jobAnalysisId
  );

  const handleGenerate = async () => {
    if (!form.jobAnalysisId || !form.skillAssessmentId) {
      toast.error("Pick a job description and a skill assessment first.");
      return;
    }
    setGenerating(true);
    try {
      const res = await CAREER_INTELLIGENCE_API.generateRoadmap({
        ...form,
        targetInterviewDate: form.targetInterviewDate || null,
      });
      setRoadmap(res.data.roadmap);
      toast.success("Your personalised roadmap is ready.");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Roadmap generation failed.");
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleTask = async (day, task) => {
    try {
      const res = await CAREER_INTELLIGENCE_API.updateTask(roadmap._id, task._id, {
        completed: !task.completed,
      });
      setRoadmap(res.data.roadmap);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not update the task.");
    }
  };

  const handleMoveTask = async (task, moveToDate) => {
    if (!moveToDate) return;
    try {
      const res = await CAREER_INTELLIGENCE_API.updateTask(roadmap._id, task._id, { moveToDate });
      setRoadmap(res.data.roadmap);
      toast.success("Task rescheduled.");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not reschedule the task.");
    }
  };

  const startEdit = (task) => {
    setEditingTask(task._id);
    setEditDraft({ title: task.title, description: task.description });
  };

  const saveEdit = async (task) => {
    try {
      const res = await CAREER_INTELLIGENCE_API.updateTask(roadmap._id, task._id, editDraft);
      setRoadmap(res.data.roadmap);
      setEditingTask(null);
      toast.success("Task updated.");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Could not edit the task.");
    }
  };

  const handleRegenerate = async () => {
    if (!roadmap) return;
    setGenerating(true);
    try {
      const res = await CAREER_INTELLIGENCE_API.regenerateRoadmap(roadmap._id);
      setRoadmap(res.data.roadmap);
      toast.success("Roadmap regenerated from your current skill gaps.");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Regeneration failed.");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <FadeIn className="space-y-6">
      {/* ---------- Generator ---------- */}
      <Card accent className="p-6">
        <h2 className="text-lg font-semibold tracking-tight text-app-heading">Preparation roadmap</h2>
        <p className="mt-1 text-sm text-app-muted-strong">
          A 7, 14 or 30-day plan that adapts to your gaps, their importance, your available hours and
          (optionally) your interview date.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Label>Job description</Label>
            <select
              value={form.jobAnalysisId}
              onChange={(e) =>
                setForm((f) => {
                  const first = assessmentList.find((a) => a.jobAnalysis?._id === e.target.value);
                  return { ...f, jobAnalysisId: e.target.value, skillAssessmentId: first ? first._id : "" };
                })
              }
              className="mt-1.5 h-10 w-full rounded-md border border-app-line bg-app-surface px-3 text-sm text-app-heading outline-none focus:border-[#08A48D] focus:ring-2 focus:ring-[#08A48D]/15"
            >
              <option value="">Select…</option>
              {jdList.map((jd) => (
                <option key={jd._id} value={jd._id}>
                  {jd.jobTitle || "Untitled"} — {jd.companyName || "Unknown"}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label>Skill assessment</Label>
            <select
              value={form.skillAssessmentId}
              onChange={(e) => setForm((f) => ({ ...f, skillAssessmentId: e.target.value }))}
              className="mt-1.5 h-10 w-full rounded-md border border-app-line bg-app-surface px-3 text-sm text-app-heading outline-none focus:border-[#08A48D] focus:ring-2 focus:ring-[#08A48D]/15"
            >
              <option value="">Select…</option>
              {assessmentsForJd.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.readinessScore}% ready · {a.skillCount} skills
                </option>
              ))}
            </select>
            {!assessmentsForJd.length && (
              <p className="mt-2 text-[11px] text-app-subtle">
                Run the Skill Gap Radar first.{" "}
                <button type="button" onClick={() => navigate("/career-intelligence/skill-gap")} className="text-app-accent underline">
                  Go there
                </button>
              </p>
            )}
          </div>
          <div>
            <Label>Hours per day</Label>
            <input
              type="number"
              min="0.5"
              max="12"
              step="0.5"
              value={form.hoursPerDay}
              onChange={(e) => setForm((f) => ({ ...f, hoursPerDay: Number(e.target.value) }))}
              className="mt-1.5 h-10 w-full rounded-md border border-app-line bg-app-surface px-3 text-sm text-app-heading outline-none focus:border-[#08A48D] focus:ring-2 focus:ring-[#08A48D]/15"
            />
          </div>
          <div>
            <Label>Interview date (optional)</Label>
            <input
              type="date"
              value={form.targetInterviewDate}
              onChange={(e) => setForm((f) => ({ ...f, targetInterviewDate: e.target.value }))}
              className="mt-1.5 h-10 w-full rounded-md border border-app-line bg-app-surface px-3 text-sm text-app-heading outline-none focus:border-[#08A48D] focus:ring-2 focus:ring-[#08A48D]/15"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Label className="mr-1">Duration</Label>
          {durations.map((d) => (
            <Chip
              key={d}
              active={form.duration === d}
              onClick={() => setForm((f) => ({ ...f, duration: d }))}
            >
              {d} days
            </Chip>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <PrimaryButton onClick={handleGenerate} disabled={generating}>
            {generating ? <LuLoaderCircle className="animate-spin" /> : <LuRoute />} Generate roadmap
          </PrimaryButton>
          {roadmap && (
            <SecondaryButton onClick={handleRegenerate} disabled={generating}>
              <LuRefreshCw /> Regenerate from current gaps
            </SecondaryButton>
          )}
        </div>
      </Card>

      {/* ---------- Plan ---------- */}
      {generating && (
        <Card className="p-6">
          <Skeleton rows={8} />
        </Card>
      )}

      {!generating && !roadmap && (
        <EmptyState
          title="Your day-by-day plan will appear here"
          detail="Tasks are ordered by learning priority, spaced within your daily time budget, and shift toward mock interviews as the target date approaches. Tick tasks off, edit them or reschedule freely."
        />
      )}

      {roadmap && (
        <>
          <Card className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <Label>Overall progress</Label>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="text-3xl font-semibold tracking-tight text-app-heading">
                    {roadmap.completionPercentage}%
                  </span>
                  <span className="text-xs text-app-muted">
                    {roadmap.duration}-day plan · {roadmap.hoursPerDay}h/day
                    {roadmap.targetInterviewDate
                      ? ` · interview ${new Date(roadmap.targetInterviewDate).toLocaleDateString()}`
                      : ""}
                  </span>
                </div>
              </div>
              <div className="flex gap-1.5">
                <Badge tone="teal">{roadmap.regenerateCount || 0} regenerations</Badge>
                {roadmap.days.some((d) => d.tasks.some((t) => t.rescheduledFrom)) && (
                  <Badge>Includes rescheduled tasks</Badge>
                )}
              </div>
            </div>
            <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-app-surface-3">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#08A48D] via-[#0dc4a8] to-teal-300 transition-all"
                style={{ width: `${roadmap.completionPercentage}%` }}
              />
            </div>
          </Card>

          <div className="space-y-4">
            {roadmap.days.map((day) => (
              <Card key={day.day} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#08A48D]/10 text-xs font-bold text-app-accent">
                      D{day.day}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-app-heading">{day.focus}</div>
                      <div className="text-[11px] text-app-muted">{day.date}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-24 overflow-hidden rounded-full bg-app-surface-3">
                      <div className="h-full rounded-full bg-[#08A48D]" style={{ width: `${day.progress}%` }} />
                    </div>
                    <span className="text-[11px] tabular-nums text-app-muted">{day.progress}%</span>
                  </div>
                </div>

                <div className="mt-3 space-y-2">
                  {day.tasks.map((task) => (
                    <div
                      key={task._id}
                      className={`flex items-start gap-3 rounded-md border px-4 py-3 transition-colors ${
 task.completed ? "border-emerald-100 bg-emerald-50/50 dark:border-emerald-500/30 dark:bg-emerald-500/10" : "border-app-line-soft bg-app-surface hover:border-app-line"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleTask(day, task)}
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
 task.completed
 ? "border-[#08A48D] bg-[#08A48D] text-white"
                            : "border-app-line-strong bg-app-surface hover:border-[#08A48D]"
                        }`}
                        aria-label={task.completed ? "Mark incomplete" : "Mark complete"}
                      >
                        {task.completed && <LuCheck className="text-[11px]" />}
                      </button>

                      <div className="min-w-0 flex-1">
                        {editingTask === task._id ? (
                          <div className="space-y-2">
                            <input
                              value={editDraft.title}
                              onChange={(e) => setEditDraft((d) => ({ ...d, title: e.target.value }))}
                              className="h-9 w-full rounded-md border border-app-line px-2.5 text-sm outline-none focus:border-[#08A48D] focus:ring-2 focus:ring-[#08A48D]/15"
                            />
                            <textarea
                              value={editDraft.description}
                              onChange={(e) => setEditDraft((d) => ({ ...d, description: e.target.value }))}
                              rows={2}
                              className="w-full rounded-md border border-app-line px-2.5 py-2 text-xs outline-none focus:border-[#08A48D] focus:ring-2 focus:ring-[#08A48D]/15"
                            />
                            <div className="flex gap-2">
                              <PrimaryButton className="h-8 px-3 text-xs" onClick={() => saveEdit(task)}>
                                Save
                              </PrimaryButton>
                              <SecondaryButton className="h-8 px-3 text-xs" onClick={() => setEditingTask(null)}>
                                Cancel
                              </SecondaryButton>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className={`text-sm font-medium ${task.completed ? "text-app-subtle line-through" : "text-app-heading"}`}>
                              {task.title}
                              {task.userEdited && <Badge>edited</Badge>}
                            </div>
                            {task.description && (
                              <p className="mt-1 text-xs leading-5 text-app-muted">{task.description}</p>
                            )}
                            <div className="mt-1.5 flex flex-wrap items-center gap-2">
                              <Badge>{task.type}</Badge>
                              {task.skill && <Badge tone="teal">{task.skill}</Badge>}
                              <span className="inline-flex items-center gap-1 text-[11px] text-app-subtle">
                                <LuClock className="text-[10px]" /> {task.estimatedMinutes} min
                              </span>
                              {task.rescheduledFrom && (
                                <Badge>moved from day {task.rescheduledFrom}</Badge>
                              )}
                            </div>
                          </>
                        )}
                      </div>

                      {editingTask !== task._id && (
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEdit(task)}
                            className="flex h-7 w-7 items-center justify-center rounded-md text-app-subtle transition-colors hover:bg-app-surface-3 hover:text-app-body"
                            aria-label="Edit task"
                          >
                            <LuPencil className="text-xs" />
                          </button>
                          <select
                            value=""
                            onChange={(e) => handleMoveTask(task, e.target.value)}
                            className="h-7 rounded-md border border-app-line bg-app-surface px-1.5 text-[11px] text-app-muted outline-none hover:border-app-line-strong"
                            aria-label="Reschedule task"
                          >
                            <option value="">Reschedule…</option>
                            {roadmap.days
                              .filter((d) => d.day !== day.day)
                              .map((d) => (
                                <option key={d.date} value={d.date}>
                                  Day {d.day} ({d.date})
                                </option>
                              ))}
                          </select>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>

          <Card className="flex flex-wrap items-center gap-3 p-5">
            <p className="flex-1 text-xs leading-5 text-app-muted">
              Progress is tracked as you tick tasks off. Regenerating builds a fresh plan from your
              current skill gaps (your old plan is replaced but report history is preserved).
            </p>
            <PrimaryButton onClick={() => navigate("/career-intelligence/reports", { state: { generate: true } })}>
              Generate unified report →
            </PrimaryButton>
          </Card>
        </>
      )}
    </FadeIn>
  );
};

export default RoadmapPage;
