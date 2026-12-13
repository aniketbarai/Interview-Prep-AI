import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  LuCheck,
  LuMenu,
  LuMonitor,
  LuMoon,
  LuPanelTopClose,
  LuSun,
} from "react-icons/lu";

import ProfileInfoCard from "../Cards/ProfileInfoCard";
import BrandLogo from "../BrandLogo";
import { useTheme } from "../../context/themeContext";

const navLinkClass = ({ isActive }) => {
  const baseClasses =
    "block rounded-md px-3.5 py-2 text-sm font-medium transition-colors duration-150 text-center md:inline-block";
  const activeClasses = "bg-app-inverse text-app-fg";
  const inactiveClasses =
    "text-app-muted-strong hover:bg-app-ghost hover:text-app-heading";

  return `${baseClasses} ${isActive ? activeClasses : inactiveClasses}`;
};

// ---------------------------------------------------------------------------
// Theme control
//
// A compact three-way switcher (light / system / dark) that writes through the
// ThemeProvider, so the choice applies instantly, persists in localStorage and
// stays in sync with the picker on the profile page.
// ---------------------------------------------------------------------------
const THEME_CHOICES = [
  { id: "light", label: "Light theme", Icon: LuSun },
  { id: "system", label: "Follow system theme", Icon: LuMonitor },
  { id: "dark", label: "Dark theme", Icon: LuMoon },
];

const ThemeSwitcher = ({ className = "" }) => {
  const { theme, resolvedTheme, setTheme } = useTheme();

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className={`inline-flex items-center gap-0.5 rounded-lg border border-app-line bg-app-surface-2 p-0.5 ${className}`}
    >
      {THEME_CHOICES.map(({ id, label, Icon }) => {
        const selected = theme === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={label}
            title={id === "system" ? `${label} (${resolvedTheme})` : label}
            onClick={() => setTheme(id)}
            className={`inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
              selected
                ? "bg-app-surface text-app-accent shadow-sm ring-1 ring-app-line"
                : "text-app-subtle hover:bg-app-ghost hover:text-app-body-strong"
            }`}
          >
            <Icon className="text-[15px]" />
          </button>
        );
      })}
    </div>
  );
};

