// Shared JSON hardening for LLM outputs. Accepts common model quirks
// (markdown fences, prose around the JSON block, trailing commas) and
// returns a parsed object — or throws.
const safeJsonParse = (rawText) => {
  const input = rawText || "";

  // 1) Strip markdown fences if present
  let cleanedText = input
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  // 2) If the model returned extra text, extract the first {...} block
  const firstBrace = cleanedText.indexOf("{");
  if (firstBrace > 0) cleanedText = cleanedText.slice(firstBrace);
  if (firstBrace === -1) {
    const firstBracket = cleanedText.indexOf("[");
    if (firstBracket > 0) cleanedText = cleanedText.slice(firstBracket);
  }

  // 3) Balance a truncated outer brace (cut-off responses)
  const lastBrace = cleanedText.lastIndexOf("}");
  if (lastBrace === -1) {
    const lastBracket = cleanedText.lastIndexOf("]");
    if (lastBracket !== -1) cleanedText = cleanedText.slice(0, lastBracket + 1);
  } else {
    cleanedText = cleanedText.slice(0, lastBrace + 1);
  }

  // 4) Remove trailing commas before } or ] (common LLM JSON issue)
  cleanedText = cleanedText.replace(/,\s*([}\]])/g, "$1");

  return JSON.parse(cleanedText);
};

// Cheap guard for untrusted text going into a prompt.
const truncateText = (text, maxChars = 28000) => {
  const s = String(text || "");
  if (s.length <= maxChars) return s;
  return `${s.slice(0, maxChars)}\n[...truncated at ${maxChars} characters...]`;
};

const asStringArray = (value, { max = 60, maxLen = 300 } = {}) => {
  if (!Array.isArray(value)) return [];
  return value
    .map((v) => (typeof v === "string" ? v : v && typeof v.name === "string" ? v.name : ""))
    .map((v) => v.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, max);
};

const asNumber = (value, min, max, fallback = min) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
};

module.exports = { safeJsonParse, truncateText, asStringArray, asNumber };
