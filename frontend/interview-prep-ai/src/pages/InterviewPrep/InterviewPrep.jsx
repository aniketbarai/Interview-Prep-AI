import React, { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  LuCircleAlert,
  LuListCollapse,
  LuPin,
  LuSparkles,
} from "react-icons/lu";
import { toast } from "react-hot-toast";

import DashboardLayout from "../../components/layouts/DashboardLayout";
import RoleInfoHeader from "./components/RoleInfoHeader";
import QuestionCard from "../../components/Cards/QuestionCard";
import Drawer from "../../components/Drawer";
import SpinnerLoader from "../../components/Loader/SpinnerLoader";
import LoadingMessage from "../../components/Loader/LoadingMessage";

const AIResponsePreview = lazy(() => import("./components/AIResponsePreview"));

import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "pinned", label: "Pinned" },
];

const InterviewPrep = () => {
  const { sessionId } = useParams();

  const [sessionData, setSessionData] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [openLearnMoreDrawer, setOpenLearnMoreDrawer] = useState(false);
  const [explanation, setExplanation] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [filter, setFilter] = useState("all");
  const [loadingMessage, setLoadingMessage] = useState(
    "Loading interview session..."
  );

  const total = sessionData?.questions?.length || 0;
  const pinnedCount = useMemo(
    () => sessionData?.questions?.filter((q) => q.isPinned).length || 0,
    [sessionData]
  );

  const visibleQuestions = useMemo(() => {
    const list = (sessionData?.questions || []).map((q, i) => ({
      ...q,
      number: i + 1,
    }));
    return filter === "pinned" ? list.filter((q) => q.isPinned) : list;
  }, [sessionData, filter]);

  const fetchSessionDetailsById = async () => {
    try {
      setLoadingMessage("Loading interview session...");
      setIsLoading(true);

      const res = await axiosInstance.get(API_PATHS.SESSION.GET_ONE(sessionId));
      if (res.data?.session) setSessionData(res.data.session);
    } catch (err) {
      toast.error("Failed to fetch session");
    } finally {
      setIsLoading(false);
    }
  };

  const generateConceptExplanation = async (question) => {
    try {
      setErrorMsg("");
      setExplanation(null);
      setLoadingMessage("Preparing explanation...");
      setIsLoading(true);
      setOpenLearnMoreDrawer(true);

      const res = await axiosInstance.post(API_PATHS.AI.GENERATE_EXPLANATION, {
        question,
      });

      if (res.data) setExplanation(res.data);
    } catch (err) {
      setErrorMsg("Failed to generate explanation.");
    } finally {
      setIsLoading(false);
    }
  };

  const toggleQuestionPinStatus = async (questionId) => {
    try {
      setSessionData((prev) => ({
        ...prev,
        questions: prev.questions.map((q) =>
          q._id === questionId ? { ...q, isPinned: !q.isPinned } : q
        ),
      }));

      const res = await axiosInstance.post(API_PATHS.QUESTION.PIN(questionId), {
        sessionId,
      });

      if (res.data?.success) {
        toast.success("Question updated");
        fetchSessionDetailsById();
      }
    } catch (err) {
      toast.error("Failed to update pin");
      fetchSessionDetailsById();
    }
  };

  const uploadMoreQuestions = async () => {
    if (isLoading) return;
    try {
      setLoadingMessage("Generating AI questions...");
      setIsLoading(true);

      const aiResponse = await axiosInstance.post(
        API_PATHS.AI.GENERATE_QUESTIONS,
        {
          role: sessionData?.role,
          experience: sessionData?.experience,
          topicsToFocus: sessionData?.topicsToFocus,
          numberOfQuestions: 10,
        }
      );

      const rawQuestions = Array.isArray(aiResponse.data)
        ? aiResponse.data
        : Array.isArray(aiResponse.data?.questions)
          ? aiResponse.data.questions
          : [];

      const questions = rawQuestions
        .map((q) => ({
          question:
            typeof q.question === "string" ? q.question : q.questionText || "",
          answer: typeof q.answer === "string" ? q.answer : q.answerText || "",
        }))
        .filter((q) => q.question && q.answer);

      const response = await axiosInstance.post(
        API_PATHS.QUESTION.ADD_TO_SESSION,
        {
          sessionId,
          questions,
        }
      );

      if (response.data) {
        toast.success("More Questions Added!");
        fetchSessionDetailsById();
      }
    } catch (error) {
      setErrorMsg("Something went wrong");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (sessionId) fetchSessionDetailsById();
  }, [sessionId]);

  return (
    <DashboardLayout>
      {/* Header */}
      <RoleInfoHeader
        role={sessionData?.role || ""}
        topicsToFocus={sessionData?.topicsToFocus || ""}
        experience={sessionData?.experience || "-"}
        questions={sessionData?.questions?.length || "-"}
        description={sessionData?.description || ""}
        lastUpdated={
          sessionData?.updatedAt
            ? new Date(sessionData.updatedAt).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            : ""
        }
      />

      {/* Main */}
      <div className="container mx-auto px-4 py-6 md:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          {/* Questions column */}
          <div className="md:col-span-8">
            {/* Sticky toolbar */}
            <div className="sticky top-0 z-10 -mx-1 mb-4 flex items-center justify-between gap-3 border-b border-app-line bg-app-surface px-1 py-3 backdrop-blur">
              <div className="flex items-baseline gap-2">
                <h2 className="text-base font-semibold text-app-heading md:text-lg">
                  Interview Q &amp; A
                </h2>
                <span className="rounded bg-app-surface-3 px-1.5 py-0.5 text-xs font-medium text-app-muted-strong">
                  {visibleQuestions.length}
                </span>
              </div>

              <div className="inline-flex rounded-md border border-app-line bg-app-surface-2 p-0.5">
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilter(f.id)}
                    className={`flex items-center gap-1.5 rounded px-3 py-1 text-xs font-medium transition-colors ${
 filter === f.id
 ? "bg-app-surface text-app-heading shadow-sm ring-1 ring-app-line"
                        : "text-app-muted hover:text-app-heading"
                    }`}
                  >
                    {f.id === "pinned" && <LuPin className="text-[11px]" />}
                    {f.label}
                    {f.id === "pinned" && pinnedCount > 0 && (
                      <span className="text-app-accent">{pinnedCount}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {isLoading && !openLearnMoreDrawer && (
              <LoadingMessage message={loadingMessage} />
            )}

            <AnimatePresence mode="popLayout">
              {visibleQuestions.map((q) => (
                <motion.div
                  layout
                  key={q._id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.25 }}
                  className="relative mb-3 pl-9"
                >
                  {/* question number rail */}
                  <span className="absolute left-0 top-4 flex h-6 w-6 items-center justify-center rounded border border-app-line bg-app-surface text-[11px] font-semibold tabular-nums text-app-muted">
                    {q.number}
                  </span>

                  <QuestionCard
                    question={q.question}
                    answer={q.answer}
                    isPinned={q.isPinned}
                    onLearnMore={() => generateConceptExplanation(q.question)}
                    onTogglePin={() => toggleQuestionPinStatus(q._id)}
                  />
                </motion.div>
              ))}
            </AnimatePresence>

            {/* Empty states */}
            {!isLoading && sessionData && filter === "pinned" && pinnedCount === 0 && (
              <div className="rounded-lg border border-dashed border-app-line-strong bg-app-surface px-6 py-10 text-center">
                <LuPin className="mx-auto text-xl text-app-subtle" />
                <p className="mt-2 text-sm font-medium text-app-heading">
                  No pinned questions
                </p>
                <p className="mt-1 text-sm text-app-muted">
                  Pin the questions you want to revisit and they will show up
                  here.
                </p>
              </div>
            )}

            {/* Load more */}
            {total > 0 && filter === "all" && (
              <div className="mt-6 flex justify-center">
                <button
                  onClick={uploadMoreQuestions}
                  disabled={isLoading}
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-app-inverse px-5 text-sm font-medium text-app-fg transition-colors hover:bg-[#08A48D] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isLoading ? <SpinnerLoader size={18} /> : <LuListCollapse />}
                  Load More
                </button>
              </div>
            )}
          </div>

          {/* Sticky side panel */}
          <aside className="hidden md:col-span-4 md:block">
            <div className="sticky top-4 space-y-4">
              <div className="overflow-hidden rounded-lg border border-app-line bg-app-surface shadow-sm">
                <div className="h-0.5 bg-gradient-to-r from-[#08A48D] to-teal-300" />
                <div className="p-4">
                  <h3 className="text-sm font-semibold text-app-heading">
                    Session progress
                  </h3>

                  <div className="mt-3 grid grid-cols-2 divide-x divide-app-line rounded-md border border-app-line bg-app-surface-2">
                    <div className="px-3 py-2.5">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-app-muted">
                        Questions
                      </p>
                      <p className="mt-0.5 text-xl font-semibold tabular-nums text-app-heading">
                        {total}
                      </p>
                    </div>
                    <div className="px-3 py-2.5">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-app-muted">
                        Pinned
                      </p>
                      <p className="mt-0.5 text-xl font-semibold tabular-nums text-app-heading">
                        {pinnedCount}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="mb-1.5 flex justify-between text-xs text-app-muted">
                      <span>Marked for revision</span>
                      <span className="font-medium tabular-nums text-app-body">
                        {total ? Math.round((pinnedCount / total) * 100) : 0}%
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-app-surface-3">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{
                          width: `${total ? (pinnedCount / total) * 100 : 0}%`,
                        }}
                        transition={{ duration: 0.5, ease: "easeOut" }}
                        className="h-full bg-[#08A48D]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-app-line bg-app-surface p-4 shadow-sm">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-app-heading">
                  <LuSparkles className="text-app-accent" />
                  Quick tips
                </h3>
                <ul className="mt-2.5 space-y-2 text-sm leading-6 text-app-muted-strong">
                  <li>Use Learn More on any question for a deeper concept breakdown.</li>
                  <li>Pin tough questions, then switch to the Pinned tab to revise them.</li>
                  <li>Load more to generate fresh questions for this role.</li>
                </ul>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Drawer */}
      <Drawer
        isOpen={openLearnMoreDrawer}
        onClose={() => setOpenLearnMoreDrawer(false)}
        title={!isLoading && explanation?.title}
      >
        {isLoading && <LoadingMessage message={loadingMessage} />}

        {errorMsg && (
          <p className="flex gap-2 text-sm text-app-accent">
            <LuCircleAlert />
            {errorMsg}
          </p>
        )}

        {!isLoading && explanation && (
          <Suspense
            fallback={
              <div className="rounded-md border border-app-line bg-app-surface-2 p-4 text-sm text-app-muted-strong">
                Loading explanation…
              </div>
            }
          >
            <AIResponsePreview content={explanation.explanation} />
          </Suspense>
        )}
      </Drawer>
    </DashboardLayout>
  );
};

export default InterviewPrep;