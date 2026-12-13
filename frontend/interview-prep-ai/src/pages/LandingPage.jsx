import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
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
  LuClock,
  LuTarget,
  LuCircleCheck,
  LuTrendingUp,
  LuMic,
  LuQuote,
  LuPin,
  LuBookmark,
  LuSmartphone,
  LuLayers,
  LuSearch,
  LuMoon,
  LuSun,
} from "react-icons/lu";

import HERO_IMG from "../assets/HERO_IMG.webp";
import HR_ROUND_DEMO from "../assets/HR_ROUND_DEMO.png";
import MOBILE_QA_DEMO from "../assets/MOBILE_QA_DEMO.png";
import { APP_FEATURES } from "../utils/data";
import Login from "./Auth/Login";
import SignUp from "./Auth/SignUp";
import Modal from "../components/Modal";
import { UserContext } from "../context/userContext";
import Footer from "../components/layouts/Footer";
import BrandLogo from "../components/BrandLogo";
import { useTheme } from "../context/themeContext";

// Numeric so each one can animate 0 → target. `suffix` carries the unit.
const heroStats = [
  { value: 10, suffix: "x", label: "Faster prep cycles" },
  { value: 24, suffix: "/7", label: "AI interview support" },
  { value: 90, suffix: "%", label: "Answer clarity boost" },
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

// ---------------------------------------------------------------------------
// Proof section: a live HR-round demo (left) next to the pitch (right).
// Split is a hard 50/50 from lg up; it stacks on mobile with the visual first
// so the demo leads.
// ---------------------------------------------------------------------------

const PROOF_ANSWER =
  "I am a backend engineer with 5 years building payment APIs at scale. I moved into platform work because I like owning reliability end to end, and this role is the closest match to that.";

const PROOF_POINTS = [
  "Answer graded line by line",
  "Follow-up questions adapt to what you said",
  "Drills that target the exact gaps found",
];

const PROOF_METRICS = [
  { value: 3, decimals: 1, suffix: "s", label: "Feedback latency" },
  { value: 40, suffix: "+", label: "HR question bank" },
  { value: 100, suffix: "%", label: "Feedback coverage" },
];

// ---------------------------------------------------------------------------
// Count-up numbers: every figure on the page runs 0 → target the first time it
// scrolls into view.
//
// Performance notes (the page already carries a lot of scroll motion):
//   - ONE IntersectionObserver is shared by every counter, not one each.
//   - Values are written straight to the node's textContent inside rAF, so the
//     animation never triggers a React re-render — 15+ counters cost one frame
//     budget, not fifteen component updates.
//   - Each counter unobserves itself as soon as it has started.
// ---------------------------------------------------------------------------
const easeOutExpo = (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

const counterStarters = new Map();
let sharedCounterObserver = null;

const getCounterObserver = () => {
  if (typeof IntersectionObserver === "undefined") return null;
  if (!sharedCounterObserver) {
    sharedCounterObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const start = counterStarters.get(entry.target);
          if (start) start();
          counterStarters.delete(entry.target);
          sharedCounterObserver.unobserve(entry.target);
        }
      },
      { threshold: 0.35 }
    );
  }
  return sharedCounterObserver;
};

