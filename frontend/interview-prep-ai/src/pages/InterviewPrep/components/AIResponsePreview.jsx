import React, { memo, useState } from "react";

// Icons
import { LuCopy, LuCheck, LuCode } from "react-icons/lu";

// Markdown renderer
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// Code highlighter
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import {
  oneLight,
  vscDarkPlus,
} from "react-syntax-highlighter/dist/esm/styles/prism";

import { useTheme } from "../../../context/themeContext";

// =====================================================
// MAIN COMPONENT
// =====================================================
const AIResponsePreview = ({ content }) => {
  // fallback UI when no content
  if (!content) {
    return (
      <div className="rounded-xl border border-yellow-200 bg-app-warn-soft p-4 dark:border-yellow-500/30">
        <p className="text-yellow-700 dark:text-yellow-300 text-sm">
          AI response is loading or not available.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full max-w-full overflow-x-hidden">
      
      {/* Markdown wrapper */}
      {/* No @tailwindcss/typography in this project, so every markdown element
          is styled through the component overrides below — which also means the
          colours come from the theme tokens instead of a prose palette. */}
      <div className="max-w-none break-words text-[14px] text-app-body sm:text-[15px]">

        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{

            // CODE HANDLER
            code({ className, children }) {
              const match = /language-(\w+)/.exec(className || "");
              const language = match ? match[1] : "";
              const isInline = !className;

              if (isInline) {
                return (
                  <code className="rounded bg-app-surface-3 px-1 py-0.5 text-[0.92em] text-pink-600 break-words dark:text-pink-400">
                    {children}
                  </code>
                );
              }

              return (
                <CodeBlock
                  code={String(children).replace(/\n$/, "")}
                  language={language}
                />
              );
            },

            // PARAGRAPH (mobile safe)
            p({ children }) {
              return (
                <p className="mb-3 leading-7 text-app-body break-words">
                  {children}
                </p>
              );
            },

            strong({ children }) {
              return (
                <strong className="font-semibold text-app-heading-strong">
                  {children}
                </strong>
              );
            },

            em({ children }) {
              return <em className="italic text-app-body">{children}</em>;
            },

            ul({ children }) {
              return <ul className="list-disc pl-5 my-3 space-y-2">{children}</ul>;
            },

            ol({ children }) {
              return <ol className="list-decimal pl-5 my-3 space-y-2">{children}</ol>;
            },

            li({ children }) {
              return <li className="text-app-body leading-7">{children}</li>;
            },

            blockquote({ children }) {
              return (
                <blockquote className="my-4 rounded-r-lg border-l-4 border-app-accent bg-app-surface-2 py-2 pl-4 pr-3 text-app-body">
                  {children}
                </blockquote>
              );
            },

            // HEADINGS (responsive scaling)
            h1({ children }) {
              return (
                <h1 className="mb-4 mt-6 text-2xl font-bold text-app-heading-strong sm:text-3xl">
                  {children}
                </h1>
              );
            },

            h2({ children }) {
              return (
                <h2 className="mb-3 mt-5 text-xl font-bold text-app-heading-strong sm:text-2xl">
                  {children}
                </h2>
              );
            },

            h3({ children }) {
              return (
                <h3 className="mb-2 mt-4 text-lg font-semibold text-app-heading sm:text-xl">
                  {children}
                </h3>
              );
            },

            // LINKS
            a({ children, href }) {
              return (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-app-accent underline decoration-app-accent/30 underline-offset-2 hover:decoration-app-accent"
                >
                  {children}
                </a>
              );
            },

            // TABLE (mobile scroll safe)
            table({ children }) {
              return (
                <div className="my-4 overflow-x-auto rounded-lg border border-app-line">
                  <table className="min-w-full divide-y divide-app-line">{children}</table>
                </div>
              );
            },

            th({ children }) {
              return (
                <th className="border-b border-app-line bg-app-surface-2 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-app-heading">
                  {children}
                </th>
              );
            },

            td({ children }) {
              return (
                <td className="border-b border-app-line-soft px-3 py-2 text-sm text-app-body">
                  {children}
                </td>
              );
            },

            hr() {
              return <hr className="my-5 border-app-line" />;
            },

            img({ src, alt }) {
              return (
                <img
                  src={src}
                  alt={alt}
                  width={1200}
                  height={800}
                  loading="lazy"
                  decoding="async"
                  className="max-w-full h-auto rounded-lg my-4"
                />
              );
            },
          }}
        >
          {content}
        </ReactMarkdown>

      </div>
    </div>
  );
};

// =====================================================
// CODE BLOCK COMPONENT
// =====================================================
function CodeBlock({ code, language }) {
  const [copied, setCopied] = useState(false);
  // CodeBlock is a sibling component, so it needs the theme itself rather than
  // closing over the preview's `isDark`.
  const { isDark } = useTheme();
  const codeTheme = isDark ? vscDarkPlus : oneLight;

  const copyCode = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="my-5 w-full max-w-full overflow-hidden rounded-xl border border-app-line bg-app-surface">
      
      {/* top bar */}
      <div className="flex items-center justify-between border-b border-app-line bg-app-surface-2 px-3 py-2 sm:px-4">
        <div className="flex items-center gap-2 text-xs sm:text-sm">
          <LuCode />
          <span className="uppercase text-app-muted-strong">
            {language || "code"}
          </span>
        </div>

        <button
          onClick={copyCode}
          className="text-app-muted-strong transition-colors hover:text-app-heading"
          aria-label="Copy code"
        >
          {copied ? (
            <LuCheck className="text-green-600 dark:text-green-400" />
          ) : (
            <LuCopy />
          )}
        </button>
      </div>

      {/* code area (mobile scroll fix) */}
      <div className="overflow-x-auto">
        <SyntaxHighlighter
          language={language}
          style={codeTheme}
          customStyle={{
            fontSize: 13,
            margin: 0,
            padding: "12px",
            background: "transparent",
            width: "100%",
          }}
          codeTagProps={{ style: { background: "transparent" } }}
        >
          {code}
        </SyntaxHighlighter>
      </div>
    </div>
  );
}

export default memo(AIResponsePreview);