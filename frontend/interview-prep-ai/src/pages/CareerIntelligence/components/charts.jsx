import React from "react";

import { useTheme } from "../../../context/themeContext";

// Hand-rolled SVG charts — no chart dependency, styled to the brand theme.
//
// SVG presentation attributes cannot use Tailwind's `dark:` variant, so the
// grid / axis colours come from this small palette that flips with the theme:
// strokes and fills are picked once here instead of being hard-coded per chart.
const useChartColors = () => {
  const { isDark } = useTheme();
  return isDark
    ? {
        grid: "#26303c",
        axis: "#334155",
        axisDash: "#3b4a5c",
        plot: "#131b25",
        requiredFill: "rgba(148,163,184,0.07)",
        requiredStroke: "#94a3b8",
        currentFill: "rgba(13,196,168,0.16)",
        currentStroke: "#0dc4a8",
        mutedDot: "#7d90a6",
      }
    : {
        grid: "#e2e8f0",
        axis: "#cbd5e1",
        axisDash: "#cbd5e1",
        plot: "#f8fafc",
        requiredFill: "rgba(100,116,139,0.07)",
        requiredStroke: "#64748b",
        currentFill: "rgba(8,164,141,0.18)",
        currentStroke: "#08A48D",
        mutedDot: "#94a3b8",
      };
};

/**
 * Radar chart: current vs required proficiency across skill categories.
 * @param {Array<{name:string,currentAvg:number,requiredAvg:number}>} data
 */
export const RadarChart = ({ data = [], size = 320 }) => {
  const c = useChartColors();
  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2 - 56;
  const n = data.length;

  if (n < 3) {
    return (
      <div className="flex h-64 items-center justify-center text-xs text-app-muted">
        Not enough categories for a radar view (need 3+).
      </div>
    );
  }

  const angleFor = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const pointFor = (i, value) => {
    const angle = angleFor(i);
    const r = (Math.min(5, Math.max(0, value)) / 5) * radius;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
  };

  const polygon = (key) =>
    data
      .map((d, i) => pointFor(i, d[key]).map((v) => v.toFixed(1)).join(","))
      .join(" ");

  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size} role="img" aria-label="Skill radar chart">
        {/* grid rings */}
        {[1, 2, 3, 4, 5].map((ring) => (
          <polygon
            key={ring}
            points={Array.from({ length: n }, (_, i) => pointFor(i, ring).map((v) => v.toFixed(1)).join(",")).join(" ")}
            fill="none"
            stroke={c.grid}
            strokeWidth={ring === 5 ? 1.2 : 0.7}
          />
        ))}
        {/* spokes + labels */}
        {data.map((d, i) => {
          const [x, y] = pointFor(i, 5);
          const [lx, ly] = pointFor(i, 5.9);
          return (
            <g key={d.name}>
              <line x1={cx} y1={cy} x2={x} y2={y} stroke={c.grid} strokeWidth="0.7" />
              <text
                x={lx}
                y={ly}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-app-muted"
                style={{ fontSize: 10.5 }}
              >
                {d.name.length > 16 ? `${d.name.slice(0, 15)}…` : d.name}
              </text>
            </g>
          );
        })}
        {/* required (dashed slate) */}
        <polygon points={polygon("requiredAvg")} fill={c.requiredFill} stroke={c.requiredStroke} strokeWidth="1.4" strokeDasharray="5 4" />
        {/* current (brand teal) */}
        <polygon points={polygon("currentAvg")} fill={c.currentFill} stroke={c.currentStroke} strokeWidth="2" />
      </svg>
      <div className="mt-1 flex items-center gap-5 text-xs text-app-muted-strong">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-[#08A48D]" /> Current (evidence-based)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border border-app-line-strong" /> Required by JD
        </span>
      </div>
    </div>
  );
};

/**
 * Horizontal gap bars per skill.
 * @param {Array<{name:string,gap:number,importance:number}>} data
 */
export const GapBarChart = ({ data = [] }) => {
  const rows = [...data].sort((a, b) => b.gap - a.gap).slice(0, 12);
  if (!rows.length) {
    return <div className="py-8 text-center text-xs text-app-muted">No gaps — you meet every requirement. 🎉</div>;
  }
  return (
    <div className="space-y-2.5">
      {rows.map((s) => (
        <div key={s.name} className="flex items-center gap-3">
          <div className="w-36 truncate text-xs font-medium text-app-body" title={s.name}>{s.name}</div>
          <div className="relative h-5 flex-1 overflow-hidden rounded-md bg-app-surface-3">
            <div
              className="absolute inset-y-0 left-0 rounded-md"
              style={{
                width: `${(Math.min(5, s.gap) / 5) * 100}%`,
                background: s.importance >= 4 ? "#08A48D" : "#0dc4a8",
              }}
            />
          </div>
          <div className="w-16 text-right text-[11px] tabular-nums text-app-muted">
            gap {s.gap}/5 {s.importance >= 4 ? "·!" : ""}
          </div>
        </div>
      ))}
      <div className="pt-1 text-[11px] text-app-subtle">
        Teal = gap size (0–5) · darker teal marks high-importance skills (≥4).
      </div>
    </div>
  );
};