const CountUp = ({
  to,
  from = 0,
  duration = 1200,
  decimals = 0,
  pad = 0,
  prefix = "",
  suffix = "",
  className = "",
}) => {
  const numRef = useRef(null);

  useEffect(() => {
    const node = numRef.current;
    if (!node) return undefined;

    const fmt = (v) => {
      const fixed = Number(v).toFixed(decimals);
      return pad ? fixed.padStart(pad, "0") : fixed;
    };

    // Always start at the floor, never at the target.
    node.textContent = fmt(from);

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const observer = getCounterObserver();
    if (reduced || !observer) {
      node.textContent = fmt(to);
      return undefined;
    }

    let frame = 0;
    const start = () => {
      const t0 = performance.now();
      const tick = (now) => {
        const p = Math.min((now - t0) / duration, 1);
        node.textContent = fmt(from + (to - from) * easeOutExpo(p));
        if (p < 1) frame = requestAnimationFrame(tick);
        else node.textContent = fmt(to);
      };
      frame = requestAnimationFrame(tick);
    };

    counterStarters.set(node, start);
    observer.observe(node);

    return () => {
      counterStarters.delete(node);
      observer.unobserve(node);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [to, from, duration, decimals, pad]);

  // Render the floor (padded) on the very first pass too, so the markup is
  // correct without JS and there is no 0 → "00" flash before the effect runs.
  const initial = pad
    ? Number(from).toFixed(decimals).padStart(pad, "0")
    : Number(from).toFixed(decimals);

  return (
    <span className={className}>
      {prefix}
      <span ref={numRef}>{initial}</span>
      {suffix}
    </span>
  );
};

// Types the sample answer out, the way the real product fills the box.
// The text is written straight into the DOM on an interval instead of through
// state: at one character per 18ms, a re-render per character is pure waste.
const TypewriterAnswer = ({ text, active }) => {
  const textRef = useRef(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const node = textRef.current;
    if (!node) return undefined;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (!active) {
      node.textContent = "";
      return undefined;
    }
    if (reduced) {
      node.textContent = text;
      setDone(true);
      return undefined;
    }

    let i = 0;
    node.textContent = "";
    setDone(false);
    const id = setInterval(() => {
      i += 1;
      node.textContent = text.slice(0, i);
      if (i >= text.length) {
        clearInterval(id);
        setDone(true);
      }
    }, 18);
    return () => clearInterval(id);
  }, [active, text]);

  return (
    <span>
      <span ref={textRef} />
      {!done && (
        <span className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[2px] animate-pulse bg-app-accent" />
      )}
      {done && (
        <motion.span
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="ml-1.5 inline-flex items-center gap-1 rounded-full bg-[#08A48D]/15 px-2 py-0.5 align-middle text-[10px] font-semibold text-app-accent ring-1 ring-[#08A48D]/40"
        >
          <LuCircleCheck className="text-[11px]" />
          scored
        </motion.span>
      )}
    </span>
  );
};

// ---------------------------------------------------------------------------
// Mobile showcase — the same workspace on a phone, framed like an actual
// device. Sits before the feature grid so the product is seen before it is
// described.
// ---------------------------------------------------------------------------

const PHONE_POINTS = [
  {
    icon: LuSearch,
    title: "Ask, then read the long answer",
    body: "Every question opens into a full explanation, so you learn the reasoning instead of memorising a line.",
  },
  {
    icon: LuPin,
    title: "Pin what you keep forgetting",
    body: "Flag an answer once and it comes back in revision — no digging through notes the night before.",
  },
  {
    icon: LuLayers,
    title: "One indexed space per role",
    body: "Questions stack per role with counts, so a 40-question set stays navigable on a 6-inch screen.",
  },
];

// Deterministic star field — no Math.random so SSR and client agree.
const PHONE_STARS = [
  { cx: 18, cy: 22, r: 1.1, o: 0.85, d: 3.2, delay: 0 },
  { cx: 62, cy: 14, r: 0.9, o: 0.6, d: 4.1, delay: 0.6 },
  { cx: 88, cy: 30, r: 1.3, o: 0.9, d: 3.6, delay: 1.1 },
  { cx: 34, cy: 48, r: 0.8, o: 0.5, d: 5.0, delay: 0.3 },
  { cx: 76, cy: 62, r: 1.0, o: 0.7, d: 4.4, delay: 1.6 },
  { cx: 12, cy: 74, r: 0.9, o: 0.55, d: 3.9, delay: 0.9 },
  { cx: 54, cy: 88, r: 1.2, o: 0.75, d: 4.8, delay: 0.2 },
  { cx: 92, cy: 84, r: 0.7, o: 0.45, d: 3.4, delay: 1.4 },
];

const PhoneFrame = ({ children, className = "" }) => (
  <div
    className={`relative rounded-[2.75rem] border border-slate-700/60 bg-[#0b1016] p-[3px] shadow-[0_50px_120px_-40px_rgba(2,6,23,0.95),0_0_0_1px_rgba(255,255,255,0.06)_inset] ${className}`}
  >
    {/* side buttons */}
    <span aria-hidden="true" className="absolute -left-[2px] top-[22%] h-10 w-[2px] rounded-l bg-slate-400/70 dark:bg-slate-600/70" />
    <span aria-hidden="true" className="absolute -left-[2px] top-[34%] h-14 w-[2px] rounded-l bg-slate-400/70 dark:bg-slate-600/70" />
    <span aria-hidden="true" className="absolute -right-[2px] top-[28%] h-16 w-[2px] rounded-r bg-slate-400/70 dark:bg-slate-600/70" />

    <div className="relative overflow-hidden rounded-[2.6rem] bg-[#05070a] ring-1 ring-black/60">
      {/* status bar */}
      <div className="relative z-20 flex items-center justify-between px-5 pb-1 pt-[10px] text-[9px] font-semibold tracking-tight text-white/90">
        <span>9:41</span>
        <div className="flex items-center gap-[3px] opacity-90">
          <span className="flex items-end gap-[1.5px]">
            <span className="h-[3px] w-[2px] rounded-sm bg-white/80" />
            <span className="h-[5px] w-[2px] rounded-sm bg-white/80" />
            <span className="h-[7px] w-[2px] rounded-sm bg-white/80" />
            <span className="h-[9px] w-[2px] rounded-sm bg-white/40" />
          </span>
          <span className="ml-1 inline-flex h-[8px] w-[13px] items-center rounded-[2px] border border-white/70 px-[1.5px]">
            <span className="h-[4px] w-[7px] rounded-[1px] bg-white/85" />
          </span>
        </div>
      </div>

      {/* dynamic island */}
      <div className="pointer-events-none absolute left-1/2 top-[7px] z-30 h-[17px] w-[62px] -translate-x-1/2 rounded-full bg-black">
        <span className="absolute right-[6px] top-1/2 h-[4px] w-[4px] -translate-y-1/2 rounded-full bg-[#101a24]" />
      </div>

      {children}

      {/* home indicator */}
      <div className="relative z-20 flex justify-center pb-1.5 pt-1">
        <span className="h-[3px] w-[84px] rounded-full bg-white/30" />
      </div>
    </div>
  </div>
);

const MobileShowcase = ({ onStart }) => {
  const sectionRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const drift = useSpring(scrollYProgress, { stiffness: 110, damping: 30, restDelta: 0.001 });
  const phoneY = useTransform(drift, [0, 1], [40, -40]);
  const phoneRotate = useTransform(drift, [0, 0.5, 1], [-3.5, 0, 3.5]);
  const copyY = useTransform(drift, [0, 1], [-20, 26]);

  return (
    <section ref={sectionRef} className="relative overflow-hidden py-12 sm:py-16">
      {/* full-bleed backdrop — spans the viewport, not just the container */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,var(--landing-band-soft)_0%,var(--landing-band)_45%,var(--app-surface)_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-50 dark:opacity-30"
        style={{
          backgroundImage:
            "radial-gradient(circle at 18% 28%, rgba(8,164,141,0.10) 0%, transparent 42%), radial-gradient(circle at 82% 66%, rgba(8,164,141,0.08) 0%, transparent 46%)",
        }}
      />

      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
          {/* LEFT — copy */}
          <motion.div style={{ y: copyY }} className="order-2 lg:order-1">
            <motion.div
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.3 }}
              variants={{ hidden: {}, show: { transition: { staggerChildren: 0.085 } } }}
            >
              <motion.div
                variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } }}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#08A48D]/25 bg-app-surface px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-app-accent shadow-xs"
              >
                <LuSmartphone className="text-xs" />
                Works on the phone
              </motion.div>

              <motion.h2
                variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }}
                className="mt-4 text-2xl font-semibold leading-[1.15] tracking-tight text-white text-balance sm:text-[2.1rem]"
              >
                Your whole prep library,{" "}
                <span className="bg-[linear-gradient(135deg,#08A48D_0%,#0bc2a7_55%,#057a69_100%)] bg-clip-text text-transparent dark:bg-[linear-gradient(135deg,#5eead4_0%,#0dc4a8_55%,#2dd4bf_100%)]">
                  readable on a bus.
                </span>
              </motion.h2>

              <motion.p
                variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } }}
                className="mt-3 max-w-lg text-sm leading-6 text-app-muted-strong sm:text-[15px]"
              >
                Deep answers are long by design — that is where the learning is.
                So the reading experience is built for a thumb: indexed questions,
                collapsible answers, and pinned concepts that follow you between
                devices.
              </motion.p>

              <ul className="mt-6 space-y-4">
                {PHONE_POINTS.map((point) => (
                  <motion.li
                    key={point.title}
                    variants={{ hidden: { opacity: 0, x: -14 }, show: { opacity: 1, x: 0 } }}
                    className="group flex gap-3"
                  >
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#08A48D]/20 bg-app-surface text-app-accent shadow-xs transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:shadow-md">
                      <point.icon className="text-sm" />
                    </span>
                    <div>
                      <p className="text-[13.5px] font-semibold text-app-heading">{point.title}</p>
                      <p className="mt-0.5 text-[12.5px] leading-5 text-app-muted-strong">{point.body}</p>
                    </div>
                  </motion.li>
                ))}
              </ul>

              <motion.div
                variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } }}
                className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:items-center"
              >
                <button
                  type="button"
                  onClick={onStart}
                  className="group inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#08A48D] px-5 text-sm font-semibold text-white shadow-[0_10px_30px_-12px_rgba(8,164,141,0.8)] transition-all hover:bg-[#0dc4a8]"
                >
                  Open my workspace
                  <LuArrowRight className="transition-transform duration-300 group-hover:translate-x-1" />
                </button>
                <span className="text-[11px] text-app-muted">
                  Mobile, tablet and desktop — same data
                </span>
              </motion.div>
            </motion.div>
          </motion.div>

          {/* RIGHT — the device */}
          <motion.div
            style={{ y: phoneY, rotate: phoneRotate }}
            className="order-1 flex justify-center lg:order-2"
          >
            <motion.div
              initial={{ opacity: 0, y: 40, scale: 0.94 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ type: "spring", stiffness: 140, damping: 20, mass: 0.9 }}
              className="relative"
            >
              {/* halo behind the device */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-8 -z-10 rounded-[3rem] blur-3xl"
                style={{ backgroundColor: "rgba(8,164,141,0.16)" }}
              />

              {/* faint star field for depth, inside the backdrop not the screen */}
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute -inset-10 -z-10 h-[130%] w-[130%]"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                {PHONE_STARS.map((star, i) => (
                  <motion.circle
                    key={i}
                    cx={star.cx}
                    cy={star.cy}
                    r={star.r * 0.28}
                    fill="#0f766e"
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: star.o }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.3 + i * 0.07, duration: 0.8 }}
                  >
                    <animate
                      attributeName="opacity"
                      values={`${star.o * 0.3};${star.o};${star.o * 0.3}`}
                      dur={`${star.d}s`}
                      begin={`${star.delay}s`}
                      repeatCount="indefinite"
                    />
                  </motion.circle>
                ))}
              </svg>

              <PhoneFrame className="w-[262px] sm:w-[286px]">
                <img
                  src={MOBILE_QA_DEMO}
                  alt="Interview Q and A on a phone: a Forward Deployed Engineer role with experience, degree and update badges above an indexed list of questions with expanded answers"
                  loading="lazy"
                  decoding="async"
                  className="block w-full"
                />
              </PhoneFrame>

              {/* floating stat — breaks the frame for depth */}
              <motion.div
                initial={{ opacity: 0, x: 16, scale: 0.9 }}
                whileInView={{ opacity: 1, x: 0, scale: 1 }}
                viewport={{ once: true }}
                transition={{ type: "spring", stiffness: 220, damping: 20, delay: 0.5 }}
                className="absolute -right-4 top-[16%] hidden items-center gap-2 rounded-xl border border-app-line bg-app-surface px-2.5 py-2 shadow-lg backdrop-blur sm:flex"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#08A48D]/10 text-app-accent ring-1 ring-app-accent/25">
                  <LuBookmark className="text-[11px]" />
                </span>
                <div className="leading-tight">
                  <div className="text-[11px] font-semibold text-app-heading">Pinned</div>
                  <div className="text-[9px] text-app-muted">syncs across devices</div>
                </div>
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

