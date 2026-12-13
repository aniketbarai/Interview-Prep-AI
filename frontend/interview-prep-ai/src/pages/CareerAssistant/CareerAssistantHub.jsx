import React from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import {
  LuArrowRight,
  LuBriefcase,
  LuCode,
  LuFileText,
  LuGraduationCap,
  LuSparkles,
  LuUsers,
} from "react-icons/lu";

import DashboardLayout from "../../components/layouts/DashboardLayout";

const modeCards = [
  {
    key: "interview",
    title: "Mock Interview",
    icon: LuCode,
    description:
      "Get any question explained, see a model answer, and learn how to make yours better.",
    badge: "Practice",
    accent: "#7c3aed",
    glow: "rgba(124,58,237,0.10)",
    accentDark: "#a78bfa",
    glowDark: "rgba(124,58,237,0.18)",
    route: "/career-assistant/interview",
    layout: "lg:col-span-3 lg:row-span-2",
    featured: true,
  },
  {
    key: "resume",
    title: "Resume Check",
    icon: LuFileText,
    description:
      "Upload your resume and get an ATS score plus clear fixes to improve it.",
    badge: "ATS Score",
    accent: "#0284c7",
    glow: "rgba(2,132,199,0.10)",
    accentDark: "#38bdf8",
    glowDark: "rgba(2,132,199,0.18)",
    route: "/career-assistant/resume",
    layout: "lg:col-span-3",
  },
  {
    key: "project",
    title: "Project Viva",
    icon: LuUsers,
    description:
      "Describe your project and get tough viva-style questions on its design and scale.",
    badge: "Viva Prep",
    accent: "#059669",
    glow: "rgba(5,150,105,0.10)",
    accentDark: "#34d399",
    glowDark: "rgba(5,150,105,0.18)",
    route: "/career-assistant/project",
    layout: "lg:col-span-3",
  },
  {
    key: "roadmap",
    title: "Career Roadmap",
    icon: LuGraduationCap,
    description:
      "Tell us your skills and get a step-by-step plan to reach your dream role.",
    badge: "Plan",
    accent: "#08A48D",
    glow: "rgba(217,119,6,0.10)",
    accentDark: "#0dc4a8",
    glowDark: "rgba(8,164,141,0.18)",
    route: "/career-assistant/roadmap",
    layout: "lg:col-span-3",
  },
  {
    key: "hr",
    title: "HR Round",
    icon: LuBriefcase,
    description:
      "Answer real HR questions one by one and get instant, honest feedback.",
    badge: "Mock HR",
    accent: "#e11d48",
    glow: "rgba(225,29,72,0.10)",
    accentDark: "#fb7185",
    glowDark: "rgba(225,29,72,0.20)",
    route: "/career-assistant/hr",
    layout: "lg:col-span-3",
  },
];

// Decorative sample shown only on the featured card
const SamplePreview = ({ accent }) => (
  <div className="mt-6 hidden flex-1 flex-col justify-end gap-2 lg:flex">
    <div className="max-w-[80%] rounded-md border border-app-line bg-app-surface-2 px-3 py-2 text-xs text-app-muted-strong">
      <span className="mr-1.5 font-semibold" style={{ color: accent }}>
        Q
      </span>
      Explain how the event loop works in Node.js.
    </div>
    <div className="ml-auto max-w-[80%] rounded-md border border-app-line bg-app-surface px-3 py-2 text-xs text-app-body shadow-sm">
      <span className="mr-1.5 font-semibold text-emerald-600 dark:text-emerald-400">A</span>
      Model answer, key points and how to improve yours…
    </div>
    <div className="flex items-center gap-1.5 pl-1 pt-1">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          animate={{ opacity: [0.25, 1, 0.25] }}
          transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
          className="h-1.5 w-1.5 rounded-full"
          style={{ background: accent }}
        />
      ))}
    </div>
  </div>
);

