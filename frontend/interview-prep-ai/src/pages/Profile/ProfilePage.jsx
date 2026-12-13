import React, { useContext, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import {
  LuArrowLeft,
  LuCheck,
  LuCircleCheck,
  LuMonitor,
  LuMoon,
  LuPencil,
  LuSun,
  LuUser,
} from "react-icons/lu";

import DashboardLayout from "../../components/layouts/DashboardLayout";
import { UserContext } from "../../context/userContext";
import { useTheme } from "../../context/themeContext";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";

// ---------------------------------------------------------------------------
// Profile — edit your display name and choose the site theme.
// ---------------------------------------------------------------------------

const NAME_MIN = 2;
const NAME_MAX = 60;

const THEME_OPTIONS = [
  {
    id: "light",
    label: "Light",
    hint: "Bright surfaces, dark text",
    icon: LuSun,
    preview: {
      page: "bg-[#ffffff]",
      card: "bg-[#f1f5f9] border-[#e2e8f0]",
      line: "bg-[#cbd5e1]",
      lineSoft: "bg-[#e2e8f0]",
    },
  },
  {
    id: "dark",
    label: "Dark",
    hint: "Low-glare, easy at night",
    icon: LuMoon,
    preview: {
      page: "bg-[#0b1016]",
      card: "bg-[#151d28] border-[#26313f]",
      line: "bg-[#3d4a5e]",
      lineSoft: "bg-[#232e3c]",
    },
  },
  {
    id: "system",
    label: "System",
    hint: "Follow your device setting",
    icon: LuMonitor,
    preview: {
      page: "bg-gradient-to-br from-[#ffffff] via-[#eef2f7] to-[#0b1016]",
      card: "bg-[#f1f5f9] border-[#e2e8f0]",
      line: "bg-[#cbd5e1]",
      lineSoft: "bg-[#e2e8f0]",
    },
  },
];

const ThemePreview = ({ spec }) => (
  <div
    aria-hidden="true"
    className={`relative h-14 w-full overflow-hidden rounded-md border border-app-line shadow-inner ${spec.page}`}
  >
    <div className={`absolute inset-x-2 top-2 h-2 rounded-full ${spec.line}`} />
    <div className={`absolute left-2 top-6 h-6 w-[45%] rounded ${spec.card} border`} />
    <div className={`absolute right-2 top-6 h-6 w-[38%] rounded ${spec.card} border`} />
    <div className={`absolute bottom-2 left-2 h-1 w-[60%] rounded-full ${spec.lineSoft}`} />
  </div>
);

const Field = ({ label, children, hint, error }) => (
  <label className="block">
    <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-app-muted">
      {label}
    </span>
    {children}
    {error ? (
      <span className="mt-1.5 block text-[11.5px] font-medium text-rose-600 dark:text-rose-400">{error}</span>
    ) : hint ? (
      <span className="mt-1.5 block text-[11.5px] text-app-muted">{hint}</span>
    ) : null}
  </label>
);

const ProfilePage = () => {
  const navigate = useNavigate();
  const { user, updateUser } = useContext(UserContext);
  const { theme, resolvedTheme, setTheme } = useTheme();

  const [name, setName] = useState(user?.name || "");
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState("");

  // Keep the input in sync if the user object arrives after first paint.
  useEffect(() => {
    if (user?.name) setName(user.name);
  }, [user?.name]);

  const initial = useMemo(
    () => (user?.name || "?").trim().charAt(0).toUpperCase(),
    [user?.name]
  );

  const trimmed = name.trim();
  const dirty = trimmed !== (user?.name || "").trim();
  const valid = trimmed.length >= NAME_MIN && trimmed.length <= NAME_MAX;

  const validate = () => {
    if (!trimmed) return "Enter your name.";
    if (trimmed.length < NAME_MIN) return `Use at least ${NAME_MIN} characters.`;
    if (trimmed.length > NAME_MAX) return `Keep it under ${NAME_MAX} characters.`;
    if (/\s{2,}/.test(trimmed)) return "Remove the repeated spaces.";
    return "";
  };

  const handleSaveName = async (event) => {
    event?.preventDefault?.();
    const problem = validate();
    if (problem) {
      setNameError(problem);
      return;
    }
    if (!dirty || savingName) return;

    setNameError("");
    setSavingName(true);
    try {
      const res = await axiosInstance.patch(API_PATHS.AUTH.UPDATE_PROFILE, { name: trimmed });
      const updated = res.data?.user;
      if (!updated) throw new Error("The server did not return the updated profile.");

      // Merge into the session user without touching the token.
      updateUser({ ...(user || {}), ...updated, token: user?.token });
      toast.success("Name updated.");
    } catch (error) {
      const message =
        error?.response?.data?.message ||
        (error?.request && !error?.response
          ? "Network error — check your connection and try again."
          : "Could not update your name.");
      setNameError(message);
      toast.error(message);
    } finally {
      setSavingName(false);
    }
  };

  const handleTheme = (next) => {
    if (next === theme) return;
    setTheme(next);
    toast.success(
      next === "system"
        ? `Following your device — currently ${resolvedTheme}.`
        : `${next === "dark" ? "Dark" : "Light"} theme on.`
    );
  };

  return (
    <DashboardLayout>
      <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-app-muted-strong transition-colors hover:text-app-accent"
        >
          <LuArrowLeft className="text-base" />
          Back
        </button>

        <motion.header
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="mb-6"
        >
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-md border border-[#08A48D]/25 bg-[#08A48D]/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-app-accent">
            <LuUser className="text-xs" />
            Profile
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-app-heading-strong sm:text-3xl">
            Your account
          </h1>
          <p className="mt-1.5 text-sm leading-6 text-app-muted-strong">
            Update how your name appears across the app, and pick the theme you
            want to work in.
          </p>
        </motion.header>

        <div className="space-y-4">
          {/* Identity */}
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.05, ease: "easeOut" }}
            className="rounded-xl border border-app-line bg-app-surface p-5 shadow-sm sm:p-6"
          >
            <div className="mb-5 flex items-center gap-3">
              {user?.profileImageUrl ? (
                <img
                  src={user.profileImageUrl}
                  alt=""
                  className="h-12 w-12 rounded-full object-cover ring-2 ring-app-accent/25"
                />
              ) : (
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#08A48D]/12 text-base font-semibold text-app-accent ring-2 ring-app-accent/25">
                  {initial}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-app-heading">
                  {user?.name || "Your name"}
                </p>
                <p className="truncate text-xs text-app-muted">
                  {user?.email || "—"}
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveName} noValidate>
              <Field
                label="Display name"
                error={nameError}
                hint={`Shown on your dashboard and reports. ${NAME_MIN}–${NAME_MAX} characters.`}
              >
                <div className="relative">
                  <LuPencil className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (nameError) setNameError("");
                    }}
                    maxLength={NAME_MAX + 10}
                    autoComplete="name"
                    aria-invalid={!!nameError}
                    aria-describedby="name-help"
                    placeholder="Your full name"
                    className={`h-11 w-full rounded-lg border bg-app-surface pl-9 pr-3 text-sm text-app-heading outline-none transition-colors placeholder:text-app-subtle focus:border-[#08A48D] focus:ring-2 focus:ring-[#08A48D]/20 ${
 nameError
 ? "border-rose-300 dark:border-rose-500/50"
                        : "border-app-line"
                    }`}
                  />
                </div>
              </Field>
              <div id="name-help" className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  disabled={!dirty || !valid || savingName}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#08A48D] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#068270] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {savingName ? (
                    <>
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      Saving…
                    </>
                  ) : (
                    <>
                      <LuCheck className="text-sm" />
                      Save name
                    </>
                  )}
                </button>

                {dirty && (
                  <button
                    type="button"
                    onClick={() => {
                      setName(user?.name || "");
                      setNameError("");
                    }}
                    className="h-9 rounded-lg px-3 text-sm font-medium text-app-muted-strong transition-colors hover:bg-app-ghost hover:text-app-heading"
                  >
                    Reset
                  </button>
                )}

                {dirty && valid && !savingName && (
                  <span className="text-[11.5px] text-app-muted">
                    Unsaved changes
                  </span>
                )}
              </div>
            </form>
          </motion.section>

          {/* Appearance */}
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1, ease: "easeOut" }}
            className="rounded-xl border border-app-line bg-app-surface p-5 shadow-sm sm:p-6"
          >
            <div className="mb-1 flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-app-heading-strong">
                Appearance
              </h2>
              <span className="text-[11px] font-medium text-app-muted">
                Active: {resolvedTheme}
              </span>
            </div>
            <p className="mb-4 text-[12.5px] leading-5 text-app-muted-strong">
              Saved on this device and applied everywhere — the same choice is
              available from the switch in the top bar.
            </p>

            <div
              role="radiogroup"
              aria-label="Theme"
              className="grid gap-3 sm:grid-cols-3"
            >
              {THEME_OPTIONS.map((option) => {
                const Icon = option.icon;
                const selected = theme === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => handleTheme(option.id)}
                    className={`group relative rounded-lg border p-3 text-left transition-all ${
 selected
 ? "border-[#08A48D] bg-[#08A48D]/[0.06] shadow-[0_0_0_1px_rgba(8,164,141,0.35)] dark:bg-[#08A48D]/10"
                        : "border-app-line bg-app-surface hover:border-[#08A48D]/50 hover:bg-app-surface-2 dark:hover:border-[#08A48D]/40"
                    }`}
                  >
                    <ThemePreview spec={option.preview} />
                    <div className="mt-2.5 flex items-center gap-1.5">
                      <Icon
                        className={`text-sm ${
 selected
 ? "text-app-accent"
                            : "text-app-muted"
                        }`}
                      />
                      <span className="text-[13px] font-semibold text-app-heading">
                        {option.label}
                      </span>
                      {selected && (
                        <motion.span
                          layout
                          initial={{ scale: 0.6, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className="ml-auto text-app-accent"
                        >
                          <LuCircleCheck className="text-sm" />
                        </motion.span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] leading-4 text-app-muted">
                      {option.hint}
                    </p>
                  </button>
                );
              })}
            </div>
          </motion.section>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ProfilePage;
