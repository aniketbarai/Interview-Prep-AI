import React from "react";
import { LuTrash2 } from "react-icons/lu";
import { getInitials } from "../../utils/helper";

const SummaryCard = ({
  colors,
  role,
  topicsToFocus,
  experience,
  questions,
  description,
  lastUpdated,
  onSelect,
  onDelete,
}) => {
  return (
    <div
      onClick={onSelect}
      className="
 bg-app-surface 
 border border-app-line 
 rounded-xl 
 shadow-sm 
 hover:shadow-lg 
 transition 
 duration-200 
 overflow-hidden 
 cursor-pointer
 "
    >
      {/* TOP SECTION */}
      <div
        className="relative flex items-start gap-3 rounded-t-xl bg-[image:var(--card-bg)] p-4 sm:p-5 sm:gap-4 dark:bg-[image:var(--card-bg-dark)]"
        style={{ "--card-bg": colors.bgcolor, "--card-bg-dark": "linear-gradient(135deg, rgba(13,196,168,0.16) 0%, rgba(15,21,29,0.92) 100%)" }}
      >
        {/* INITIALS */}
        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-md bg-app-surface shadow-sm ring-1 ring-app-line sm:h-12 sm:w-12">
          <span className="text-base font-semibold text-app-heading-strong sm:text-lg">
            {getInitials(role)}
          </span>
        </div>

        {/* CONTENT */}
        <div className="flex-grow min-w-0">
          <h2 className="truncate text-base font-semibold text-app-heading-strong sm:text-lg">
            {role}
          </h2>

          <p className="mt-1 line-clamp-2 text-xs text-app-body-strong sm:text-sm">
            {topicsToFocus}
          </p>
        </div>

        {/* DELETE */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="
 absolute top-3 right-3 
 flex items-center gap-1 
 text-xs font-medium 
 text-rose-600 dark:text-rose-400 
 bg-rose-50 dark:bg-rose-500/10 
 px-2 py-1 
 rounded 
 border border-rose-200 dark:border-rose-500/30 
 hover:border-rose-300 dark:hover:border-rose-500/50 
 transition
 "
        >
          <LuTrash2 size={14} />
          <span className="hidden sm:inline">Delete</span>
        </button>
      </div>

      {/* BOTTOM SECTION */}
      <div className="p-4 sm:p-5">
        <div className="flex flex-wrap gap-2">
          
          <div className="text-xs font-medium text-app-body-strong px-3 py-1 border border-app-line-strong rounded-full">
            Experience: {experience} {experience == 1 ? "Year" : "Years"}
          </div>

          <div className="text-xs font-medium text-app-body-strong px-3 py-1 border border-app-line-strong rounded-full">
            {questions} Q&A
          </div>

          <div className="text-xs font-medium text-app-body-strong px-3 py-1 border border-app-line-strong rounded-full">
            Last Updated: {lastUpdated}
          </div>
        </div>

        {description && (
          <p className="text-xs sm:text-sm text-app-muted-strong mt-3 line-clamp-2">
            {description}
          </p>
        )}
      </div>
    </div>
  );
};

export default SummaryCard;