const ToolCard = ({ index, card, onClick }) => {
  const Icon = card.icon;

  // cursor-following spotlight via CSS variables (no re-renders)
  const handleMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--x", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--y", `${e.clientY - r.top}px`);
  };

  // The accent + wash pass through CSS custom properties on a scoped wrapper
  // so the same markup can be re-tinted by a `.dark` rule (see `.accent-scope`
  // in index.css) instead of duplicating every inline style.
  const accentVars = {
    "--card-accent": card.accent,
    "--card-accent-dark": card.accentDark || card.accent,
    "--card-glow": card.glow,
    "--card-glow-dark": card.glowDark || card.glow,
    "--card-border": `${card.accent}40`,
    "--card-border-dark": `${card.accentDark || card.accent}59`,
  };

  return (
    <motion.button
      type="button"
      onClick={onClick}
      onMouseMove={handleMove}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.05 + index * 0.06, ease: "easeOut" }}
      whileTap={{ scale: 0.99 }}
      className={`accent-scope group relative flex min-h-[170px] flex-col overflow-hidden rounded-lg border border-app-line bg-app-surface p-5 text-left shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-app-line-strong hover:shadow-lg hover:shadow-black/5 dark:hover:shadow-black/40 ${card.layout}`}
      style={{ "--x": "50%", "--y": "50%", ...accentVars }}
    >
      {/* spotlight */}
      <div
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(380px circle at var(--x) var(--y), var(--card-glow), transparent 65%)",
        }}
      />
      {/* accent line */}
      <div
        className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 transition-transform duration-500 group-hover:scale-x-100"
        style={{ background: "var(--card-accent)" }}
      />

      <div className="relative flex items-start justify-between">
        <div
          className="flex h-10 w-10 items-center justify-center rounded-md dark:brightness-125"
          style={{ color: "var(--card-accent)", background: "var(--card-glow)" }}
        >
          <Icon className="text-lg" />
        </div>
        <span className="font-mono text-xs text-app-subtle">0{index + 1}</span>
      </div>

      <div className="relative mt-5">
        <div className="flex flex-wrap items-center gap-2">
          <h3
            className={`font-semibold tracking-tight text-app-heading ${
 card.featured ? "text-2xl" : "text-lg"
            }`}
          >
            {card.title}
          </h3>
          <span
            className="rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider dark:brightness-125"
            style={{ color: "var(--card-accent)", borderColor: "var(--card-border, currentColor)" }}
          >
            {card.badge}
          </span>
        </div>
        <p
          className={`mt-2 leading-6 text-app-muted ${
 card.featured ? "max-w-md text-sm" : "text-[13px]"
          }`}
        >
          {card.description}
        </p>
      </div>

      {card.featured && <SamplePreview accent={card.accent} />}

      <div className="relative mt-auto flex items-center gap-1.5 pt-5 text-xs font-semibold text-app-subtle transition-colors group-hover:text-app-heading">
        <span>Open</span>
        <LuArrowRight className="transition-transform duration-300 group-hover:translate-x-1" />
      </div>
    </motion.button>
  );
};

const CareerAssistantHub = () => {
  const navigate = useNavigate();

  return (
    <DashboardLayout>
      <div className="w-full pb-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="mb-5 flex flex-col gap-3 border-b border-app-line pb-5 sm:flex-row sm:items-end sm:justify-between"
        >
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-md border border-violet-200 bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700 dark:border-violet-500/30 dark:bg-violet-500/10 dark:text-violet-300">
              <LuSparkles />
              <span>AI Career Assistant</span>
            </div>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight text-app-heading sm:text-3xl">
              What do you want to work on today?
            </h1>
            <p className="mt-1.5 text-sm leading-6 text-app-muted">
              Pick a tool below — it opens in its own page so you can focus.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start rounded-md border border-app-line bg-app-surface px-3 py-1.5 text-xs font-medium text-app-muted-strong sm:self-auto">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            {modeCards.length} tools ready
          </div>
        </motion.div>

        {/* Career Intelligence Suite entry */}
        <motion.button
          type="button"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.05 }}
          onClick={() => navigate("/career-intelligence")}
          className="group mb-5 w-full overflow-hidden rounded-lg border border-app-line bg-app-surface text-left shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[#08A48D]/40 hover:shadow-lg hover:shadow-black/5 dark:hover:shadow-black/40"
        >
          <div className="h-1 w-full bg-gradient-to-r from-[#08A48D] via-[#0dc4a8] to-teal-300" />
          <div className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[#08A48D]/10 text-app-accent ring-1 ring-app-accent/25">
                <LuSparkles className="text-lg" />
              </div>
              <div>
                <div className="text-[11px] font-medium uppercase tracking-wider text-app-accent">
                  New · Connected workflow
                </div>
                <h2 className="mt-1 text-base font-semibold tracking-tight text-app-heading">
                  Career Intelligence Suite
                </h2>
                <p className="mt-1 max-w-xl text-xs leading-5 text-app-muted">
                  JD Decoder → Skill Gap Radar → Company Interview Intelligence — plus a personalised
                  preparation roadmap and a unified report that ties it all together.
                </p>
              </div>
            </div>
            <div className="inline-flex items-center gap-2 rounded-md bg-[#08A48D] px-4 py-2 text-xs font-medium text-white transition-colors group-hover:bg-[#068270]">
              Open suite
              <LuArrowRight className="transition-transform duration-300 group-hover:translate-x-1" />
            </div>
          </div>
        </motion.button>

        {/* Full-width bento grid */}
        <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {modeCards.map((m, i) => (
            <ToolCard
              key={m.key}
              index={i}
              card={m}
              onClick={() => navigate(m.route)}
            />
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default CareerAssistantHub;