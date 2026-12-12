import React from "react";
import { motion } from "framer-motion";
import { LuCircleCheck, LuInfo, LuLoaderCircle, LuTriangleAlert } from "react-icons/lu";

// Shared primitives for the guided Career Intelligence flow. Reuses the
// existing slate + teal (#08A48D / #068270) design language so the flow feels
// native to the rest of the suite.

export const FLOW_STEPS = [
  {
    id: 1,
    key: "resume",
    label: "Current Skill Analyzer",
    short: "Skills",
    path: "/career-intelligence/skills",
    description:
      "Upload your resume once. We parse it deterministically — skills, evidence, tenure, ATS hygiene — then explain where you stand.",
  },
  {
    id: 2,
    key: "jd",
    label: "JD Decoder",
    short: "JD",
    path: "/career-intelligence/jd",
    description:
      "Paste, upload or import the job description. Requirements are separated into explicit, preferred and hidden expectations.",
  },
  {
    id: 3,
    key: "gap",
    label: "Skill Gap Radar",
    short: "Gap",
    path: "/career-intelligence/gap",
    description:
      "Your resume is matched against the JD skill by skill. Every number is computed, explained and open to your own correction.",
  },
  {
    id: 4,
    key: "company",
    label: "Company Details",
    short: "Company",
    path: "/career-intelligence/company-intel",
    description:
      "We check the JD, your resume's online presence hints and the company's public pages — and label every claim by how it was sourced.",
  },
  {
    id: 5,
    key: "prep",
    label: "Preparation Details",
    short: "Prep",
    path: "/career-intelligence/preparation",
    description:
      "A day-by-day plan built from your real gaps, plus a tailored question bank and an interview checklist.",
  },
];

// ---------------------------------------------------------------------------
// Layout helpers
// ---------------------------------------------------------------------------