// One-tap toggle for the small screen, where the three-way switcher is too
// wide for the bar. Flips between the two concrete themes.
const ThemeToggleButton = () => {
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-app-line bg-app-surface text-app-body-strong transition-colors hover:bg-app-ghost md:hidden"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={isDark ? "moon" : "sun"}
          initial={{ opacity: 0, rotate: -45, scale: 0.7 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 45, scale: 0.7 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          className="inline-flex"
        >
          {isDark ? <LuSun className="text-lg" /> : <LuMoon className="text-lg" />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
};

const Navbar = () => {
  const location = useLocation();
  const { theme } = useTheme();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const closeMobileMenu = useCallback(() => setMobileMenuOpen(false), []);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 8);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Close the mobile sheet on Escape and while the layout is wide enough for
  // the desktop bar (e.g. after a rotation) so the page cannot be scrolled
  // while an invisible sheet is parked over it.
  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    const wide = window.matchMedia?.("(min-width: 768px)");
    const onResize = () => {
      if (wide?.matches) setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    wide?.addEventListener?.("change", onResize);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      wide?.removeEventListener?.("change", onResize);
    };
  }, [mobileMenuOpen]);

  const shellClass = useMemo(
    () =>
      [
        "sticky top-0 z-40 border-b border-app-line bg-app-surface/95 backdrop-blur transition-shadow duration-200",
        isScrolled ? "shadow-sm shadow-black/[0.04] dark:shadow-black/30" : "",
      ].join(" "),
    [isScrolled]
  );

  return (
    <motion.header
      className={shellClass}
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
    >
      <div className="relative">
        <div className="page-shell flex h-16 items-center justify-between gap-3">
          {/* Brand */}
          <Link
            to="/dashboard"
            className="group flex shrink-0 items-center gap-3"
            aria-label="IntervyoPrep dashboard"
          >
            <BrandLogo className="h-7 w-auto transition-transform duration-200 group-hover:scale-105 sm:h-8" />
          </Link>

          {/* Desktop navigation */}
          <nav className="hidden items-center gap-1.5 md:flex">
            <NavLink to="/" className={navLinkClass} end>
              Home
            </NavLink>
            <NavLink to="/dashboard" className={navLinkClass}>
              Dashboard
            </NavLink>
            <NavLink to="/career-assistant" className={navLinkClass}>
              Career Assistant
            </NavLink>
            <NavLink to="/career-intelligence" className={navLinkClass}>
              Career Intelligence
            </NavLink>
          </nav>

          {/* Desktop utilities — theme first, then the profile entry point */}
          <div className="hidden items-center gap-3 md:flex">
            <ThemeSwitcher />
            <div className="h-8 w-px bg-app-line" />
            <Link
              to="/profile"
              title="Edit profile"
              className="rounded-lg transition-opacity hover:opacity-85"
            >
              <ProfileInfoCard compact />
            </Link>
          </div>

          {/* Mobile controls */}
          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggleButton />
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-app-line bg-app-surface text-app-heading transition-colors hover:bg-app-ghost"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Close menu" : "Toggle menu"}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav"
            >
              {mobileMenuOpen ? (
                <LuPanelTopClose className="text-xl" />
              ) : (
                <LuMenu className="text-xl" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              id="mobile-nav"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="absolute inset-x-0 top-full border-b border-app-line bg-app-surface px-4 pb-4 pt-3 shadow-lg shadow-black/10 dark:shadow-black/50 md:hidden"
            >
              <div className="flex flex-col gap-2">
                <NavLink to="/" className={navLinkClass} end onClick={closeMobileMenu}>
                  Home
                </NavLink>
                <NavLink to="/dashboard" className={navLinkClass} onClick={closeMobileMenu}>
                  Dashboard
                </NavLink>
                <NavLink
                  to="/career-assistant"
                  className={navLinkClass}
                  onClick={closeMobileMenu}
                >
                  Career Assistant
                </NavLink>
                <NavLink
                  to="/career-intelligence"
                  className={navLinkClass}
                  onClick={closeMobileMenu}
                >
                  Career Intelligence
                </NavLink>
                <NavLink to="/profile" className={navLinkClass} onClick={closeMobileMenu}>
                  Profile
                </NavLink>

                {/* Appearance row — the full three-way choice, labelled */}
                <div className="mt-2 rounded-md border border-app-line bg-app-surface-2 p-3">
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-app-muted">
                    Appearance
                  </p>
                  <div className="flex items-center gap-2">
                    {THEME_CHOICES.map(({ id, label, Icon }) => {
                      const selected = theme === id;
                      return (
                        <ThemeChoiceChip
                          key={id}
                          id={id}
                          label={label}
                          Icon={Icon}
                          selected={selected}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="mt-2 rounded-md border border-app-line bg-app-surface-2 p-3">
                  <ProfileInfoCard compact />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.header>
  );
};

// Labelled chip used inside the mobile sheet.
const ThemeChoiceChip = ({ id, label, Icon, selected }) => {
  const { setTheme } = useTheme();
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={() => setTheme(id)}
      className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border px-2 py-1.5 text-[11px] font-semibold transition-colors ${
        selected
          ? "border-[#08A48D]/40 bg-[#08A48D]/10 text-app-accent"
          : "border-app-line bg-app-surface text-app-muted-strong hover:text-app-heading"
      }`}
    >
      <Icon className="text-sm" />
      {id === "system" ? "System" : label.split(" ")[0]}
      {selected && <LuCheck className="text-[11px]" />}
    </button>
  );
};

export default Navbar;
