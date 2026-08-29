import React, { Suspense, lazy, useContext, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Toaster } from "react-hot-toast";

import UserProvider, { UserContext } from "./context/userContext";
import SpinnerLoader from "./components/Loader/SpinnerLoader";

const SpeedInsights = lazy(() =>
  import("@vercel/speed-insights/react").then((module) => ({ default: module.SpeedInsights }))
);

const LandingPage = lazy(() => import("./pages/LandingPage"));
const Dashboard = lazy(() => import("./pages/Home/Dashboard"));
const InterviewPrep = lazy(() => import("./pages/InterviewPrep/InterviewPrep"));
const CareerAssistantHub = lazy(() => import("./pages/CareerAssistant/CareerAssistantHub"));
const InterviewCoachPage = lazy(() => import("./pages/CareerAssistant/pages/InterviewCoachPage"));
const ResumeReviewerPage = lazy(() => import("./pages/CareerAssistant/pages/ResumeReviewerPage"));
const ProjectReviewerPage = lazy(() => import("./pages/CareerAssistant/pages/ProjectReviewerPage"));
const CareerAdvisorPage = lazy(() => import("./pages/CareerAssistant/pages/CareerAdvisorPage"));
const HRInterviewerPage = lazy(() => import("./pages/CareerAssistant/pages/HRInterviewerPage"));

const pageVariants = {
  initial: { opacity: 0, y: 14, filter: "blur(6px)" },
  animate: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.35, ease: "easeOut" },
  },
  exit: {
    opacity: 0,
    y: -10,
    filter: "blur(4px)",
    transition: { duration: 0.2, ease: "easeIn" },
  },
};

const ScrollToTop = () => {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [location.pathname]);

  return null;
};

const routeFallback = (
  <div className="flex min-h-screen items-center justify-center bg-slate-50">
    <SpinnerLoader fullscreen text="Loading experience..." />
  </div>
);

const AnimatedRoutes = () => {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route
          path="/"
          element={
            <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
              <Suspense fallback={routeFallback}>
                <LandingPage />
              </Suspense>
            </motion.div>
          }
        />
        <Route
          path="/dashboard"
          element={
            <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
              <Suspense fallback={routeFallback}>
                <Dashboard />
              </Suspense>
            </motion.div>
          }
        />
        <Route
          path="/interview-prep/:sessionId"
          element={
            <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
              <Suspense fallback={routeFallback}>
                <InterviewPrep />
              </Suspense>
            </motion.div>
          }
        />
        <Route
          path="/career-assistant"
          element={
            <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
              <Suspense fallback={routeFallback}>
                <CareerAssistantHub />
              </Suspense>
            </motion.div>
          }
        />
        <Route
          path="/career-assistant/interview"
          element={
            <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
              <Suspense fallback={routeFallback}>
                <InterviewCoachPage />
              </Suspense>
            </motion.div>
          }
        />
        <Route
          path="/career-assistant/resume"
          element={
            <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
              <Suspense fallback={routeFallback}>
                <ResumeReviewerPage />
              </Suspense>
            </motion.div>
          }
        />
        <Route
          path="/career-assistant/project"
          element={
            <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
              <Suspense fallback={routeFallback}>
                <ProjectReviewerPage />
              </Suspense>
            </motion.div>
          }
        />
        <Route
          path="/career-assistant/roadmap"
          element={
            <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
              <Suspense fallback={routeFallback}>
                <CareerAdvisorPage />
              </Suspense>
            </motion.div>
          }
        />
        <Route
          path="/career-assistant/hr"
          element={
            <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
              <Suspense fallback={routeFallback}>
                <HRInterviewerPage />
              </Suspense>
            </motion.div>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
};

const AppContent = () => {
  const { loading } = useContext(UserContext);

  if (loading) {
    return <SpinnerLoader fullscreen text="Warming up your workspace..." />;
  }

  return (
    <Router>
      <ScrollToTop />
      <AnimatedRoutes />
    </Router>
  );
};

const App = () => {
  return (
    <UserProvider>
      <AppContent />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            fontSize: "13px",
            borderRadius: "14px",
            background: "rgba(255,255,255,0.96)",
            color: "#0f172a",
            boxShadow: "0 18px 50px -26px rgba(15,23,42,0.38)",
            border: "1px solid rgba(148,163,184,0.25)",
          },
        }}
      />
      <Suspense fallback={null}>
        <SpeedInsights />
      </Suspense>
    </UserProvider>
  );
};

export default App;
