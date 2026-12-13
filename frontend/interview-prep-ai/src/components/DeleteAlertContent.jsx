import React from "react";
import { LuTriangleAlert } from "react-icons/lu";

const DeleteAlertContent = ({ content, onDelete }) => {
  return (
    <div className="p-1">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-app-danger-soft text-rose-600 ring-1 ring-rose-500/25 dark:text-rose-400">
          <LuTriangleAlert className="text-lg" />
        </span>
        <div className="min-w-0">
          <h4 className="text-base font-semibold text-app-heading">
            Delete session
          </h4>
          <p className="mt-1 text-[14px] leading-6 text-app-muted-strong">
            {content}
          </p>
        </div>
      </div>

      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className="btn-small" onClick={onDelete}>
          Delete
        </button>
      </div>
    </div>
  );
};

export default DeleteAlertContent;