const HrRoundProof = ({ onStart }) => {
  const sectionRef = useRef(null);
  const [typed, setTyped] = useState(false);
  // Drives the looping "streaming" pulse: infinite opacity animations keep the
  // compositor busy forever, so the loop only runs while the band is visible.
  const [inView, setInView] = useState(false);

  // Scroll-linked parallax: the two halves drift in opposite directions.
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const drift = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });
  const visualY = useTransform(drift, [0, 1], [46, -30]);
  const copyY = useTransform(drift, [0, 1], [-24, 34]);
  const glowScale = useTransform(drift, [0, 0.5, 1], [0.85, 1.15, 0.85]);

  // Kick the typewriter once the demo frame is in view.
  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return undefined;
    if (typeof IntersectionObserver === "undefined") {
      setTyped(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) setTyped(true);
      },
      { threshold: 0.25 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="dark relative overflow-hidden bg-[#0b1016] py-14 ring-1 ring-inset ring-white/[0.06] sm:py-20"
    >
      {/* Decorative layers sit on the band itself so they span the viewport,
          not a floating rectangle inside the content container. */}
      <motion.div
        aria-hidden="true"
        style={{ scale: glowScale }}
        className="pointer-events-none absolute -left-40 top-0 h-[30rem] w-[30rem] rounded-full blur-[130px]"
      >
        <div className="h-full w-full rounded-full" style={{ backgroundColor: "rgba(8,164,141,0.26)" }} />
      </motion.div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-32 bottom-0 h-[24rem] w-[24rem] rounded-full blur-[120px]"
        style={{ backgroundColor: "rgba(244,63,94,0.16)" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.05] dark:opacity-[0.10]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(ellipse at 50% 0%, #000 45%, transparent 80%)",
          WebkitMaskImage: "radial-gradient(ellipse at 50% 0%, #000 45%, transparent 80%)",
        }}
      />

      <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Hard 50/50 from lg up; single column (visual first) below that. */}
        <div className="relative grid items-center gap-8 lg:grid-cols-2 lg:gap-10">
          {/* LEFT — the product, proving it */}
          <motion.div style={{ y: visualY }} className="relative order-1 will-change-transform">
            <motion.div
              initial={{ opacity: 0, y: 36, rotateX: 10, scale: 0.96 }}
              whileInView={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ type: "spring", stiffness: 150, damping: 22, mass: 0.9 }}
              className="relative"
              style={{ transformPerspective: 1100 }}
            >
              {/* Frame chrome, so it reads as a live window not a flat screenshot */}
              <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0b1016]/80 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)] ring-1 ring-white/5">
                <div className="flex items-center gap-2 border-b border-white/[0.07] bg-white/[0.03] px-2.5 py-2 sm:px-3.5 sm:py-2.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-400/80 sm:h-2 sm:w-2" />
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-300/80 sm:h-2 sm:w-2" />
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400/80 sm:h-2 sm:w-2" />
                  <div className="ml-1.5 flex items-center gap-1.5 rounded-md bg-white/[0.04] px-2 py-0.5 sm:ml-2">
                    <LuMic className="text-[10px] text-[#5eead4]" />
                    <span className="text-[9px] font-medium tracking-wide text-slate-400 sm:text-[10px]">
                      HR Round · live
                    </span>
                  </div>
                  <span className="ml-auto flex items-center gap-1 text-[9px] font-medium text-emerald-300/90 sm:text-[10px]">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    </span>
                    recording
                  </span>
                </div>

                <img
                  src={HR_ROUND_DEMO}
                  alt="HR Round in Career Assistant: question 1 on introduction and motivation, an answer box with a sample answer typed in, and the Submit Answer button"
                  loading="lazy"
                  decoding="async"
                  className="block h-auto w-full"
                />

                {/* Explanation layer over the answer box: the product shows its reasoning */}
                <div className="border-t border-white/[0.07] bg-[#0b1016]/95 px-2.5 py-3 sm:px-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                      <LuQuote className="text-[#5eead4]" />
                      Your answer
                    </span>
                    <motion.span
                      animate={inView ? { opacity: [0.55, 1, 0.55] } : { opacity: 0.8 }}
                      transition={
                        inView
                          ? { duration: 2.4, repeat: Infinity, ease: "easeInOut" }
                          : { duration: 0.2 }
                      }
                      className="inline-flex items-center gap-1 text-[10px] font-medium text-[#5eead4]"
                    >
                      <LuSparkles className="text-[11px]" />
                      AI feedback streaming
                    </motion.span>
                  </div>
                  <p className="mt-1.5 min-h-[4.5rem] text-[11px] leading-[1.6] text-slate-300 sm:min-h-[3.25rem] sm:text-xs">
                    <TypewriterAnswer text={PROOF_ANSWER} active={typed} />
                  </p>
                  <div className="mt-2.5 grid gap-1.5 sm:grid-cols-3">
                    {PROOF_POINTS.map((point, i) => (
                      <motion.div
                        key={point}
                        initial={{ opacity: 0, y: 8 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.15 + i * 0.12, duration: 0.4 }}
                        className="flex items-start gap-1.5 rounded-md border border-white/[0.06] bg-white/[0.03] px-2 py-1.5"
                      >
                        <LuCircleCheck className="mt-0.5 shrink-0 text-[11px] text-[#5eead4]" />
                        <span className="text-[10px] leading-[1.45] text-slate-400">{point}</span>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Floating score chip — breaks the frame for depth */}
              <motion.div
                initial={{ opacity: 0, x: -18, scale: 0.9 }}
                whileInView={{ opacity: 1, x: 0, scale: 1 }}
                viewport={{ once: true }}
                transition={{ type: "spring", stiffness: 220, damping: 20, delay: 0.45 }}
                className="absolute -left-2 top-[36%] hidden items-center gap-2 rounded-lg border border-white/10 bg-[#0f151d]/95 px-2.5 py-1.5 shadow-lg backdrop-blur sm:flex lg:-left-3"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#08A48D]/15 text-[#5eead4] ring-1 ring-[#08A48D]/30">
                  <LuTrendingUp className="text-xs" />
                </span>
                <div className="leading-tight">
                  <div className="text-[11px] font-semibold text-white">Structure improving</div>
                  <div className="text-[9px] text-slate-400">situation → action → result</div>
                </div>
              </motion.div>
            </motion.div>
          </motion.div>

          {/* RIGHT — the pitch (content is exactly half the row) */}
          <motion.div style={{ y: copyY }} className="order-2 will-change-transform">
            <motion.div
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.35 }}
              variants={{ hidden: {}, show: { transition: { staggerChildren: 0.09 } } }}
            >
              <motion.div
                variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#08A48D]/30 bg-[#08A48D]/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5eead4]"
              >
                <LuTarget className="text-xs" />
                Inside the product
              </motion.div>

              <motion.h2
                variants={{ hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0 } }}
                className="mt-4 text-2xl font-semibold leading-[1.15] tracking-tight text-white text-balance sm:text-[2.1rem]"
              >
                One question at a time. {""}
                <span className="bg-[linear-gradient(135deg,#5eead4_0%,#08A48D_55%,#0bc2a7_100%)] bg-clip-text text-transparent">
                  No canned answers.
                </span>
              </motion.h2>

              <motion.p
                variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }}
                className="mt-3 text-sm leading-6 text-slate-400 sm:text-[15px]"
              >
                The HR Round reads the answer you actually wrote, not the one it
                expected. It grades clarity, structure and evidence, then hands
                back the exact phrasing that would have landed harder — while the
                question is still in front of you.
              </motion.p>

              <motion.ul
                variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07 } } }}
                className="mt-5 space-y-2.5"
              >
                {[
                  "Grades what you wrote, line by line",
                  "Names the weak sentence instead of just scoring it",
                  "Turns every gap into the next practice question",
                ].map((item) => (
                  <motion.li
                    key={item}
                    variants={{ hidden: { opacity: 0, x: -12 }, show: { opacity: 1, x: 0 } }}
                    className="group flex items-start gap-2.5"
                  >
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#08A48D]/15 ring-1 ring-[#08A48D]/35 transition-transform duration-300 group-hover:scale-110">
                      <LuCircleCheck className="text-[10px] text-[#5eead4]" />
                    </span>
                    <span className="text-[13px] leading-5 text-slate-300">{item}</span>
                  </motion.li>
                ))}
              </motion.ul>

              <motion.div
                variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }}
                className="mt-6 grid grid-cols-3 divide-x divide-white/10 overflow-hidden rounded-lg border border-white/10 bg-white/[0.03]"
              >
                {PROOF_METRICS.map((metric) => (
                  <div key={metric.label} className="px-3 py-3 text-center">
                    <div className="text-lg font-semibold tracking-tight text-white tabular-nums sm:text-xl">
                      <CountUp
                        to={metric.value}
                        decimals={metric.decimals || 0}
                        suffix={metric.suffix}
                      />
                    </div>
                    <div className="mt-0.5 text-[10px] leading-tight text-slate-400">
                      {metric.label}
                    </div>
                  </div>
                ))}
              </motion.div>

              <motion.div
                variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }}
                className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:items-center"
              >
                <button
                  type="button"
                  onClick={onStart}
                  className="group inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#08A48D] px-5 text-sm font-semibold text-white shadow-[0_10px_30px_-12px_rgba(8,164,141,0.8)] transition-all hover:bg-[#0dc4a8] hover:shadow-[0_14px_36px_-12px_rgba(8,164,141,0.95)]"
                >
                  Try an HR round
                  <LuArrowRight className="transition-transform duration-300 group-hover:translate-x-1" />
                </button>
                <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                  <LuClock className="text-xs" />
                  First question takes 90 seconds
                </span>
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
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
      className="group relative overflow-hidden rounded-xl border border-app-line bg-app-surface p-4 shadow-xs transition-colors duration-300 hover:border-[#08A48D]/50 hover:shadow-[0_18px_40px_-14px_rgba(8,164,141,0.22)]"
    >
      {/* Dynamic cursor spotlight overlay */}
      <motion.div
        aria-hidden="true"
        style={{ background: spotlightBg }}
        className="pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
      />

      {/* Sweeping top laser accent bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px] overflow-hidden bg-app-surface-3">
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
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-app-surface opacity-80" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-app-surface" />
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
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#08A48D]/10 font-mono text-xs font-bold tabular-nums text-app-accent ring-1 ring-app-accent/25 transition-colors duration-300 group-hover:bg-[#08A48D] group-hover:text-white group-hover:ring-[#08A48D]"
          >
            <CountUp to={Number(badgeText) || 0} pad={2} duration={800} />
          </motion.div>

          {tag && (
            <span className="rounded-md border border-[#08A48D]/25 bg-[#08A48D]/10 px-2 py-0.5 text-[11px] font-semibold text-app-accent transition-colors duration-300 group-hover:border-[#08A48D]/40 group-hover:bg-[#08A48D]/15">
              {tag}
            </span>
          )}
        </div>

        <h3 className="text-base font-semibold text-app-heading-strong transition-colors duration-200 group-hover:text-app-accent">
          {title}
        </h3>

        <p className="mt-1.5 text-sm leading-5 text-app-muted-strong">
          {description}
        </p>

        {previewQ && (
          <div className="mt-3 rounded-lg border border-app-line bg-app-surface-2 px-3 py-2 text-xs transition-all duration-300 group-hover:border-[#08A48D]/30 group-hover:bg-[#08A48D]/[0.04]">
            <p className="font-medium text-app-body-strong">
              <span className="mr-1.5 inline-block rounded bg-[#08A48D]/15 px-1 py-0.5 font-mono text-[11px] font-bold text-app-accent">
                Q
              </span>
              {previewQ}
            </p>
            <p className="mt-1 text-app-muted">
              <span className="mr-1.5 inline-block rounded bg-app-fill px-1 py-0.5 font-mono text-[11px] font-bold text-app-body">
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

/* The marketing page follows the visitor's theme, just like the app: the grid,
   cards and bands all read from the semantic tokens, while the two full-bleed
   "device" bands stay intentionally dark in both themes. */
const LandingPage = () => {
  const { isDark, toggleTheme } = useTheme();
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

      <div className="relative min-h-screen overflow-x-hidden bg-app-surface">
        {/* Subtle grid + teal top wash */}
        <div
          className="blueprint-grid pointer-events-none absolute inset-x-0 top-0 h-[560px]"
          style={{
            maskImage:
              "radial-gradient(ellipse 70% 100% at 50% 0%, black 30%, transparent 75%)",
            WebkitMaskImage:
              "radial-gradient(ellipse 70% 100% at 50% 0%, black 30%, transparent 75%)",
          }}
        />
        <div
          className="pointer-events-none absolute left-1/2 top-0 h-56 w-[680px] -translate-x-1/2 rounded-full blur-[110px]"
          style={{ backgroundColor: isDark ? "rgba(13, 196, 168, 0.12)" : "rgba(8, 164, 141, 0.22)" }}
        />

        {/* Compact Unified Navbar */}
        <header className="sticky top-0 z-30 border-b border-app-line bg-app-surface/90 backdrop-blur-md">
          <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between px-4 sm:px-6">
            {/* Brand Logo */}
            <a
              href="#"
              className="flex items-center gap-2 focus:outline-none"
              aria-label="IntervyoPrep Home"
            >
              <BrandLogo className="h-6 w-auto sm:h-7" />
            </a>

            {/* Center Navigation Links with left-to-right underline */}
            <nav className="hidden items-center gap-6 md:flex">
              <a
                href="#features"
                className="group relative py-1 text-sm font-medium text-app-muted-strong transition-colors hover:text-app-heading-strong"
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
                className="group relative py-1 text-sm font-medium text-app-muted-strong transition-colors hover:text-app-heading-strong"
              >
                <span>Career Assistant</span>
                <span className="absolute bottom-0 left-0 h-0.5 w-full origin-left scale-x-0 bg-[#08A48D] transition-transform duration-300 ease-out group-hover:scale-x-100" />
              </button>
            </nav>

            {/* Right Actions: theme switch, then PFP + Logout when logged in */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={
                  isDark ? "Switch to light theme" : "Switch to dark theme"
                }
                title={isDark ? "Switch to light theme" : "Switch to dark theme"}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-app-line bg-app-surface text-app-body-strong transition-colors hover:bg-app-ghost hover:text-app-heading"
              >
                {isDark ? (
                  <LuSun className="text-base" />
                ) : (
                  <LuMoon className="text-base" />
                )}
              </button>

              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => navigate("/dashboard")}
                    title="Go to Dashboard"
                    className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-[#08A48D]/30 bg-[#08A48D]/10 text-xs font-semibold text-app-accent transition-transform hover:scale-105 focus:outline-none"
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
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-app-line bg-app-surface text-app-muted-strong transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-red-500/30 dark:hover:border-red-500/50 dark:hover:bg-red-500/10 dark:hover:text-red-400"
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
                    className="inline-flex h-8 items-center rounded-lg px-3 text-sm font-medium text-app-body transition-colors hover:bg-app-surface-3 hover:text-app-heading-strong"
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

        <main className="relative z-10 w-full">
          {/* Hero — stays inside the content container */}
          <section className="mx-auto grid w-full max-w-7xl items-center gap-8 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:py-12">
            <motion.div
              {...fadeUp}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="max-w-2xl"
            >
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-md border border-[#08A48D]/25 bg-[#08A48D]/10 px-2.5 py-0.5 text-xs font-semibold text-app-accent">
                <LuSparkles />
                <span>AI-powered interview prep</span>
              </div>

              <h1 className="text-3xl font-semibold leading-[1.1] tracking-tight text-app-heading-strong text-balance sm:text-5xl lg:text-[3.4rem]">
                A Smarter Way to Build Your{" "}
                <span className="bg-[linear-gradient(135deg,#08A48D_0%,#0bc2a7_50%,#057a69_100%)] bg-clip-text text-transparent animate-text-shine dark:bg-[linear-gradient(135deg,#5eead4_0%,#0dc4a8_50%,#2dd4bf_100%)]">
                  Career Advantage
                </span>
                .
              </h1>

              <p className="mt-3.5 max-w-xl text-sm leading-6 text-app-muted-strong sm:text-base">
                Discover your strengths, bridge your skill gaps, explore
                opportunities, and prepare for the future of work — all in one
                intelligent workspace.
              </p>

              <p className="mt-2.5 max-w-xl text-sm font-medium leading-6 text-app-body-strong sm:text-base">
                Your ambition deserves a strategy.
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
                  className="group inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-app-line-strong bg-app-surface px-4 text-sm font-medium text-app-body-strong transition-colors hover:border-[#08A48D] hover:text-app-accent"
                >
                  AI Career Assistant Hub
                  <LuArrowRight className="transition-transform group-hover:translate-x-0.5" />
                </button>

                <a
                  href="#features"
                  className="inline-flex h-10 items-center justify-center rounded-lg px-3 text-sm font-medium text-app-muted-strong transition-colors hover:text-app-accent"
                >
                  Explore features
                </a>
              </div>

              {/* Trust row */}
              <ul className="mt-6 grid gap-x-4 gap-y-2.5 border-t border-app-line pt-4 sm:grid-cols-3">
                {featuredStats.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#08A48D]/10 text-app-accent">
                      <Icon className="text-sm" />
                    </span>
                    <span className="text-xs font-medium leading-4 text-app-body">
                      {text}
                    </span>
                  </li>
                ))}
              </ul>
            </motion.div>

            {/* Free-floating hero illustration */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: "easeOut", delay: 0.08 }}
              className="relative"
            >
              <div
                className="absolute -inset-6 -z-10 rounded-full blur-3xl"
                style={{
                  background:
                    "linear-gradient(135deg, rgba(8, 164, 141, 0.24), transparent 55%, rgba(13, 196, 168, 0.18))",
                }}
              />

              {/* Free-floating hero illustration — no frame, soft edge fades */}
              <img
                src={HERO_IMG}
                alt="IntervyoPrep AI career platform illustration"
                width="1200"
                height="675"
                loading="eager"
                decoding="async"
                fetchPriority="high"
                className="w-full select-none"
                style={{
                  maskImage:
                    "linear-gradient(to right, transparent 0%, black 10%, black 90%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 12%, black 88%, transparent 100%)",
                  WebkitMaskImage:
                    "linear-gradient(to right, transparent 0%, black 10%, black 90%, transparent 100%), linear-gradient(to bottom, transparent 0%, black 12%, black 88%, transparent 100%)",
                  maskComposite: "intersect",
                  WebkitMaskComposite: "source-in",
                }}
              />
            </motion.div>
          </section>

          {/* Mobile showcase — full-bleed, sits before the feature grid */}
          <MobileShowcase
            onStart={() => {
              if (!user) {
                setCurrentPage("signup");
                setOpenAuthModal(true);
                return;
              }
              navigate("/career-assistant");
            }}
          />

          {/* Award-Level Scroll Choreography Features Section */}
          <section
            ref={featuresSectionRef}
            className="relative mx-auto w-full max-w-7xl scroll-mt-16 px-4 py-10 sm:px-6 sm:py-12"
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
              <div className="h-[2px] flex-1 overflow-hidden rounded-full bg-app-surface-3">
                <motion.div
                  style={{ scaleX: clampedScale, transformOrigin: "0% 50%" }}
                  className="h-full w-full bg-gradient-to-r from-[#08A48D] via-[#0dc4a8] to-teal-400"
                />
              </div>
              <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-app-subtle">
                <CountUp to={allFeatures.length} pad={2} duration={900} /> Modules
              </span>
            </div>

            {/* Section Header with multi-axis scroll parallax & reveal */}
            <motion.div
              style={{ y: headerParallaxY, opacity: headerOpacity }}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              className="mb-6 flex flex-col gap-3 border-b border-app-line pb-5 lg:flex-row lg:items-end lg:justify-between"
            >
              <div className="max-w-2xl">
                <motion.div
                  whileHover={{ scale: 1.03 }}
                  className="mb-2 inline-flex items-center gap-1.5 rounded-md border border-[#08A48D]/25 bg-[#08A48D]/10 px-2.5 py-0.5 text-xs font-semibold text-app-accent shadow-2xs"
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
                    <LuBadgeCheck className="text-app-accent" />
                  </motion.span>
                  <span>Core Platform Capabilities</span>
                </motion.div>

                <h2 className="text-2xl font-semibold tracking-tight text-app-heading-strong sm:text-3xl">
                  A polished prep system,{" "}
                  <span className="bg-gradient-to-r from-app-heading via-[#08A48D] to-[#067a68] bg-clip-text text-transparent dark:via-[#0dc4a8] dark:to-[#5eead4]">
                    not just a question generator
                  </span>
                </h2>
              </div>

              <p className="max-w-md text-sm leading-5 text-app-muted-strong">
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

          {/* Proof — live HR round demo, 50 / 50 split */}
          <HrRoundProof
            onStart={() => {
              if (!user) {
                setCurrentPage("signup");
                setOpenAuthModal(true);
                return;
              }
              navigate("/career-assistant/hr");
            }}
          />

          {/* Closing band — full-bleed, mirrors the band above so the page
              closes on the same edge-to-edge rhythm it built up. */}
          <section className="dark relative overflow-hidden bg-[#0f151d] py-14 ring-1 ring-inset ring-white/5 sm:py-20">
            <div
              className="pointer-events-none absolute -right-32 -top-32 h-[26rem] w-[26rem] rounded-full blur-[120px]"
              style={{ backgroundColor: "rgba(8, 164, 141, 0.34)" }}
            />
            <div
              className="pointer-events-none absolute -left-32 bottom-[-6rem] h-[22rem] w-[22rem] rounded-full blur-[120px]"
              style={{ backgroundColor: "rgba(8, 164, 141, 0.14)" }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.05] dark:opacity-[0.10]"
              style={{
                backgroundImage:
                  "linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)",
                backgroundSize: "56px 56px",
                maskImage: "radial-gradient(ellipse at 70% 0%, #000 40%, transparent 75%)",
                WebkitMaskImage: "radial-gradient(ellipse at 70% 0%, #000 40%, transparent 75%)",
              }}
            />

            <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="relative grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
                <div>
                  <div className="mb-3 inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 px-2.5 py-0.5 text-xs font-semibold text-slate-200">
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
                        <div className="text-lg font-semibold tabular-nums text-white">
                          <CountUp to={stat.value} suffix={stat.suffix} duration={1100} />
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