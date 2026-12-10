// Deterministic JD scoring — no AI involved. Produces the JD Complexity
// Score and its factor breakdown so every point is explainable.

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

// Best-effort parse of "3-5 years" / "5+ years" / "2 years" into a number.
const parseYears = (text) => {
  const s = String(text || "");
  const range = s.match(/(\d+(?:\.\d+)?)\s*[-–to]+\s*(\d+(?:\.\d+)?)\s*\+?\s*(?:years|yrs|year)/i);
  if (range) return (Number(range[1]) + Number(range[2])) / 2;
  const plus = s.match(/(\d+(?:\.\d+)?)\s*\+\s*(?:years|yrs|year)/i);
  if (plus) return Number(plus[1]);
  const plain = s.match(/(\d+(?:\.\d+)?)\s*(?:years|yrs|year)/i);
  if (plain) return Number(plain[1]);
  return 0;
};

const computeComplexity = (input = {}) => {
  const requiredCount = (input.requiredSkills || []).length;
  const preferredCount = (input.preferredSkills || []).length;
  const responsibilityCount = (input.responsibilities || []).length;
  const years = parseYears(input.experienceRequirement);
  const certCount = (input.certifications || []).length;
  const educationText = (input.education || []).join(" ").toLowerCase();
  const strictEducation = /master|m\.?tech|m\.?s\b|ph\.?d|b\.?tech.*mandatory|bachelor.*required/.test(educationText)
    ? 1
    : 0;

  const factors = [
    { label: "Required skills", value: requiredCount, weight: 0.3 },
    { label: "Preferred skills", value: preferredCount, weight: 0.1 },
    { label: "Responsibilities", value: responsibilityCount, weight: 0.2 },
    { label: "Experience demanded (years)", value: years, weight: 0.25 },
    { label: "Certifications", value: certCount, weight: 0.05 },
    { label: "Strict education bar", value: strictEducation, weight: 0.1 },
  ];

  const normalized = [
    clamp(requiredCount / 12, 0, 1),
    clamp(preferredCount / 8, 0, 1),
    clamp(responsibilityCount / 10, 0, 1),
    clamp(years / 8, 0, 1),
    clamp(certCount / 3, 0, 1),
    strictEducation,
  ];

  let score = 0;
  factors.forEach((f, i) => {
    score += normalized[i] * f.weight;
  });
  score = clamp(Math.round(score * 100), 0, 100);

  const level =
    score < 35 ? "Standard" : score < 65 ? "Moderate" : score < 85 ? "Challenging" : "Intense";

  const top = [...factors]
    .map((f, i) => ({ ...f, contribution: Math.round(normalized[i] * f.weight * 100) }))
    .sort((a, b) => b.contribution - a.contribution)
    .slice(0, 3)
    .map((f) => `${f.label.toLowerCase()} (${f.value})`)
    .join(", ");

  const explanation = `Complexity ${score}/100 (${level}) driven mainly by ${top || "limited role information"}. Score is computed from JD structure, not AI guesswork.`;

  return { score, level, explanation, factors };
};

module.exports = { parseYears, computeComplexity };