export const PageHeader = ({ step, title, subtitle, right = null }) => (
  <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
    <div>
      <div className="flex items-center gap-2">
        <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-[#08A48D]/10 px-2 text-[11px] font-bold text-[#068270] ring-1 ring-[#08A48D]/25">
          STEP {step} / 5
        </span>
        <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
          Career Intelligence
        </span>
      </div>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
      {subtitle && <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-600">{subtitle}</p>}
    </div>
    {right}
  </div>
);

export const Stepper = ({ currentStep = 1, completedSteps = [], onNavigate, flowId }) => (
  <ol className="mb-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
    {FLOW_STEPS.map((step) => {
      const done = completedSteps.includes(step.id);
      const active = currentStep === step.id;
      const reachable = flowId && (done || active || step.id <= currentStep);
      return (
        <li key={step.id}>
          <button
            type="button"
            disabled={!reachable}
            onClick={() => reachable && onNavigate?.(step)}
            className={`flex w-full items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-colors ${
              active
                ? "border-[#08A48D]/40 bg-[#08A48D]/[0.06]"
                : done
                  ? "border-slate-200 bg-white hover:border-[#08A48D]/40"
                  : "border-slate-200 bg-slate-50/60"
            } ${reachable ? "cursor-pointer" : "cursor-default opacity-70"}`}
          >
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                done
                  ? "bg-[#08A48D] text-white"
                  : active
                    ? "bg-[#08A48D]/15 text-[#068270] ring-1 ring-[#08A48D]/40"
                    : "bg-slate-200 text-slate-500"
              }`}
            >
              {done ? <LuCircleCheck className="text-sm" /> : step.id}
            </span>
            <span className="min-w-0">
              <span
                className={`block truncate text-xs font-semibold ${
                  active ? "text-[#068270]" : done ? "text-slate-800" : "text-slate-500"
                }`}
              >
                {step.short}
              </span>
              <span className="block truncate text-[10px] uppercase tracking-wide text-slate-400">
                {step.label.replace("Current Skill Analyzer", "Skill Analyzer")}
              </span>
            </span>
          </button>
        </li>
      );
    })}
  </ol>
);

// ---------------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------------

export const Panel = ({ children, className = "", accent = false }) => (
  <div className={`rounded-lg border border-slate-200 bg-white shadow-sm ${className}`}>
    {accent && (
      <div className="h-1 w-full rounded-t-lg bg-gradient-to-r from-[#08A48D] via-[#0dc4a8] to-teal-300" />
    )}
    {children}
  </div>
);

export const SectionTitle = ({ children, hint = null, right = null }) => (
  <div className="flex flex-wrap items-center justify-between gap-2">
    <div>
      <h2 className="text-sm font-semibold text-slate-900">{children}</h2>
      {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
    </div>
    {right}
  </div>
);

export const Stat = ({ label, value, sub, tone = "slate" }) => {
  const tones = {
    slate: "text-slate-900",
    teal: "text-[#068270]",
    green: "text-emerald-600",
    red: "text-rose-600",
    amber: "text-amber-600",
  };
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500">{label}</div>
      <div className={`mt-1.5 text-2xl font-semibold tracking-tight ${tones[tone]}`}>{value}</div>
      {sub && <div className="mt-1 text-[11px] leading-4 text-slate-500">{sub}</div>}
    </div>
  );
};

export const Pill = ({ children, tone = "slate", className = "" }) => {
  const tones = {
    slate: "border-slate-200 bg-slate-50 text-slate-600",
    teal: "border-[#08A48D]/25 bg-[#08A48D]/10 text-[#068270]",
    green: "border-emerald-200 bg-emerald-50 text-emerald-700",
    red: "border-rose-200 bg-rose-50 text-rose-700",
    amber: "border-amber-200 bg-amber-50 text-amber-700",
    violet: "border-violet-200 bg-violet-50 text-violet-700",
    blue: "border-sky-200 bg-sky-50 text-sky-700",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium ${tones[tone] || tones.slate} ${className}`}
    >
      {children}
    </span>
  );
};

export const Button = ({ children, variant = "primary", className = "", loading = false, ...props }) => {
  const styles = {
    primary:
      "bg-[#08A48D] text-white hover:bg-[#068270] disabled:bg-[#08A48D]/50",
    secondary:
      "border border-slate-200 bg-white text-slate-700 hover:border-[#08A48D]/40 hover:text-[#068270]",
    ghost: "text-slate-600 hover:bg-slate-100",
    danger: "border border-rose-200 bg-white text-rose-600 hover:bg-rose-50",
  };
  return (
    <button
      type="button"
      disabled={props.disabled || loading}
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${styles[variant]} ${className}`}
      {...props}
    >
      {loading && <LuLoaderCircle className="animate-spin" />}
      {children}
    </button>
  );
};

export const Field = ({ label, hint, children, className = "" }) => (
  <label className={`block ${className}`}>
    <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-500">{label}</span>
    {children}
    {hint && <span className="mt-1 block text-[11px] text-slate-400">{hint}</span>}
  </label>
);

export const inputClass =
  "mt-1.5 h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#08A48D] focus:ring-2 focus:ring-[#08A48D]/15";

export const textareaClass =
  "mt-1.5 w-full resize-y rounded-md border border-slate-200 bg-white px-3.5 py-3 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#08A48D] focus:ring-2 focus:ring-[#08A48D]/15";

// ---------------------------------------------------------------------------
// Feedback
// ---------------------------------------------------------------------------

export const Notice = ({ tone = "info", children, title = null }) => {
  const tones = {
    info: { wrap: "border-sky-200/70 bg-sky-50/70 text-sky-900", icon: LuInfo, iconColor: "text-sky-600" },
    warn: { wrap: "border-amber-200/70 bg-amber-50/70 text-amber-900", icon: LuTriangleAlert, iconColor: "text-amber-600" },
    error: { wrap: "border-rose-200/70 bg-rose-50/70 text-rose-900", icon: LuTriangleAlert, iconColor: "text-rose-600" },
    success: { wrap: "border-emerald-200/70 bg-emerald-50/70 text-emerald-900", icon: LuCircleCheck, iconColor: "text-emerald-600" },
    neutral: { wrap: "border-violet-200/70 bg-violet-50/60 text-violet-900", icon: LuInfo, iconColor: "text-violet-600" },
  };
  const t = tones[tone] || tones.info;
  const Icon = t.icon;
  return (
    <div className={`flex items-start gap-2.5 rounded-lg border px-4 py-3 text-xs leading-5 ${t.wrap}`}>
      <Icon className={`mt-0.5 shrink-0 text-sm ${t.iconColor}`} />
      <div>
        {title && <div className="font-semibold">{title}</div>}
        {children}
      </div>
    </div>
  );
};

export const LoadingBlock = ({ label = "Working…", hint = null, rows = 4 }) => (
  <div className="rounded-lg border border-slate-200 bg-white p-6">
    <div className="flex items-center gap-2.5 text-sm font-medium text-slate-800">
      <LuLoaderCircle className="animate-spin text-[#08A48D]" />
      {label}
    </div>
    {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    <div className="mt-4 animate-pulse space-y-2.5">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-3.5 rounded bg-slate-100" style={{ width: `${100 - i * 11}%` }} />
      ))}
    </div>
  </div>
);

export const EmptyPanel = ({ title, detail, action = null }) => (
  <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/60 px-6 py-10 text-center">
    <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
    {detail && <p className="mx-auto mt-1.5 max-w-lg text-xs leading-5 text-slate-500">{detail}</p>}
    {action && <div className="mt-4 flex justify-center">{action}</div>}
  </div>
);

export const FadeIn = ({ children, className = "", delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.3, delay }}
    className={className}
  >
    {children}
  </motion.div>
);

// ---------------------------------------------------------------------------
// Data displays
// ---------------------------------------------------------------------------

export const ReadinessRing = ({ value = 0, size = 116, label = "Readiness", caption = null }) => {
  const stroke = 10;
  const pct = Math.min(100, Math.max(0, Math.round(value)));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const color = pct >= 75 ? "#08A48D" : pct >= 50 ? "#d97706" : "#e11d48";
  return (
    <div className="flex items-center gap-4">
      <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e2e8f0" strokeWidth={stroke} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c - (pct / 100) * c}
            style={{ transition: "stroke-dashoffset 0.7s ease" }}
          />
        </svg>
        <div className="absolute text-center">
          <div className="text-xl font-semibold text-slate-900">{pct}%</div>
          <div className="text-[9px] font-medium uppercase tracking-wider text-slate-500">{label}</div>
        </div>
      </div>
      {caption && <p className="max-w-xs text-xs leading-5 text-slate-600">{caption}</p>}
    </div>
  );
};

export const LevelBar = ({ current = 0, required = 0, compact = false }) => {
  const cur = Math.min(5, Math.max(0, Number(current) || 0));
  const req = Math.min(5, Math.max(0, Number(required) || 0));
  return (
    <div className="flex items-center gap-2">
      <div className={`relative overflow-hidden rounded-full bg-slate-100 ${compact ? "h-1.5 w-20" : "h-2 w-28"}`}>
        <div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{
            width: `${(cur / 5) * 100}%`,
            background: cur >= req ? "#08A48D" : cur >= req - 1 ? "#d97706" : "#e11d48",
          }}
        />
        <div className="absolute inset-y-0 border-r-2 border-dashed border-slate-500" style={{ left: `${(req / 5) * 100}%` }} />
      </div>
      <span className="whitespace-nowrap text-[11px] tabular-nums text-slate-500">
        {cur}/5 <span className="text-slate-400">→</span> {req}/5
      </span>
    </div>
  );
};

export const StatusDot = ({ status }) => {
  const colors = { pass: "bg-emerald-500", warn: "bg-amber-500", fail: "bg-rose-500" };
  return <span className={`inline-block h-2 w-2 shrink-0 rounded-full ${colors[status] || "bg-slate-300"}`} />;
};

export const ProgressBar = ({ value = 0, className = "" }) => (
  <div className={`h-2 overflow-hidden rounded-full bg-slate-100 ${className}`}>
    <div
      className="h-full rounded-full bg-gradient-to-r from-[#08A48D] via-[#0dc4a8] to-teal-300 transition-all"
      style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
    />
  </div>
);

export const Chips = ({ items = [], tone = "slate", max = null }) => {
  const list = max ? items.slice(0, max) : items;
  if (!list?.length) return <span className="text-xs text-slate-400">None recorded.</span>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {list.map((item) => (
        <Pill key={typeof item === "string" ? item : item.name} tone={tone}>
          {typeof item === "string" ? item : item.name}
        </Pill>
      ))}
      {max && items.length > max && <Pill>+{items.length - max} more</Pill>}
    </div>
  );
};
