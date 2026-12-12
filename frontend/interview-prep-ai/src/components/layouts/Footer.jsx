import React from "react";
import { Link } from "react-router-dom";
import { LuArrowRight, LuGithub, LuLinkedin } from "react-icons/lu";

import logo from "../../assets/logo.png";

const productLinks = [
  { label: "Home", to: "/" },
  { label: "Dashboard", to: "/dashboard" },
  { label: "Career Assistant", to: "/career-assistant" },
  { label: "Career Intelligence", to: "/career-intelligence" },
];

const resourceLinks = [
  {
    label: "GitHub",
    href: "https://github.com/aniketbarai/Interview-Prep-AI",
  },
  {
    label: "Documentation",
    href: "https://github.com/aniketbarai/Interview-Prep-AI#readme",
  },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/aniketbarai" },
];

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto">
      {/* Brand accent line in #08A48D teal gradient */}
      <div className="h-1 w-full bg-gradient-to-r from-[#08A48D] via-[#0dc4a8] to-teal-300" />

      <div className="border-t border-app-line bg-app-surface">
        <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          {/* Brand */}
          <div className="max-w-sm sm:col-span-2 lg:col-span-1">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <img src={logo} alt="IntervyoPrep" className="h-7 w-auto sm:h-8" />
            </Link>
            <p className="mt-3 text-sm leading-5 text-app-muted-strong">
              Discover your strengths, bridge your skill gaps, explore
              opportunities, and prepare for the future of work — all in one
              intelligent workspace.
            </p>
          </div>

          {/* Product */}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-app-muted">
              Product
            </p>
            <ul className="mt-3 space-y-2">
              {productLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="group relative inline-block py-0.5 text-sm text-app-muted-strong transition-colors hover:text-app-accent"
                  >
                    <span>{link.label}</span>
                    <span className="absolute bottom-0 left-0 h-0.5 w-full origin-left scale-x-0 bg-[#08A48D] transition-transform duration-300 ease-out group-hover:scale-x-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources */}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-app-muted">
              Resources
            </p>
            <ul className="mt-3 space-y-2">
              {resourceLinks.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group relative inline-block py-0.5 text-sm text-app-muted-strong transition-colors hover:text-app-accent"
                  >
                    <span>{link.label}</span>
                    <span className="absolute bottom-0 left-0 h-0.5 w-full origin-left scale-x-0 bg-[#08A48D] transition-transform duration-300 ease-out group-hover:scale-x-100" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* CTA */}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-app-muted">
              Keep practicing
            </p>
            <p className="mt-3 text-sm leading-5 text-app-muted-strong">
              Jump back into your prep workspace and continue where you left off.
            </p>
            <Link
              to="/dashboard"
              className="group mt-3.5 inline-flex h-10 items-center gap-2 rounded-lg bg-[#08A48D] px-5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#068270]"
            >
              <span>Open dashboard</span>
              <LuArrowRight className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-app-line">
          <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-3 px-4 py-4 sm:flex-row sm:px-6">
            <p className="text-xs text-app-muted">
              © {year} IntervyoPrep. All rights reserved.
            </p>

            <div className="flex items-center gap-4">
              <p className="text-xs text-app-muted">
                Built by{" "}
                <a
                  href="https://www.linkedin.com/in/aniketbarai"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-app-muted-strong transition-colors hover:text-app-accent"
                >
                  Aniket Barai
                </a>
              </p>

              <div className="flex items-center gap-2">
                <a
                  href="https://github.com/aniketbarai/Interview-Prep-AI"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-app-line bg-app-surface text-app-muted transition-colors hover:border-[#08A48D]/40 hover:bg-[#08A48D]/10 hover:text-[#08A48D]"
                >
                  <LuGithub />
                </a>
                <a
                  href="https://www.linkedin.com/in/aniketbarai"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-app-line bg-app-surface text-app-muted transition-colors hover:border-[#08A48D]/40 hover:bg-[#08A48D]/10 hover:text-[#08A48D]"
                >
                  <LuLinkedin />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;