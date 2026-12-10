import React, { useContext, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  LuArrowRight,
  LuBadgeCheck,
  LuSparkles,
  LuShieldCheck,
  LuZap,
  LuLogOut,
} from "react-icons/lu";

import HERO_IMG from "../assets/HERO_IMG.webp";
import { APP_FEATURES } from "../utils/data";
import Login from "./Auth/Login";
import SignUp from "./Auth/SignUp";
import Modal from "../components/Modal";
import { UserContext } from "../context/userContext";
import Footer from "../components/layouts/Footer";
import logo from "../assets/logo.png";

const heroStats = [
  { value: "10x", label: "Faster prep cycles" },
  { value: "24/7", label: "AI interview support" },
  { value: "90%", label: "Answer clarity boost" },
];

const NEW_FEATURES = [
  {
    id: "01",
    title: "Mock Interview",
    tag: "Practice",
    description:
      "Get any question explained, see a model answer, and learn how to make yours better.",
    previewQ: "Explain how the event loop works in Node.js.",
    previewA: "Model answer, key points and how to improve yours…",
  },
  {
    id: "02",
    title: "Resume Check",
    tag: "ATS Score",
    description:
      "Upload your resume and get an ATS score plus clear fixes to improve it.",
  },
  {
    id: "03",
    title: "Project Viva",
    tag: "Viva Prep",
    description:
      "Describe your project and get tough viva-style questions on its design and scale.",
  },
  {
    id: "04",
    title: "Career Roadmap",
    tag: "Plan",
    description:
      "Tell us your skills and get a step-by-step plan to reach your dream role.",
  },
  {
    id: "05",
    title: "HR Round",
    tag: "Mock HR",
    description:
      "Answer real HR questions one by one and get instant, honest feedback.",
  },
];

const fadeUp = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
};

const FeatureCard = ({
  badgeText,
  tag,
  title,
  description,
  previewQ,
  previewA,
  isNew = false,
  index = 0,
}) => {
  const cardRef = useRef(null);

  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  const smoothX = useSpring(mouseX, { stiffness: 280, damping: 26 });
  const smoothY = useSpring(mouseY, { stiffness: 280, damping: 26 });

  const rotateX = useTransform(smoothY, [0, 1], [6.5, -6.5]);
  const rotateY = useTransform(smoothX, [0, 1], [-6.5, 6.5]);

  const spotlightBg = useTransform(
    [smoothX, smoothY],
    ([latestX, latestY]) =>
      `radial-gradient(280px circle at ${latestX * 100}% ${latestY * 100}%, rgba(8, 164, 141, 0.14), transparent 70%)`
  );

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    mouseX.set(x);
    mouseY.set(y);
  };

  const handleMouseLeave = () => {
    mouseX.set(0.5);
    mouseY.set(0.5);
  };

  return (
    <motion.article
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      initial={{ opacity: 0, y: 28, scale: 0.965, rotateX: 6 }}
      whileInView={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{
        type: "spring",
        stiffness: 210,
        damping: 24,
        mass: 0.85,
        delay: Math.min((index % 3) * 0.06 + Math.floor(index / 3) * 0.04, 0.3),
      }}
      style={{
        rotateX,
        rotateY,
        transformPerspective: 950,
      }}
      whileHover={{ y: -5 }}
      className="group relative overflow-hidden rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs transition-colors duration-300 hover:border-[#08A48D]/50 hover:shadow-[0_18px_40px_-14px_rgba(8,164,141,0.22)]"
    >
      {/* Dynamic cursor spotlight overlay */}
      <motion.div
        aria-hidden="true"
        style={{ background: spotlightBg }}
        className="pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
      />

      {/* Sweeping top laser accent bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px] overflow-hidden bg-slate-100">
        <div className="h-full w-full origin-left scale-x-0 bg-gradient-to-r from-[#08A48D] via-[#0dc4a8] to-teal-400 transition-transform duration-500 ease-out group-hover:scale-x-100" />
      </div>

      {/* Corner "New" red pill with subtle live pulse */}
      {isNew && (
        <motion.span
          initial={{ scale: 0.82, opacity: 0 }}
          whileInView={{ scale: 1, opacity: 1 }}
          viewport={{ once: true, amount: "some" }}
          transition={{
            type: "spring",
            stiffness: 360,
            damping: 18,
            delay: 0.08,
          }}
          className="absolute right-3 top-3 z-20 inline-flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-sm shadow-red-600/30"
        >
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-80" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-white" />
          </span>
          New
        </motion.span>
      )}

      {/* Card content */}
      <div className={`relative z-10 ${isNew ? "pr-14" : ""}`}>
        <div className="mb-3 flex items-center gap-2">
          <motion.div
            whileHover={{ scale: 1.12, rotate: -6 }}
            transition={{ type: "spring", stiffness: 400, damping: 16 }}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#08A48D]/10 font-mono text-xs font-bold text-[#08A48D] ring-1 ring-[#08A48D]/25 transition-colors duration-300 group-hover:bg-[#08A48D] group-hover:text-white group-hover:ring-[#08A48D]"
          >
            {badgeText}
          </motion.div>

          {tag && (
            <span className="rounded-md border border-[#08A48D]/25 bg-[#08A48D]/10 px-2 py-0.5 text-[11px] font-semibold text-[#068270] transition-colors duration-300 group-hover:border-[#08A48D]/40 group-hover:bg-[#08A48D]/15">
              {tag}
            </span>
          )}
        </div>

        <h3 className="text-base font-semibold text-slate-950 transition-colors duration-200 group-hover:text-[#066d5e]">
          {title}
        </h3>

        <p className="mt-1.5 text-sm leading-5 text-slate-600">
          {description}
        </p>

        {previewQ && (
          <div className="mt-3 rounded-lg border border-slate-200/80 bg-slate-50/90 px-3 py-2 text-xs transition-all duration-300 group-hover:border-[#08A48D]/30 group-hover:bg-[#08A48D]/[0.04]">
            <p className="font-medium text-slate-800">
              <span className="mr-1.5 inline-block rounded bg-[#08A48D]/15 px-1 py-0.5 font-mono text-[11px] font-bold text-[#068270]">
                Q
              </span>
              {previewQ}
            </p>
            <p className="mt-1 text-slate-500">
              <span className="mr-1.5 inline-block rounded bg-slate-200/80 px-1 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                A
              </span>
              {previewA}
            </p>
          </div>
        )}
      </div>
    </motion.article>
  );
};

