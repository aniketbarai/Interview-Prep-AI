// Career Report service — assembles the unified Career Intelligence Report
// from the three modules and exports it (JSON / Markdown / HTML).
// Reports are versioned and append-only; regenerating never overwrites.

const {
  PROMPT_VERSION,
  careerReportSystem,
  careerReportUser,
} = require("../../utils/careerPrompts");
const { completeJson } = require("./aiClient");
const { proficiencyLabel } = require("../../utils/skillMath");

const buildReportData = async ({ jobAnalysis, assessment, research, roadmap }) => {
  const requiredSkills = (jobAnalysis.requiredSkills || []).map((s) => s.name);
  const readiness = assessment
    ? { score: assessment.readinessScore?.value ?? 0, explanation: assessment.readinessScore?.explanation ?? "" }
    : { score: 0, explanation: "No skill assessment linked yet." };

  const skillSummary = assessment
    ? assessment.skills
        .slice(0, 12)
        .map((s) => `${s.name}: required ${proficiencyLabel(s.requiredProficiency)}, current ${proficiencyLabel(s.currentProficiency)}, gap ${s.gap}`)
        .join("; ")
    : "";

  const base = {
    executiveSummary: "",
    roleSummary: jobAnalysis.mostImportantRequirements?.length
      ? `Key demands: ${jobAnalysis.mostImportantRequirements.slice(0, 5).map((r) => r.text).join("; ")}`
      : `Role: ${jobAnalysis.jobTitle || "target role"} at ${jobAnalysis.companyName || "target company"}.`,
    requiredSkills,
    readiness,
    researchSummary: research?.overview?.summary || "",
    sources: research?.sources || [],
    possibleRounds: research?.potentialRounds || jobAnalysis.interviewRounds || [],
    technicalQuestions: (research?.generatedQuestions?.technical || jobAnalysis.technicalQuestions?.map((q) => q.question) || []).slice(0, 20),
    hrQuestions: (research?.generatedQuestions?.hr || jobAnalysis.hrQuestions || []).slice(0, 15),
    checklist: [],
    roadmapSummary: roadmap
      ? roadmap.days.slice(0, 30).map((d) => ({
          day: d.day,
          date: d.date,
          focus: d.focus,
          tasks: d.tasks.map((t) => t.title),
        }))
      : [],
    practiceSessions: assessment
      ? assessment.skills
          .filter((s) => s.gap > 0)
          .slice(0, 5)
          .map((s) => ({
            focus: s.name,
            reason: s.recommendation?.whatYouLack || `Gap of ${s.gap} level(s).`,
            suggestedQuestions: (s.recommendation?.interviewQuestions || []).slice(0, 3),
          }))
      : [],
  };

  // AI narrative layer — graceful fallback to the deterministic base.
  try {
    const { data, usage } = await completeJson({
      system: careerReportSystem(),
      user: careerReportUser({
        jobTitle: jobAnalysis.jobTitle,
        companyName: jobAnalysis.companyName,
        complexity: jobAnalysis.complexityScore,
        readiness,
        skillSummary,
        companySummary: research?.overview?.summary || "",
        rounds: base.possibleRounds,
        sources: base.sources.map((s) => ({ title: s.title, url: s.url, type: s.type })),
      }),
      maxTokens: 1800,
      retries: 1,
      validate: (d) => d && typeof d === "object" ? d : {},
    });
    return {
      reportData: {
        ...base,
        executiveSummary: String(data.executiveSummary || base.executiveSummary).slice(0, 3000),
        roleSummary: String(data.roleSummary || base.roleSummary).slice(0, 3000),
        researchSummary: String(data.researchSummary || base.researchSummary).slice(0, 3000),
        checklist: (Array.isArray(data.checklist) ? data.checklist : base.checklist)
          .map((c) => String(c).slice(0, 400))
          .slice(0, 12),
      },
      usage,
      promptVersion: PROMPT_VERSION.CAREER_REPORT,
    };
  } catch (error) {
    console.error("[career-report] AI narrative skipped:", error?.message || error);
    return {
      reportData: {
        ...base,
        executiveSummary: `${jobAnalysis.jobTitle || "This role"} at ${jobAnalysis.companyName || "the target company"} — readiness ${readiness.score}%. ${readiness.explanation}`,
        checklist: [
          "Review the required skills list and mark honest self-assessments",
          "Close the top 3 skill gaps identified by the radar",
          "Practice the generated technical questions out loud",
          "Prepare your project stories using the STAR format",
          "Research the company using the listed sources",
          "Run a full mock interview before the target date",
        ],
      },
      usage: { promptTokens: 0, completionTokens: 0 },
      promptVersion: PROMPT_VERSION.CAREER_REPORT,
    };
  }
};

// ---------- Export builders ----------

