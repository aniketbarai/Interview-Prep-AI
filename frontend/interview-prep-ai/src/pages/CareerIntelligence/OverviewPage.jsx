import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  LuArrowRight,
  LuBuilding2,
  LuChartLine,
  LuFileCheck2,
  LuCalendarClock,
  LuRoute,
  LuTarget,
  LuTrendingUp,
} from "react-icons/lu";

import { CAREER_INTELLIGENCE_API } from "../../services/careerIntelligenceServices";
import {
  Card,
  EmptyState,
  FadeIn,
  Label,
  PrimaryButton,
  Skeleton,
  StatCard,
} from "./components/ui";

const workflowSteps = [
  "Paste or upload a job description",
  "JD Decoder extracts the requirements",
  "Attach your resume / profile",
  "Skill Gap Radar compares you to the JD",
  "Company Intelligence researches the employer",
  "Generate the unified Career Intelligence Report",
  "Build your personalised roadmap",
  "Practice against your real gaps",
  "Save performance — skill profile updates",
  "Revisit every analysis any time",
];

const OverviewPage = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [overviewRes, jdRes] = await Promise.all([
          CAREER_INTELLIGENCE_API.getOverview(),
          CAREER_INTELLIGENCE_API.listJd({ limit: 5 }),
        ]);
        if (!mounted) return;
        setStats(overviewRes.data.stats);
        setRecent(jdRes.data.items || []);
      } catch (err) {
        if (mounted) setError(err?.response?.data?.message || "Could not load your career intelligence data.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <FadeIn className="space-y-6">
      {loading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Card key={i} className="p-5">
              <Skeleton rows={3} />
            </Card>
          ))}
        </div>
      )}

      {error && (
        <Card className="border-rose-200 dark:border-rose-500/30 bg-app-danger-soft dark:bg-rose-500/10 p-5 text-sm text-rose-700 dark:text-rose-300">{error}</Card>
      )}

      {stats && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="JDs analysed" value={stats.totalJdAnalysed} icon={LuFileCheck2} />
            <StatCard label="Companies researched" value={stats.companiesResearched} icon={LuBuilding2} />
            <StatCard
              label="Average job readiness"
              value={`${stats.averageReadiness}%`}
              icon={LuChartLine}
              sub="Across your saved skill assessments"
            />
            <StatCard
              label="Prep streak"
              value={`${stats.preparationStreak} day${stats.preparationStreak === 1 ? "" : "s"}`}
              icon={LuTrendingUp}
              sub={`${stats.skillsImproved} skills at required level`}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card accent className="p-6 lg:col-span-2">
              <Label>Recommended next action</Label>
              <h2 className="mt-2 text-lg font-semibold tracking-tight text-app-heading">
                {stats.recommendedNextAction?.step}
              </h2>
              <p className="mt-1 text-sm leading-6 text-app-muted-strong">
                {stats.recommendedNextAction?.detail}
              </p>
              <PrimaryButton className="mt-4" onClick={() => navigate(stats.recommendedNextAction?.route || "/career-intelligence/jd-decoder")}>
                Continue <LuArrowRight />
              </PrimaryButton>
            </Card>

            <Card className="p-6">
              <Label>Upcoming interview</Label>
              {stats.upcomingInterview ? (
                <div className="mt-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#08A48D]/10 text-app-accent ring-1 ring-app-accent/25">
                      <LuCalendarClock />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-app-heading">
                        {stats.upcomingInterview.companyName}
                      </div>
                      <div className="text-xs text-app-muted">
                        {new Date(stats.upcomingInterview.date).toLocaleDateString()} · {stats.upcomingInterview.jobTitle || "—"}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-xs leading-5 text-app-muted">
                  No interview date scheduled yet. Set one when you run Company Intelligence and
                  the roadmap will adapt to it.
                </p>
              )}
              <div className="mt-4 border-t border-app-line-soft pt-4">
                <Label>Roadmap progress</Label>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-app-surface-3">
                  <div
                    className="h-full rounded-full bg-[#08A48D] transition-all"
                    style={{ width: `${stats.roadmapProgress}%` }}
                  />
                </div>
                <div className="mt-1.5 text-xs tabular-nums text-app-muted">
                  {stats.roadmapProgress}% complete · {stats.totalReports} report{stats.totalReports === 1 ? "" : "s"} saved
                </div>
              </div>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-6">
              <div className="flex items-center justify-between">
                <Label>The connected workflow</Label>
                <LuRoute className="text-app-accent" />
              </div>
              <ol className="mt-4 space-y-2.5">
                {workflowSteps.map((step, i) => (
                  <li key={step} className="flex items-start gap-2.5 text-xs leading-5 text-app-muted-strong">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#08A48D]/10 text-[10px] font-bold text-app-accent">
                      {i + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <Label>Recent JD analyses</Label>
                <LuTarget className="text-app-accent" />
              </div>
              {recent.length === 0 ? (
                <EmptyState
                  title="Nothing analysed yet"
                  detail="Decode your first job description to unlock the Skill Gap Radar, Company Intelligence and your personalised roadmap."
                  action={
                    <PrimaryButton onClick={() => navigate("/career-intelligence/jd-decoder")}>
                      Decode a JD
                    </PrimaryButton>
                  }
                />
              ) : (
                <div className="mt-3 divide-y divide-app-line-soft">
                  {recent.map((item) => (
                    <button
                      key={item._id}
                      type="button"
                      onClick={() => navigate(`/career-intelligence/jd-decoder?job=${item._id}`)}
                      className="flex w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-app-surface-2"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-app-heading">
                          {item.jobTitle || "Untitled role"}
                        </div>
                        <div className="text-xs text-app-muted">
                          {item.companyName || "Unknown company"} ·{" "}
                          {new Date(item.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="shrink-0 rounded-md border border-[#08A48D]/25 bg-[#08A48D]/10 px-2 py-1 text-xs font-medium text-app-accent">
                        {item.complexityScore?.score ?? "—"} complexity
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </FadeIn>
  );
};

export default OverviewPage;
