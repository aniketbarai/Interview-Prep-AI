import React, { useEffect, useMemo, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { LuMenu, LuPanelTopClose, LuSparkles } from "react-icons/lu";

import ProfileInfoCard from "../Cards/ProfileInfoCard";

const navLinkClass = ({ isActive }) => {
  const baseClasses =
    "block rounded-md px-3.5 py-2 text-sm font-medium transition-colors duration-150 text-center md:inline-block";
  const activeClasses = "bg-slate-900 text-white";
  const inactiveClasses =
    "text-slate-600 hover:bg-slate-100 hover:text-slate-900";

  return `${baseClasses} ${isActive ? activeClasses : inactiveClasses}`;
};

const Navbar = () => {
  const location = useLocation();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 8);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const shellClass = useMemo(
    () =>
      [
        "sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur transition-shadow duration-200",
        isScrolled ? "shadow-sm shadow-slate-900/5" : "",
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
          <Link to="/dashboard" className="group flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-900 text-white transition-transform duration-200 group-hover:scale-105">
              <LuSparkles className="text-base text-orange-400" />
            </div>
            <div className="leading-tight">
              <h2 className="text-base font-semibold text-slate-900">
                IntervyoPrep
              </h2>
              <p className="hidden text-xs text-slate-500 sm:block">
                Interview workspace
              </p>
            </div>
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
          </nav>

          {/* Desktop profile */}
          <div className="hidden items-center gap-4 md:flex">
            <div className="h-8 w-px bg-slate-200" />
            <ProfileInfoCard compact />
          </div>

          {/* Mobile menu toggle */}
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-900 transition-colors hover:bg-slate-50 md:hidden"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? (
              <LuPanelTopClose className="text-xl" />
            ) : (
              <LuMenu className="text-xl" />
            )}
          </button>
        </div>

        {/* Mobile menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="absolute inset-x-0 top-full border-b border-slate-200 bg-white px-4 py-4 shadow-lg shadow-slate-900/10 md:hidden"
            >
              <div className="flex flex-col gap-2">
                <NavLink to="/" className={navLinkClass} end>
                  Home
                </NavLink>
                <NavLink to="/dashboard" className={navLinkClass}>
                  Dashboard
                </NavLink>
                <NavLink to="/career-assistant" className={navLinkClass}>
                  Career Assistant
                </NavLink>

                <div className="mt-2 rounded-md border border-slate-200 bg-slate-50 p-3">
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

export default Navbar;
