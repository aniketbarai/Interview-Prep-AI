import React from "react";
import { motion } from "framer-motion";
import { LuTriangleAlert, LuCheck, LuInfo, LuSearch } from "react-icons/lu";

// Shared flat design-system primitives (slate cards, teal brand accents —
// matches the #08A48D / #068270 / #0dc4a8 theme from UI-UPDATE#2).

export const Label = ({ children, className = "" }) => (
  <div className={`text-[11px] font-medium uppercase tracking-wider text-app-muted ${className}`}>
    {children}
  </div>
);

export const Badge = ({ children, tone = "slate" }) => {
  const tones = {
    slate: "border-app-line bg-app-surface-2 text-app-muted-strong",
    teal: "border-[#08A48D]/25 bg-[#08A48D]/10 text-app-accent",
    green: "border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    violet: "border-violet-200 dark:border-violet-500/30 bg-violet-50 dark:bg-violet-500/10 text-violet-700 dark:text-violet-300",
    red: "border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${tones[tone] || tones.slate}`}>
      {children}
    </span>
  );
};

export const Card = ({ children, className = "", accent = false }) => (
  <div className={`rounded-lg border border-app-line bg-app-surface shadow-sm ${className}`}>
    {accent && <div className="h-1 w-full rounded-t-lg bg-gradient-to-r from-[#08A48D] via-[#0dc4a8] to-teal-300" />}
    {children}
  </div>
);

export const Section = ({ title, children, defaultOpen = true, right = null }) => {
  const [open, setOpen] = React.useState(defaultOpen);
  return (
    <Card className="overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-app-surface-2"
      >
        <div className="flex items-center gap-2.5">
          <span className={`text-app-accent transition-transform duration-200 ${open ? "rotate-90" : ""}`}>▶</span>
          <h3 className="text-sm font-semibold text-app-heading">{title}</h3>
        </div>
        {right}
      </button>
      {open && <div className="border-t border-app-line-soft px-5 py-4">{children}</div>}
    </Card>
  );
};

export const StatCard = ({ label, value, sub, icon: Icon }) => (
  <Card className="p-5">
    <div className="flex items-start justify-between gap-3">
      <div>
        <Label>{label}</Label>
        <div className="mt-2 text-2xl font-semibold tracking-tight text-app-heading">{value}</div>
        {sub && <div className="mt-1 text-xs text-app-muted">{sub}</div>}
      </div>
      {Icon && (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#08A48D]/10 text-app-accent ring-1 ring-app-accent/25">
          <Icon className="text-base" />
        </div>
      )}
    </div>
  </Card>
);

export const ProgressRing = ({ value = 0, size = 96, stroke = 9, label }) => {
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-app-line-strong" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          className="text-app-accent"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - (clamped / 100) * circumference}
          style={{ transition: "stroke-dashoffset 0.6s ease" }}
        />
      </svg>
      <div className="absolute text-center">
        <div className="text-xl font-semibold text-app-heading">{clamped}%</div>
        {label && <div className="text-[10px] uppercase tracking-wider text-app-muted">{label}</div>}
      </div>
    </div>
  );
};

export const SkillMeter = ({ current = 0, required = 0 }) => (
  <div className="flex items-center gap-2">
    <div className="relative h-2 w-28 overflow-hidden rounded-full bg-app-surface-3">
      <div className="absolute inset-y-0 left-0 rounded-full bg-[#08A48D]" style={{ width: `${(current / 5) * 100}%` }} />
      <div className="absolute inset-y-0 border-r-2 border-dashed border-app-line-strong" style={{ left: `${(required / 5) * 100}%` }} />
    </div>
    <span className="text-[11px] tabular-nums text-app-muted">{current}/5 → {required}/5</span>
  </div>
);

export const Disclaimer = ({ children }) => (
  <div className="flex items-start gap-2.5 rounded-lg border border-violet-200/70 dark:border-violet-500/30 bg-violet-50/60 dark:bg-violet-500/10 px-4 py-3 text-xs leading-5 text-violet-800 dark:text-violet-300">
    <LuTriangleAlert className="mt-0.5 shrink-0 text-violet-600 dark:text-violet-400" />
    <div>{children}</div>
  </div>
);

export const VerifiedTag = ({ verified }) =>
  verified ? (
    <Badge tone="green"><LuCheck className="text-[11px]" /> Verified</Badge>
  ) : (
    <Badge tone="violet"><LuInfo className="text-[11px]" /> AI estimate</Badge>
  );

export const EmptyState = ({ title, detail, action }) => (
  <Card className="p-10 text-center">
    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-[#08A48D]/10 text-app-accent ring-1 ring-app-accent/25">
      <LuSearch className="text-xl" />
    </div>
    <h3 className="mt-4 text-sm font-semibold text-app-heading">{title}</h3>
    {detail && <p className="mx-auto mt-1.5 max-w-md text-xs leading-5 text-app-muted">{detail}</p>}
    {action && <div className="mt-5">{action}</div>}
  </Card>
);

export const Skeleton = ({ rows = 3 }) => (
  <div className="animate-pulse space-y-3">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="h-4 rounded bg-app-surface-3" style={{ width: `${100 - i * 12}%` }} />
    ))}
  </div>
);

export const PrimaryButton = ({ children, className = "", ...props }) => (
  <button
    type="button"
    className={`inline-flex h-10 items-center gap-2 rounded-md bg-[#08A48D] px-5 text-sm font-medium text-white transition-colors hover:bg-[#068270] disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    {...props}
  >
    {children}
  </button>
);

export const SecondaryButton = ({ children, className = "", ...props }) => (
  <button
    type="button"
    className={`inline-flex h-10 items-center gap-2 rounded-md border border-app-line bg-app-surface px-5 text-sm font-medium text-app-body transition-colors hover:border-[#08A48D]/40 hover:text-app-accent disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    {...props}
  >
    {children}
  </button>
);

export const Chip = ({ children, active = false, ...props }) => (
  <button
    type="button"
    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
 active
 ? "border-[#08A48D]/40 bg-[#08A48D]/10 text-app-accent"
        : "border-app-line bg-app-surface text-app-muted-strong hover:border-app-line-strong"
    }`}
    {...props}
  >
    {children}
  </button>
);

export const FadeIn = ({ children, className = "" }) => {
  const variants = {
    initial: { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0, transition: { duration: 0.3 } },
  };
  return (
    <motion.div variants={variants} initial="initial" animate="animate" className={className}>
      {children}
    </motion.div>
  );
};