const LandingPage = () => {
  const { user, clearUser } = useContext(UserContext);
  const navigate = useNavigate();
  const [openAuthModal, setOpenAuthModal] = useState(false);
  const [currentPage, setCurrentPage] = useState("signup");

  const featuresSectionRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: featuresSectionRef,
    offset: ["start end", "end start"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 190,
    damping: 28,
    restDelta: 0.001,
  });

  // Multi-layer scroll parallax transforms
  const headerParallaxY = useTransform(smoothProgress, [0, 1], [22, -22]);
  const headerOpacity = useTransform(
    smoothProgress,
    [0, 0.14, 0.9, 1],
    [0.55, 1, 1, 0.85]
  );
  const glowLeftY = useTransform(smoothProgress, [0, 1], [-24, 64]);
  const glowRightY = useTransform(smoothProgress, [0, 1], [48, -48]);
  const progressBarScale = useTransform(smoothProgress, [0.08, 0.88], [0, 1]);
  const clampedScale = useSpring(progressBarScale, {
    stiffness: 220,
    damping: 28,
  });

  const featuredStats = useMemo(
    () => [
      { icon: LuZap, text: "Instant question generation" },
      { icon: LuShieldCheck, text: "Secure, role-based prep" },
      { icon: LuBadgeCheck, text: "Built for real interviews" },
    ],
    []
  );

  const allFeatures = useMemo(() => {
    const newItems = NEW_FEATURES.map((item) => ({
      key: `new-${item.id}`,
      badgeText: item.id,
      tag: item.tag,
      title: item.title,
      description: item.description,
      previewQ: item.previewQ,
      previewA: item.previewA,
      isNew: true,
    }));

    const existingItems = APP_FEATURES.map((item, idx) => ({
      key: `app-${item.id}`,
      badgeText: String(NEW_FEATURES.length + idx + 1).padStart(2, "0"),
      tag: null,
      title: item.title,
      description: item.description,
      previewQ: null,
      previewA: null,
      isNew: false,
    }));

    return [...newItems, ...existingItems];
  }, []);

  const handleCTA = () => {
    if (!user) {
      setCurrentPage("signup");
      setOpenAuthModal(true);
      return;
    }

    navigate("/dashboard");
  };

  const handleLogout = () => {
    localStorage.clear();
    if (clearUser) clearUser();
    navigate("/");
  };

  return (
    <>
      {/* MODAL WRAPPER LAYER */}
      <AnimatePresence mode="wait">
        {openAuthModal && (
          <Modal
            isOpen={openAuthModal}
            onClose={() => setOpenAuthModal(false)}
            hideHeader
            maxWidth={currentPage === "login" ? "max-w-md" : "max-w-xl"}
          >
            <div className="w-full">
              {currentPage === "login" && (
                <Login setCurrentPage={setCurrentPage} />
              )}
              {currentPage === "signup" && (
                <SignUp setCurrentPage={setCurrentPage} />
              )}
            </div>
          </Modal>
        )}
      </AnimatePresence>

      <div className="relative min-h-screen overflow-x-hidden bg-white">
        {/* Subtle grid + teal top wash */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[560px]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(15,23,42,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(15,23,42,0.045) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
            maskImage:
              "radial-gradient(ellipse 70% 100% at 50% 0%, black 30%, transparent 75%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 70% 100% at 50% 0%, black 30%, transparent 75%)",
          }}
        />
        <div
          className="pointer-events-none absolute left-1/2 top-0 h-56 w-[680px] -translate-x-1/2 rounded-full blur-[110px]"
          style={{ backgroundColor: "rgba(8, 164, 141, 0.22)" }}
        />

        {/* Compact Unified Navbar */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between px-4 sm:px-6">
            {/* Brand Logo */}
            <a
              href="#"
              className="flex items-center gap-2 focus:outline-none"
              aria-label="IntervyoPrep Home"
            >
              <img
                src={logo}
                alt="IntervyoPrep"
                className="h-7 w-auto sm:h-8"
              />
            </a>

            {/* Center Navigation Links with left-to-right underline */}
            <nav className="hidden items-center gap-6 md:flex">
              <a
                href="#features"
                className="group relative py-1 text-sm font-medium text-slate-600 transition-colors hover:text-slate-950"
              >
                <span>Features</span>
                <span className="absolute bottom-0 left-0 h-0.5 w-full origin-left scale-x-0 bg-[#08A48D] transition-transform duration-300 ease-out group-hover:scale-x-100" />
              </a>
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    setCurrentPage("signup");
                    setOpenAuthModal(true);
                    return;
                  }
                  navigate("/career-assistant");
                }}
                className="group relative py-1 text-sm font-medium text-slate-600 transition-colors hover:text-slate-950"
              >
                <span>Career Assistant</span>
                <span className="absolute bottom-0 left-0 h-0.5 w-full origin-left scale-x-0 bg-[#08A48D] transition-transform duration-300 ease-out group-hover:scale-x-100" />
              </button>
            </nav>

            {/* Right Actions: Only PFP + Logout Icon when logged in */}
            <div className="flex items-center gap-2.5">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => navigate("/dashboard")}
                    title="Go to Dashboard"
                    className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-[#08A48D]/30 bg-[#08A48D]/10 text-xs font-semibold text-[#08A48D] transition-transform hover:scale-105 focus:outline-none"
                  >
                    {user?.profileImageUrl ? (
                      <img
                        src={user.profileImageUrl}
                        alt="Profile"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span>
                        {user?.name?.charAt(0)?.toUpperCase() || "U"}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleLogout}
                    title="Logout"
                    aria-label="Logout"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                  >
                    <LuLogOut className="text-base" />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentPage("login");
                      setOpenAuthModal(true);
                    }}
                    className="inline-flex h-8 items-center rounded-lg px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950"
                  >
                    Log in
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentPage("signup");
                      setOpenAuthModal(true);
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#08A48D] px-3.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#068270]"
                  >
                    <span>Sign up</span>
                    <LuArrowRight className="hidden text-xs sm:inline" />
                  </button>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6">
          {/* Hero */}
          <section className="grid items-center gap-8 py-8 sm:py-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:py-12">
            <motion.div
              {...fadeUp}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="max-w-2xl"
            >
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-md border border-[#08A48D]/25 bg-[#08A48D]/10 px-2.5 py-0.5 text-xs font-semibold text-[#068270]">
                <LuSparkles />
                <span>AI-powered interview prep</span>
              </div>

              <h1 className="text-3xl font-semibold leading-[1.1] tracking-tight text-slate-950 text-balance sm:text-5xl lg:text-[3.4rem]">
                Ace interviews with{" "}
                <span className="bg-[linear-gradient(135deg,#08A48D_0%,#0bc2a7_50%,#057a69_100%)] bg-clip-text text-transparent animate-text-shine">
                  AI-crafted
                </span>{" "}
                prep that feels built for a modern startup.
              </h1>

              <p className="mt-3.5 max-w-xl text-sm leading-6 text-slate-600 sm:text-base">
                Generate role-specific questions, learn through expanded answers,
                pin important concepts, and keep every session organized in a
                clean, premium workspace.
              </p>

              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
                <button
                  type="button"
                  onClick={handleCTA}
                  className="group inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#08A48D] px-5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#068270]"
                >
                  Get started
                  <LuArrowRight className="transition-transform group-hover:translate-x-0.5" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!user) {
                      setCurrentPage("signup");
                      setOpenAuthModal(true);
                      return;
                    }
                    navigate("/career-assistant");
                  }}
                  className="group inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800 transition-colors hover:border-[#08A48D] hover:text-[#068270]"
                >
                  AI Career Assistant Hub
                  <LuArrowRight className="transition-transform group-hover:translate-x-0.5" />
                </button>

                <a
                  href="#features"
                  className="inline-flex h-10 items-center justify-center rounded-lg px-3 text-sm font-medium text-slate-600 transition-colors hover:text-[#08A48D]"
                >
                  Explore features
                </a>
              </div>

              {/* Trust row */}
              <ul className="mt-6 grid gap-x-4 gap-y-2.5 border-t border-slate-200 pt-4 sm:grid-cols-3">
                {featuredStats.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#08A48D]/10 text-[#08A48D]">
                      <Icon className="text-sm" />
                    </span>
                    <span className="text-xs font-medium leading-4 text-slate-700">
                      {text}
                    </span>
                  </li>
                ))}
              </ul>
            </motion.div>

            {/* Product preview */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: "easeOut", delay: 0.08 }}
              className="relative"
            >
              <div
                className="absolute -inset-2 -z-10 rounded-2xl blur-xl"
                style={{
                  background:
                    "linear-gradient(135deg, rgba(8, 164, 141, 0.24), transparent 55%, rgba(13, 196, 168, 0.18))",
                }}
              />

              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_24px_50px_-24px_rgba(15,23,42,0.3)]">
                {/* Window bar */}
                <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3.5 py-2">
                  <div className="flex gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-slate-300" />
                    <span className="h-2 w-2 rounded-full bg-slate-300" />
                    <span className="h-2 w-2 rounded-full bg-slate-300" />
                  </div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Live session overview
                  </p>
                  <span className="w-8" />
                </div>

                <div className="relative bg-slate-950">
                  <img
                    src={HERO_IMG}
                    alt="IntervyoPrep AI career platform illustration"
                    width="1200"
                    height="675"
                    loading="eager"
                    decoding="async"
                    fetchPriority="high"
                    className="h-[260px] w-full object-cover opacity-90 sm:h-[340px] lg:h-[400px]"
                  />

                  <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,23,42,0.05)_0%,rgba(15,23,42,0.65)_100%)]" />

                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    <span className="rounded border border-white/20 bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md">
                      Smooth motion
                    </span>
                    <span className="rounded border border-white/20 bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md">
                      Responsive layout
                    </span>
                  </div>

                  <div className="absolute bottom-3 left-3 right-3 grid grid-cols-3 divide-x divide-white/15 overflow-hidden rounded-lg border border-white/15 bg-white/10 text-white backdrop-blur-md">
                    {heroStats.map((stat) => (
                      <div key={stat.label} className="px-3 py-2">
                        <div className="text-base font-semibold sm:text-lg">
                          {stat.value}
                        </div>
                        <div className="text-[11px] leading-3.5 text-white/75">
                          {stat.label}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </section>

          {/* Award-Level Scroll Choreography Features Section */}
          <section
            ref={featuresSectionRef}
            className="relative scroll-mt-16 py-10 sm:py-12"
            id="features"
          >
            {/* Dual opposing scroll-parallax ambient auras */}
            <motion.div
              aria-hidden="true"
              style={{
                y: glowLeftY,
                backgroundColor: "rgba(8, 164, 141, 0.14)",
              }}
              className="pointer-events-none absolute -left-20 top-24 -z-10 h-64 w-64 rounded-full blur-3xl"
            />
            <motion.div
              aria-hidden="true"
              style={{
                y: glowRightY,
                backgroundColor: "rgba(8, 164, 141, 0.16)",
              }}
              className="pointer-events-none absolute -right-20 bottom-16 -z-10 h-72 w-72 rounded-full blur-3xl"
            />

            {/* Scroll-scrubbed progress rail */}
            <div className="mb-5 flex items-center gap-3">
              <div className="h-[2px] flex-1 overflow-hidden rounded-full bg-slate-100">
                <motion.div
                  style={{ scaleX: clampedScale, transformOrigin: "0% 50%" }}
                  className="h-full w-full bg-gradient-to-r from-[#08A48D] via-[#0dc4a8] to-teal-400"
                />
              </div>
              <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                {allFeatures.length} Modules
              </span>
            </div>

            {/* Section Header with multi-axis scroll parallax & reveal */}
            <motion.div
              style={{ y: headerParallaxY, opacity: headerOpacity }}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="mb-6 flex flex-col gap-3 border-b border-slate-200 pb-5 lg:flex-row lg:items-end lg:justify-between"
            >
              <div className="max-w-2xl">
                <motion.div
                  whileHover={{ scale: 1.03 }}
                  className="mb-2 inline-flex items-center gap-1.5 rounded-md border border-[#08A48D]/25 bg-[#08A48D]/10 px-2.5 py-0.5 text-xs font-semibold text-[#068270] shadow-2xs"
                >
                  <motion.span
                    animate={{ rotate: [0, -12, 12, 0] }}
                    transition={{
                      repeat: Infinity,
                      repeatDelay: 4,
                      duration: 0.8,
                      ease: "easeInOut",
                    }}
                    className="inline-flex"
                  >
                    <LuBadgeCheck className="text-[#08A48D]" />
                  </motion.span>
                  <span>Core Platform Capabilities</span>
                </motion.div>

                <h2 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
                  A polished prep system,{" "}
                  <span className="bg-gradient-to-r from-slate-950 via-[#08A48D] to-[#067a68] bg-clip-text text-transparent">
                    not just a question generator
                  </span>
                </h2>
              </div>

              <p className="max-w-md text-sm leading-5 text-slate-600">
                Built to feel like a modern SaaS product with clean hierarchy,
                focused prep tools, subtle motion, and strong visual feedback.
              </p>
            </motion.div>

            {/* Unified Cards Grid */}
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {allFeatures.map((feature, index) => (
                <FeatureCard
                  key={feature.key}
                  index={index}
                  badgeText={feature.badgeText}
                  tag={feature.tag}
                  title={feature.title}
                  description={feature.description}
                  previewQ={feature.previewQ}
                  previewA={feature.previewA}
                  isNew={feature.isNew}
                />
              ))}
            </div>
          </section>

          {/* Closing band */}
          <section className="pb-10 pt-2 sm:pb-14">
            <div className="relative overflow-hidden rounded-xl bg-slate-950 px-5 py-7 sm:px-8 sm:py-9">
              <div
                className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full blur-[100px]"
                style={{ backgroundColor: "rgba(8, 164, 141, 0.32)" }}
              />

              <div className="relative grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
                <div>
                  <div className="mb-3 inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-2.5 py-0.5 text-xs font-semibold text-slate-300">
                    <LuShieldCheck className="text-[#0dc4a8]" />
                    <span>Accessible, fast, and responsive</span>
                  </div>
                  <h2 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
                    Built to feel calm, premium, and ready for production.
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm leading-5 text-slate-400">
                    The interface now uses consistent cards, soft surfaces, glass
                    effects where appropriate, stronger spacing, and motion that
                    guides attention without overwhelming the user.
                  </p>

                  <button
                    type="button"
                    onClick={handleCTA}
                    className="group mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-[#08A48D] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0dc4a8]"
                  >
                    Get started
                    <LuArrowRight className="transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>

                <div className="grid divide-y divide-white/10 overflow-hidden rounded-lg border border-white/10 bg-white/[0.04]">
                  {heroStats.map((stat) => (
                    <div
                      key={stat.label}
                      className="flex items-center justify-between px-4 py-3"
                    >
                      <div>
                        <div className="text-lg font-semibold text-white">
                          {stat.value}
                        </div>
                        <div className="text-xs text-slate-400">
                          {stat.label}
                        </div>
                      </div>
                      <LuBadgeCheck className="text-lg text-[#0dc4a8]" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </main>

        <Footer />
      </div>
    </>
  );
};

export default LandingPage;