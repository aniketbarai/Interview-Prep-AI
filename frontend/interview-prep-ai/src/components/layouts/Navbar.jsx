import React, { useEffect, useMemo, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { LuMenu, LuPanelTopClose } from "react-icons/lu";

import ProfileInfoCard from "../Cards/ProfileInfoCard";
import logo from "../../assets/logo.png";

const navLinkClass = ({ isActive }) => {
  const baseClasses =
    "block rounded-md px-3.5 py-2 text-sm font-medium transition-colors duration-150 text-center md:inline-block";
  const activeClasses = "bg-app-inverse text-app-fg";
  const inactiveClasses =
    "text-app-muted-strong hover:bg-app-surface-3 hover:text-app-heading";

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
        "sticky top-0 z-40 border-b border-app-line bg-app-surface backdrop-blur transition-shadow duration-200",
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
            <img
              src={logo}
              alt="IntervyoPrep"
              className="h-8 w-auto transition-transform duration-200 group-hover:scale-105"
            />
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

          {/* Desktop profile — also the entry point to the profile settings */}
          <div className="hidden items-center gap-4 md:flex">
            <div className="h-8 w-px bg-app-fill" />
            <Link
              to="/profile"
              title="Edit profile"
              className="rounded-lg transition-opacity hover:opacity-85"
            >
              <ProfileInfoCard compact />
            </Link>
          </div>

          {/* Mobile menu toggle */}
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-app-line bg-app-surface text-app-heading transition-colors hover:bg-app-surface-2 md:hidden"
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
              className="absolute inset-x-0 top-full border-b border-app-line bg-app-surface px-4 py-4 shadow-lg shadow-slate-900/10 md:hidden"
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
                <NavLink to="/career-intelligence" className={navLinkClass}>
                  Career Intelligence
                </NavLink>
                <NavLink to="/profile" className={navLinkClass}>
                  Profile
                </NavLink>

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

export default Navbar;
