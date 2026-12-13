import React from "react";

const RoleInfoHeader = ({
  role,
  topicsToFocus,
  experience,
  questions,
  description,
  lastUpdated,
}) => {
  const exp = Number(experience);

  return (
    <div className="bg-app-surface relative overflow-hidden border-b border-app-line-soft px-4 md:px-10">

      <div className="container mx-auto">

        {/* Content */}
        <div className="min-h-[200px] flex flex-col justify-center relative z-10 py-8 md:py-10">

          {/* Title Section */}
          <div className="max-w-3xl">

            <h2 className="text-2xl md:text-4xl font-bold text-app-heading leading-tight">
              {role || "Frontend Developer"}
            </h2>

            <p className="text-sm md:text-base font-medium text-app-muted-strong mt-3">
              {topicsToFocus || "React, Node.js, MongoDB"}
            </p>

            {description && (
              <p className="text-xs md:text-sm text-app-muted mt-4 leading-relaxed">
                {description}
              </p>
            )}
          </div>

          {/* Badges */}
          <div className="flex flex-wrap gap-2 md:gap-3 mt-6">

            <div className="rounded-full bg-app-inverse px-3 py-1.5 text-[11px] font-semibold text-app-fg md:px-4 md:text-xs">
              Experience: {experience} {exp === 1 ? "Year" : "Years"}
            </div>

            <div className="rounded-full bg-app-inverse px-3 py-1.5 text-[11px] font-semibold text-app-fg md:px-4 md:text-xs">
              {questions} Q&A
            </div>

            <div className="rounded-full bg-app-inverse px-3 py-1.5 text-[11px] font-semibold text-app-fg md:px-4 md:text-xs">
              Updated: {lastUpdated}
            </div>

          </div>
        </div>

        {/* Background blobs (hidden on small screens to avoid overlap) */}
        <div className="pointer-events-none absolute right-0 top-0 hidden h-[200px] w-[30vw] items-center justify-center opacity-40 dark:opacity-25 md:flex">

          <div className="h-16 w-16 animate-blob1 rounded-full bg-teal-400/80 blur-[70px]"></div>
          <div className="h-16 w-16 animate-blob2 rounded-full bg-teal-400/70 blur-[70px]"></div>
          <div className="h-16 w-16 animate-blob3 rounded-full bg-cyan-300/60 blur-[60px] dark:bg-cyan-500/40"></div>
          <div className="h-16 w-16 animate-blob1 rounded-full bg-emerald-300/50 blur-[60px] dark:bg-emerald-500/25"></div>

        </div>

      </div>
    </div>
  );
};

export default RoleInfoHeader;