/**
 * Skill priority matrix — scatter of importance (x) vs gap (y).
 * @param {Array<{skill:string,importance:number,gap:number,quadrant:string}>} data
 */
export const PriorityMatrix = ({ data = [] }) => {
  const c = useChartColors();
  const size = 300;
  const pad = 34;
  const xFor = (imp) => pad + ((imp - 1) / 4) * (size - pad * 2);
  const yFor = (gap) => size - pad - (Math.min(5, gap) / 5) * (size - pad * 2);
  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size} role="img" aria-label="Skill priority matrix">
        <rect x={pad} y={pad} width={size - pad * 2} height={size - pad * 2} fill={c.plot} stroke={c.grid} />
        {/* quadrant lines at importance 3.5 / gap 2 */}
        <line x1={xFor(3.5)} y1={pad} x2={xFor(3.5)} y2={size - pad} stroke={c.axisDash} strokeDasharray="4 4" />
        <line x1={pad} y1={yFor(2)} x2={size - pad} y2={yFor(2)} stroke={c.axisDash} strokeDasharray="4 4" />
        <text x={pad + 8} y={pad + 16} className="fill-app-subtle" style={{ fontSize: 9 }}>QUICK WINS LATER</text>
        <text x={size - pad - 8} y={pad + 16} textAnchor="end" className="fill-[#08A48D]" style={{ fontSize: 9 }}>FOCUS NOW</text>
        <text x={pad + 8} y={size - pad - 8} className="fill-app-subtle" style={{ fontSize: 9 }}>LOW PRIORITY</text>
        <text x={size - pad - 8} y={size - pad - 8} textAnchor="end" className="fill-app-subtle" style={{ fontSize: 9 }}>MAINTAIN</text>
        {data.map((p) => (
          <g key={p.skill}>
            <circle
              cx={xFor(Math.min(5, Math.max(1, p.importance)))}
              cy={yFor(p.gap)}
              r="6"
              fill={
                p.quadrant === "Focus Now"
                  ? c.currentStroke
                  : p.quadrant === "Maintain"
                    ? c.currentStroke
                    : c.mutedDot
              }
              fillOpacity="0.75"
            />
            <title>{`${p.skill} — importance ${p.importance}, gap ${p.gap}`}</title>
          </g>
        ))}
        <text x={size / 2} y={size - 8} textAnchor="middle" className="fill-app-muted" style={{ fontSize: 10 }}>Skill importance →</text>
      </svg>
    </div>
  );
};

/**
 * Tiny skill-distribution donut (required vs preferred counts by category).
 * @param {Array<{name:string,count:number,color?:string}>} segments
 */
export const DistributionDonut = ({ segments = [] }) => {
  const chart = useChartColors();
  const total = segments.reduce((sum, x) => sum + x.count, 0) || 1;
  const colors = [
    "#08A48D",
    "#0dc4a8",
    "#068270",
    "#2dd4bf",
    "#5eead4",
    "#94a3b8",
    "#64748b",
    "#14b8a6",
    "#0f766e",
  ];
  const r = 52;
  const circumference = 2 * Math.PI * r;
  // Cumulative offsets are precomputed so nothing mutates during render.
  const offsets = segments.map((_, i) =>
    segments.slice(0, i).reduce((sum, s) => sum + s.count / total, 0)
  );
  return (
    <div className="flex items-center gap-5">
      <svg width="140" height="140" viewBox="0 0 140 140" role="img" aria-label="Technical skill distribution">
        <circle cx="70" cy="70" r={r} fill="none" stroke={chart.grid} strokeWidth="18" />
        {segments.map((seg, i) => {
          const frac = seg.count / total;
          return (
            <circle
              key={seg.name}
              cx="70"
              cy="70"
              r={r}
              fill="none"
              stroke={seg.color || colors[i % colors.length]}
              strokeWidth="18"
              strokeDasharray={`${frac * circumference} ${circumference}`}
              strokeDashoffset={-offsets[i] * circumference}
              transform="rotate(-90 70 70)"
            >
              <title>{`${seg.name}: ${seg.count}`}</title>
            </circle>
          );
        })}
        <text x="70" y="66" textAnchor="middle" className="fill-app-heading" style={{ fontSize: 18, fontWeight: 600 }}>{total}</text>
        <text x="70" y="84" textAnchor="middle" className="fill-app-muted" style={{ fontSize: 9, letterSpacing: 1 }}>SKILLS</text>
      </svg>
      <div className="space-y-1.5">
        {segments.map((seg, i) => (
          <div key={seg.name} className="flex items-center gap-2 text-xs text-app-muted-strong">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: seg.color || colors[i % colors.length] }} />
            {seg.name} <span className="tabular-nums text-app-subtle">({seg.count})</span>
          </div>
        ))}
      </div>
    </div>
  );
};
