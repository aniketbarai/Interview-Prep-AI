import React from "react";
import { Link } from "react-router-dom";
import { LuArrowRight, LuGithub, LuLinkedin, LuSparkles } from "react-icons/lu";

const productLinks = [
  { label: "Home", to: "/" },
  { label: "Dashboard", to: "/dashboard" },
  { label: "Career Assistant", to: "/career-assistant" },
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
      {/* Brand accent line — matches the dashboard hero */}
      <div className="h-1 w-full bg-gradient-to-r from-orange-500 via-orange-400 to-amber-300" />

      <div className="border-t border-slate-200 bg-white">
        <div className="page-shell grid gap-10 py-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="max-w-sm sm:col-span-2 lg:col-span-1">
            <Link to="/" className="inline-flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-900 text-white">
                <LuSparkles className="text-base text-orange-400" />
              </div>
              <div>
                <p className="text-base font-semibold leading-tight text-slate-900">
                  IntervyoPrep
                </p>
                <p className="text-xs text-slate-500">
                  AI interview preparation
                </p>
              </div>
            </Link>
            <p className="mt-4 text-sm leading-6 text-slate-600">
              Generate role-specific questions, learn through expanded answers,
              pin what matters, and keep every session organized in one clean
              workspace.
            </p>
          </div>

          {/* Product */}
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Product
            </p>
            <ul className="mt-4 space-y-2.5">
              {productLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="text-sm text-slate-600 transition-colors hover:text-orange-600"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources */}
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Resources
            </p>
            <ul className="mt-4 space-y-2.5">
              {resourceLinks.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-slate-600 transition-colors hover:text-orange-600"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* CTA */}
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Keep practicing
            </p>
            <p className="mt-4 text-sm leading-6 text-slate-600">
              Jump back into your prep workspace and continue where you left off.
            </p>
            <Link
              to="/dashboard"
              className="mt-4 inline-flex h-10 items-center gap-2 rounded-md bg-orange-600 px-5 text-sm font-medium text-white transition-colors hover:bg-orange-700"
            >
              Open dashboard
              <LuArrowRight />
            </Link>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-slate-200">
          <div className="page-shell flex flex-col items-center justify-between gap-3 py-5 sm:flex-row">
            <p className="text-xs text-slate-500">
              © {year} IntervyoPrep. All rights reserved.
            </p>

            <div className="flex items-center gap-4">
              <p className="text-xs text-slate-500">
                Built by{" "}
                <a
                  href="https://www.linkedin.com/in/aniketbarai"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-slate-600 transition-colors hover:text-orange-600"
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
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 transition-colors hover:border-orange-200 hover:text-orange-600"
                >
                  <LuGithub />
                </a>
                <a
                  href="https://www.linkedin.com/in/aniketbarai"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 transition-colors hover:border-orange-200 hover:text-orange-600"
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
