import React from "react";

const LoadingMessage = ({ message = "Loading..." }) => {
  return (
    <div className="flex items-center justify-center px-4 py-10">
      <div className="flex flex-col items-center justify-center gap-4 rounded-[28px] border border-app-line bg-app-surface-2 p-6 shadow-[0_28px_60px_-40px_rgba(15,23,42,0.25)] dark:shadow-[0_28px_60px_-40px_rgba(0,0,0,0.8)] text-center transition-all duration-500 ease-out animate-pulse">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-app-surface shadow-sm">
          <div className="h-8 w-8 rounded-full border-4 border-app-line border-t-app-accent animate-spin" />
        </div>

        <p className="max-w-xs text-sm sm:text-base font-medium text-app-body tracking-wide">
          {message}
        </p>
      </div>
    </div>
  );
};

export default LoadingMessage;