const exportMarkdown = ({ report, jobAnalysis, assessment, research }) => {
  const d = report.reportData || {};
  const lines = [
    `# ${report.title} — v${report.version}`,
    ``,
    `**Role:** ${jobAnalysis?.jobTitle || "—"}  `,
    `**Company:** ${jobAnalysis?.companyName || "—"}  `,
    `**Generated:** ${new Date(report.createdAt).toISOString().slice(0, 10)}`,
    ``,
    `> ${jobAnalysis?.disclaimer || ""}`,
    ``,
    `## Executive summary`,
    d.executiveSummary || "—",
    ``,
    `## Role summary`,
    d.roleSummary || "—",
    ``,
    `## Job readiness: ${d.readiness?.score ?? 0}%`,
    d.readiness?.explanation || "",
    ``,
    `## Required skills`,
    ...(d.requiredSkills || []).map((s) => `- ${s}`),
    ``,
    `## Research summary`,
    d.researchSummary || "—",
    ``,
    `## Sources`,
    ...(d.sources || []).map((s) => `- [${s.title || s.url}](${s.url}) (${s.type || "source"})`),
    ``,
    `## Possible interview rounds (predictions)`,
    ...(d.possibleRounds || []).map((r) => `- **${r.round}** — ${r.likelihood || "possible"}: ${r.rationale || ""}`),
    ``,
    `## Technical questions`,
    ...(d.technicalQuestions || []).map((q) => `- ${q}`),
    ``,
    `## HR questions`,
    ...(d.hrQuestions || []).map((q) => `- ${q}`),
    ``,
    `## Preparation checklist`,
    ...(d.checklist || []).map((c) => `- [ ] ${c}`),
  ];

  if (assessment?.skills?.length) {
    lines.push(``, `## Skill gaps`, `| Skill | Required | Current | Gap | Priority |`, `|---|---|---|---|---|`);
    for (const s of assessment.skills.slice(0, 25)) {
      lines.push(`| ${s.name} | ${proficiencyLabel(s.requiredProficiency)} | ${proficiencyLabel(s.currentProficiency)} | ${s.gap} | ${s.learningPriority} |`);
    }
  }
  if (research?.researchStatus === "aiOnly") {
    lines.push(``, `> **Note:** ${research.disclaimer}`);
  }
  return lines.join("\n");
};

const escapeHtml = (s) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const exportHtml = ({ report, jobAnalysis, assessment, research }) => {
  const d = report.reportData || {};
  const li = (arr) => (arr || []).map((x) => `<li>${escapeHtml(typeof x === "string" ? x : JSON.stringify(x))}</li>`).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(report.title)} v${report.version}</title>
<style>body{font-family:system-ui,sans-serif;max-width:820px;margin:40px auto;padding:0 20px;color:#0f172a;line-height:1.6}
h1{border-bottom:3px solid #08A48D;padding-bottom:8px}h2{color:#068270;margin-top:28px}
table{border-collapse:collapse;width:100%}th,td{border:1px solid #cbd5e1;padding:6px 10px;text-align:left;font-size:14px}
.meta{color:#475569;font-size:14px}.banner{background:#08A48D10;border-left:4px solid #08A48D;padding:10px 14px;border-radius:6px}</style>
</head><body>
<h1>${escapeHtml(report.title)} <small>v${report.version}</small></h1>
<p class="meta"><strong>Role:</strong> ${escapeHtml(jobAnalysis?.jobTitle || "—")} · <strong>Company:</strong> ${escapeHtml(jobAnalysis?.companyName || "—")} · <strong>Generated:</strong> ${new Date(report.createdAt).toISOString().slice(0, 10)}</p>
<div class="banner">${escapeHtml(jobAnalysis?.disclaimer || "")}</div>
<h2>Executive summary</h2><p>${escapeHtml(d.executiveSummary || "—")}</p>
<h2>Role summary</h2><p>${escapeHtml(d.roleSummary || "—")}</p>
<h2>Job readiness: ${d.readiness?.score ?? 0}%</h2><p>${escapeHtml(d.readiness?.explanation || "")}</p>
<h2>Required skills</h2><ul>${li(d.requiredSkills)}</ul>
<h2>Research summary</h2><p>${escapeHtml(d.researchSummary || "—")}</p>
<h2>Sources</h2><ul>${(d.sources || []).map((s) => `<li><a href="${escapeHtml(s.url)}">${escapeHtml(s.title || s.url)}</a> (${escapeHtml(s.type || "source")})</li>`).join("") || "<li>—</li>"}</ul>
<h2>Possible interview rounds (predictions)</h2><ul>${(d.possibleRounds || []).map((r) => `<li><strong>${escapeHtml(r.round)}</strong> — ${escapeHtml(r.likelihood || "possible")}: ${escapeHtml(r.rationale || "")}</li>`).join("") || "<li>—</li>"}</ul>
<h2>Technical questions</h2><ul>${li(d.technicalQuestions)}</ul>
<h2>HR questions</h2><ul>${li(d.hrQuestions)}</ul>
<h2>Preparation checklist</h2><ul>${(d.checklist || []).map((c) => `<li>☐ ${escapeHtml(c)}</li>`).join("")}</ul>
${assessment?.skills?.length
    ? `<h2>Skill gaps</h2><table><tr><th>Skill</th><th>Required</th><th>Current</th><th>Gap</th><th>Priority</th></tr>${assessment.skills.slice(0, 25).map((s) => `<tr><td>${escapeHtml(s.name)}</td><td>${proficiencyLabel(s.requiredProficiency)}</td><td>${proficiencyLabel(s.currentProficiency)}</td><td>${s.gap}</td><td>${s.learningPriority}</td></tr>`).join("")}</table>`
    : ""}
${research?.researchStatus === "aiOnly" ? `<div class="banner">${escapeHtml(research.disclaimer)}</div>` : ""}
</body></html>`;
};

module.exports = { buildReportData, exportMarkdown, exportHtml };
