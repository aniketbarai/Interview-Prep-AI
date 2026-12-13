import React from "react";
import { LuX } from "react-icons/lu";

const Drawer = ({ isOpen, onClose, title, children }) => {
  return (
    <div
      className={`fixed right-0 top-[64px] z-40 h-[calc(100dvh-64px)] w-full overflow-y-auto border-l border-app-line bg-app-surface p-4 shadow-2xl shadow-black/10 transition-transform duration-200 dark:shadow-black/50 md:w-[40vw] ${
        isOpen ? "translate-x-0" : "translate-x-full"
      }`}
      tabIndex="-1"
      aria-labelledby="drawer-right-label"
      aria-hidden={!isOpen}
    >
      <div className="mb-4 flex items-center justify-between">
        <h5
          id="drawer-right-label"
          className="flex items-center text-base font-semibold text-app-heading"
        >
          {title}
        </h5>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close panel"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-transparent text-sm text-app-subtle transition-colors hover:bg-app-ghost hover:text-app-heading"
        >
          <LuX className="text-lg" />
        </button>
      </div>

      <div className="mx-3 mb-6 text-sm text-app-body">{children}</div>
    </div>
  );
};

export default Drawer;
