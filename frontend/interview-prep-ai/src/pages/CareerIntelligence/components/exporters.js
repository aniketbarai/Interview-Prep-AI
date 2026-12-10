// Client-side report export helpers (Markdown / HTML downloads).
// Server-side exports exist too (/report/:id/export) — these cover per-module exports.

export const downloadText = (filename, content, mime = "text/markdown") => {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const buildJdMarkdown = (a) => {
  const lines = [
    `# JD Decoder Report — ${a.jobTitle || "Role"}${a.companyName ? ` @ ${a.companyName}` : ""}`,
    ``,
    `> ${a.disclaimer || ""}`,
    ``,
    `## Overview`,
    `- **Department:** ${a.department || "—"}`,
    `- **Experience:** ${a.experienceRequirement || "—"}`,
    `- **Employment type:** ${a.employmentType || "—"}`,
    `- **Location:** ${a.location || "—"} (${a.workArrangement || "—"})`,
    `- **Role category:** ${a.roleCategory?.name || "—"}`,
    `- **Complexity:** ${a.complexityScore?.score ?? 0}/100 (${a.complexityScore?.level || "—"}) — ${a.complexityScore?.explanation || ""}`,
    ``,
    `## Required skills`,
    ...(a.requiredSkills || []).map((s) => `- **${s.name}** (${s.category})${s.detail ? ` — ${s.detail}` : ""}`),
    ``,
    `## Preferred skills`,
    ...(a.preferredSkills || []).map((s) => `- ${s.name} (${s.category})`),
    ``,
    `## Responsibilities`,
    ...(a.responsibilities || []).map((r) => `- ${r}`),
    ``,
    `## Hidden / implied requirements`,
    ...(a.hiddenRequirements || []).map((h) => `- ${h.text} — _${h.explanation}_`),
    ``,
    `## Potential interview rounds (predictions)`,
    ...(a.interviewRounds || []).map((r) => `- **${r.round}** (${r.likelihood}) — ${r.rationale}`),
    ``,
    `## Technical questions (AI-generated)`,
    ...(a.technicalQuestions || []).map((q) => `- [${q.difficulty}] ${q.question} _(${q.topic})_`),
    ``,
    `## HR questions (AI-generated)`,
    ...(a.hrQuestions || []).map((q) => `- ${q}`),
    ``,
    `## Resume keywords`,
    (a.resumeKeywords || []).join(", ") || "—",
  ];
  return lines.join("\n");
};

export const buildSkillGapMarkdown = (assessment) => {
  const lines = [
    `# Skill Gap Radar Report`,
    ``,
    `**Role:** ${assessment.jobAnalysis?.jobTitle || "—"} @ ${assessment.jobAnalysis?.companyName || "—"}`,
    `**Job readiness:** ${assessment.readinessScore?.value ?? 0}% — ${assessment.readinessScore?.explanation || ""}`,
    ``,
    `| Skill | Category | Required | Current | Gap | Priority | Confidence | Verified |`,
    `|---|---|---|---|---|---|---|---|`,
    ...(assessment.skills || []).map(
      (s) =>
        `| ${s.name} | ${s.category} | ${s.requiredProficiency}/5 | ${s.currentProficiency}/5 | ${s.gap} | ${s.learningPriority} | ${s.confidence}% | ${s.verified ? "yes" : "AI est."} |`
    ),
    ``,
    `## Strengths`,
    (assessment.strengths || []).map((s) => `- ${s}`).join("\n") || "—",
    ``,
    `## Weaknesses (top gaps)`,
    (assessment.weaknesses || []).map((s) => `- ${s}`).join("\n") || "—",
  ];
  return lines.join("\n");
};

export const escapeHtml = (s) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const markdownToHtmlPage = (title, markdownish) => `<!doctype html><html><head><meta charset="utf-8">
<title>${escapeHtml(title)}</title>
<style>body{font-family:system-ui,sans-serif;max-width:820px;margin:40px auto;padding:0 20px;color:#0f172a;line-height:1.65}
h1{border-bottom:3px solid #08A48D;padding-bottom:8px}h2{color:#068270;margin-top:26px}
code{background:#f1f5f9;padding:1px 5px;border-radius:4px}table{border-collapse:collapse;width:100%}
th,td{border:1px solid #cbd5e1;padding:6px 10px;text-align:left;font-size:14px}</style></head><body>
<pre style="white-space:pre-wrap;font-family:inherit">${escapeHtml(markdownish)}</pre></body></html>`;
