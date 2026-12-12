import React from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";

import DashboardLayout from "../../components/layouts/DashboardLayout";

// "Career Intelligence" section shell: dashboard navbar/footer + the suite's
// own tab navigation (Overview · JD Decoder · Skill Gap Radar · Company
// Intelligence · Preparation Roadmap · Saved Reports).

const tabs = [
  { to: "/career-intelligence", label: "Overview", end: true },
  { to: "/career-intelligence/start", label: "Guided flow" },
  { to: "/career-intelligence/jd-decoder", label: "JD Decoder" },
  { to: "/career-intelligence/skill-gap", label: "Skill Gap Radar" },
  { to: "/career-intelligence/company", label: "Company Intelligence" },
  { to: "/career-intelligence/roadmap", label: "Preparation Roadmap" },
  { to: "/career-intelligence/reports", label: "Saved Reports" },
];

const CareerIntelligenceLayout = () => {
  const location = useLocation();

  return (
    <DashboardLayout>
      <div className="mb-6">
        <div className="h-1 w-24 rounded-full bg-gradient-to-r from-[#08A48D] via-[#0dc4a8] to-teal-300" />
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          Career Intelligence
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-600">
          Decode job descriptions, map your skill gaps and research companies — one connected
          preparation workflow.
        </p>
      </div>

      <nav className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-200 pb-px" aria-label="Career Intelligence sections">
        {tabs.map((tab) => {
          const active = tab.end
            ? location.pathname === tab.to
            : location.pathname.startsWith(tab.to);
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={`relative shrink-0 px-3.5 py-2.5 text-sm font-medium transition-colors ${
                active ? "text-[#068270]" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {tab.label}
              {active && (
                <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-[#08A48D]" />
              )}
            </NavLink>
          );
        })}
      </nav>

      <Outlet />
    </DashboardLayout>
  );
};

export default CareerIntelligenceLayout;
