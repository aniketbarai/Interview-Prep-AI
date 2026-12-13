import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LuArrowRight, LuLayoutGrid, LuPlus, LuSearch } from "react-icons/lu";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";

import DashboardLayout from "../../components/layouts/DashboardLayout";
import SummaryCard from "../../components/Cards/SummaryCard";
import Modal from "../../components/Modal";
import CreateSessionForm from "./CreateSessionForm";
import DeleteAlertContent from "../../components/DeleteAlertContent";
import LoadingMessage from "../../components/Loader/LoadingMessage";

import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import { CARD_BG } from "../../utils/data";

const Dashboard = () => {
  const navigate = useNavigate();

  const [openCreateModal, setOpenCreateModal] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [openDeleteAlert, setOpenDeleteAlert] = useState({
    open: false,
    data: null,
  });

  const stats = useMemo(
    () => [
      {
        label: "Total sessions",
        value: sessions.length,
        bar: "bg-[#08A48D]",
      },
      {
        label: "Pinned workflow",
        value: sessions.reduce(
          (count, session) =>
            count + (session?.questions?.filter((q) => q?.isPinned)?.length || 0),
          0
        ),
        bar: "bg-sky-500 dark:bg-sky-400",
      },
      {
        label: "Practice depth",
        value: `${sessions.reduce(
          (count, session) => count + (session?.questions?.length || 0),
          0
        )} Qs`,
        bar: "bg-emerald-500 dark:bg-emerald-400",
      },
    ],
    [sessions]
  );

  const filteredSessions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sessions;
    return sessions.filter((s) =>
      [s?.role, s?.topicsToFocus, s?.description, s?.experience]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [sessions, query]);

  const fetchAllSession = async () => {
    try {
      setIsLoading(true);
      const res = await axiosInstance.get(API_PATHS.SESSION.GET_ALL);
      setSessions(res.data.sessions || []);
    } catch (error) {
      toast.error("Failed to fetch sessions");
    } finally {
      setIsLoading(false);
    }
  };

  const deleteSession = async (sessionData) => {
    if (!sessionData?._id) return;

    try {
      await axiosInstance.delete(API_PATHS.SESSION.DELETE(sessionData._id));

      setSessions((prev) => prev.filter((item) => item._id !== sessionData._id));
      setOpenDeleteAlert({ open: false, data: null });
      toast.success("Session deleted");
    } catch (error) {
      toast.error("Delete failed");
    }
  };

  useEffect(() => {
    fetchAllSession();
  }, []);

  return (
    <DashboardLayout>
      <div className="pb-20">
        {/* Dashboard Title Header Section */}
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="mb-6 overflow-hidden rounded-lg border border-app-line bg-app-surface shadow-sm"
        >
          {/* thin brand accent line */}
          <div className="h-1 w-full bg-gradient-to-r from-[#08A48D] via-[#0dc4a8] to-teal-300" />

          <div className="flex flex-col gap-6 px-5 py-6 sm:px-7 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
            <div className="max-w-2xl">
              <div className="mb-3 inline-flex items-center gap-2 rounded-md border border-app-line bg-app-surface-2 px-2.5 py-1 text-xs font-medium text-app-muted-strong">
                <LuLayoutGrid className="text-app-accent" />
                <span>Interview session dashboard</span>
              </div>

              <h1 className="text-2xl font-semibold leading-tight tracking-tight text-app-heading sm:text-3xl">
                Build, revisit, and refine every interview prep session.
              </h1>

              <p className="mt-2.5 text-sm leading-6 text-app-muted-strong">
                Keep your sessions organized in one premium workspace. Open a card
                to continue practicing, pin the questions that matter, or launch a
                fresh prep flow in seconds.
              </p>
            </div>

            {/* Performance Stats Cards Group */}
            <div className="grid grid-cols-3 divide-x divide-app-line overflow-hidden rounded-md border border-app-line bg-app-surface-2 lg:min-w-[440px]">
              {stats.map((stat) => (
                <div key={stat.label} className="relative px-4 py-4">
                  <span
                    className={`absolute left-0 top-0 h-0.5 w-full ${stat.bar}`}
                  />
                  <p className="text-[11px] font-medium uppercase tracking-wider text-app-muted">
                    {stat.label}
                  </p>
                  <p className="mt-1.5 text-2xl font-semibold tabular-nums text-app-heading">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </motion.section>

        {/* Section toolbar */}
        {!isLoading && sessions.length > 0 && (
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-baseline gap-2">
              <h2 className="text-base font-semibold text-app-heading">
                Your sessions
              </h2>
              <span className="rounded bg-app-surface-3 px-1.5 py-0.5 text-xs font-medium text-app-muted-strong">
                {filteredSessions.length}
              </span>
            </div>

            <div className="relative sm:w-72">
              <LuSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-app-subtle" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by role, topic or experience"
                className="h-9 w-full rounded-md border border-app-line bg-app-surface pl-9 pr-3 text-sm text-app-heading outline-none transition placeholder:text-app-subtle focus:border-[#08A48D] focus:ring-2 focus:ring-[#08A48D]/15"
              />
            </div>
          </div>
        )}

        {/* Dynamic Context Processing Area */}
        {isLoading && (
          <div className="py-14">
            <LoadingMessage message="Loading interview sessions..." />
          </div>
        )}

        {!isLoading && sessions.length === 0 && (
          <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="mx-auto max-w-2xl rounded-lg border border-app-line bg-app-surface px-6 py-10 text-center shadow-sm sm:px-10"
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-[#08A48D]/10 text-app-accent ring-1 ring-app-accent/25">
              <LuPlus className="text-2xl" />
            </div>

            <h2 className="mt-4 text-xl font-semibold text-app-heading">
              No sessions yet
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-app-muted-strong">
              Create your first interview session to generate role-specific
              questions, save your progress, and start practicing in a polished
              workflow.
            </p>

            <button
              type="button"
              onClick={() => setOpenCreateModal(true)}
              className="mt-5 inline-flex h-10 items-center gap-2 rounded-md bg-[#08A48D] px-5 text-sm font-medium text-white transition-colors hover:bg-[#068270]"
            >
              Create session
              <LuArrowRight />
            </button>
          </motion.section>
        )}

        {!isLoading && sessions.length > 0 && filteredSessions.length === 0 && (
          <p className="py-12 text-center text-sm text-app-muted">
            No sessions match “{query}”.
          </p>
        )}

        {!isLoading && filteredSessions.length > 0 && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {filteredSessions.map((data, index) => (
                <motion.div
                  layout
                  key={data?._id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.25, delay: index * 0.03, ease: "easeOut" }}
                  className="rounded-lg transition-shadow duration-200 hover:shadow-lg hover:shadow-black/5 dark:hover:shadow-black/40"
                >
                  <SummaryCard
                    colors={CARD_BG[index % CARD_BG.length]}
                    role={data?.role}
                    topicsToFocus={data?.topicsToFocus}
                    experience={data?.experience}
                    questions={data?.questions?.length}
                    description={data?.description}
                    lastUpdated={
                      data?.updatedAt
                        ? new Date(data.updatedAt).toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : ""
                    }
                    onSelect={() => navigate(`/interview-prep/${data?._id}`)}
                    onDelete={() => setOpenDeleteAlert({ open: true, data })}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* Global Fixed Creation Action Floating Trigger */}
        <button
          type="button"
          onClick={() => setOpenCreateModal(true)}
          className="fixed bottom-5 right-5 z-20 inline-flex h-11 items-center gap-2 rounded-md bg-app-inverse px-4 text-sm font-medium text-app-fg shadow-lg shadow-black/10 dark:shadow-black/50 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#08A48D] sm:right-8"
        >
          <LuPlus className="text-lg" />
          <span className="hidden sm:inline">Add new</span>
        </button>
      </div>

      {/* ========================================================= */}
      {/* GLOBAL MODAL ISOLATION ARCHITECTURE LAYER                 */}
      {/* ========================================================= */}
      <AnimatePresence>
        {/* A. Session Creation Flow Sheet Form Window */}
        {openCreateModal && (
          <Modal
            isOpen={openCreateModal}
            onClose={() => setOpenCreateModal(false)}
            hideHeader
            maxWidth="max-w-2xl"
          >
            <CreateSessionForm onClose={() => setOpenCreateModal(false)} />
          </Modal>
        )}

        {/* B. Destructive Alert Deletion Dialog Block Box */}
        {openDeleteAlert.open && (
          <Modal
            isOpen={openDeleteAlert.open}
            onClose={() => setOpenDeleteAlert({ open: false, data: null })}
            hideHeader
            maxWidth="max-w-md"
          >
            <DeleteAlertContent
              content="Are you sure you want to delete this session?"
              onDelete={() => deleteSession(openDeleteAlert.data)}
            />
          </Modal>
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
};

export default Dashboard;