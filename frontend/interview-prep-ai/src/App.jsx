import React, { Suspense, lazy, useContext, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Toaster } from "react-hot-toast";

import UserProvider, { UserContext } from "./context/userContext";
import ThemeProvider, { useTheme } from "./context/themeContext";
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
const ProfilePage = lazy(() => import("./pages/Profile/ProfilePage"));

// Career Intelligence Suite
const CareerIntelligenceLayout = lazy(() => import("./pages/CareerIntelligence/CareerIntelligenceLayout"));
const CareerHomePage = lazy(() => import("./pages/CareerIntelligence/CareerHomePage"));
const JDDecoderPage = lazy(() => import("./pages/CareerIntelligence/JDDecoderPage"));
const SkillGapRadarPage = lazy(() => import("./pages/CareerIntelligence/SkillGapRadarPage"));
const CompanyIntelligencePage = lazy(() => import("./pages/CareerIntelligence/CompanyIntelligencePage"));
const RoadmapPage = lazy(() => import("./pages/CareerIntelligence/RoadmapPage"));
const SavedReportsPage = lazy(() => import("./pages/CareerIntelligence/SavedReportsPage"));

// Guided 5-step Career Intelligence flow (resume → JD → gap → company → prep)
const CareerFlowLayout = lazy(() => import("./pages/CareerIntelligence/flow/CareerFlowLayout"));
const FlowEntryPage = lazy(() => import("./pages/CareerIntelligence/flow/FlowEntryPage"));
const SkillAnalyzerPage = lazy(() => import("./pages/CareerIntelligence/flow/SkillAnalyzerPage"));
const JDStepPage = lazy(() => import("./pages/CareerIntelligence/flow/JDStepPage"));
const SkillGapStepPage = lazy(() => import("./pages/CareerIntelligence/flow/SkillGapStepPage"));
const CompanyStepPage = lazy(() => import("./pages/CareerIntelligence/flow/CompanyStepPage"));
const PreparationStepPage = lazy(() => import("./pages/CareerIntelligence/flow/PreparationStepPage"));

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
  <div className="flex min-h-screen items-center justify-center bg-app-surface-2">
    <SpinnerLoader fullscreen text="Loading experience..." />
  </div>
);

// Auth guard: keeps nav links "working" — logged-out visitors are sent to
// the landing page (with its login modal) instead of hitting a 401 loop.
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useContext(UserContext);
  if (loading) return routeFallback;
  return user ? children : <Navigate to="/" replace />;
};

const page = (Component) => (
  <motion.div variants={pageVariants} initial="initial" animate="animate" exit="exit">
    <Suspense fallback={routeFallback}>
      <Component />
    </Suspense>
  </motion.div>
);

const protectedPage = (Component) => (
  <ProtectedRoute>{page(Component)}</ProtectedRoute>
);

const AnimatedRoutes = () => {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={page(LandingPage)} />
        <Route path="/dashboard" element={protectedPage(Dashboard)} />
        <Route path="/profile" element={protectedPage(ProfilePage)} />
        <Route path="/interview-prep/:sessionId" element={protectedPage(InterviewPrep)} />
        <Route path="/career-assistant" element={protectedPage(CareerAssistantHub)} />
        <Route path="/career-assistant/interview" element={protectedPage(InterviewCoachPage)} />
        <Route path="/career-assistant/resume" element={protectedPage(ResumeReviewerPage)} />
        <Route path="/career-assistant/project" element={protectedPage(ProjectReviewerPage)} />
        <Route path="/career-assistant/roadmap" element={protectedPage(CareerAdvisorPage)} />
        <Route path="/career-assistant/hr" element={protectedPage(HRInterviewerPage)} />
        {/* Career Intelligence Suite — shared layout with its own sub-navigation */}
        <Route path="/career-intelligence" element={protectedPage(CareerIntelligenceLayout)}>
          <Route index element={page(CareerHomePage)} />
          <Route path="jd-decoder" element={page(JDDecoderPage)} />
          <Route path="skill-gap" element={page(SkillGapRadarPage)} />
          <Route path="company" element={page(CompanyIntelligencePage)} />
          <Route path="roadmap" element={page(RoadmapPage)} />
          <Route path="reports" element={page(SavedReportsPage)} />
        </Route>
        {/* Guided flow — resume → JD → gap → company → preparation */}
        <Route path="/career-intelligence/start" element={protectedPage(CareerFlowLayout)}>
          <Route index element={page(FlowEntryPage)} />
          <Route path="skills" element={page(SkillAnalyzerPage)} />
          <Route path="jd" element={page(JDStepPage)} />
          <Route path="gap" element={page(SkillGapStepPage)} />
          <Route path="company-intel" element={page(CompanyStepPage)} />
          <Route path="preparation" element={page(PreparationStepPage)} />
        </Route>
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

// Toasts must follow the chosen theme, which means reading the context — so
// this is its own component rather than inline toastOptions on <App>.
const ThemedToaster = () => {
  const { isDark } = useTheme();
  return (
    <Toaster
      position="top-right"
      toastOptions={{
        duration: 3500,
        style: {
          fontSize: "13px",
          borderRadius: "14px",
          background: isDark ? "#151d28" : "rgba(255,255,255,0.96)",
          color: isDark ? "#e6edf5" : "#0f172a",
          boxShadow: isDark
            ? "0 18px 50px -26px rgba(0,0,0,0.8)"
            : "0 18px 50px -26px rgba(15,23,42,0.38)",
          border: isDark
            ? "1px solid rgba(255,255,255,0.10)"
            : "1px solid rgba(148,163,184,0.25)",
        },
      }}
    />
  );
};

const App = () => {
  return (
    <ThemeProvider>
      <UserProvider>
      <AppContent />
      <ThemedToaster />
        <Suspense fallback={null}>
          <SpeedInsights />
        </Suspense>
      </UserProvider>
    </ThemeProvider>
  );
};

export default App;
