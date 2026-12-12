// Deterministic resume parser for the Career Intelligence guided flow.
//
// Everything here is rule-based and unit-tested — no AI, no network. The AI
// layer may ENRICH this output later, but it can never invent facts that are
// not in the resume: contact details, dates, years of experience, skills and
// ATS findings all come from this file.
//
// Design rules:
//   - never throw on odd input (return empty arrays / nulls),
//   - a skill mention is evidence of *exposure*, never of mastery,
//   - every derived number reports how it was derived (see `evidence`).

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

// ---------------------------------------------------------------------------
// Skill taxonomy (name → category + aliases). Aliases are matched with word
// boundaries so "R" never matches "React" and "Go" never matches "Google".
// ---------------------------------------------------------------------------
const SKILL_TAXONOMY = [
  // Languages
  { name: "JavaScript", category: "Programming Languages", aliases: ["javascript", "js (?!on)", "es6", "ecmascript"] },
  { name: "TypeScript", category: "Programming Languages", aliases: ["typescript"] },
  { name: "Python", category: "Programming Languages", aliases: ["python"] },
  { name: "Java", category: "Programming Languages", aliases: ["java(?!script)"] },
  { name: "C++", category: "Programming Languages", aliases: ["c\\+\\+", "cpp"] },
  { name: "C#", category: "Programming Languages", aliases: ["c#", "csharp", "c sharp"] },
  { name: "C", category: "Programming Languages", aliases: ["\\bc\\b(?!\\+\\+|#)"] },
  { name: "Go", category: "Programming Languages", aliases: ["golang", "\\bgo\\b"] },
  { name: "Rust", category: "Programming Languages", aliases: ["rust"] },
  { name: "Ruby", category: "Programming Languages", aliases: ["ruby"] },
  { name: "PHP", category: "Programming Languages", aliases: ["php"] },
  { name: "Kotlin", category: "Programming Languages", aliases: ["kotlin"] },
  { name: "Swift", category: "Programming Languages", aliases: ["swift(?:ui)?"] },
  { name: "Scala", category: "Programming Languages", aliases: ["scala"] },
  { name: "R", category: "Programming Languages", aliases: ["\\br\\b(?!eact)"] },
  { name: "SQL", category: "Databases", aliases: ["\\bsql\\b"] },
  { name: "Bash", category: "Programming Languages", aliases: ["bash", "shell script", "shell scripting"] },
  { name: "Dart", category: "Programming Languages", aliases: ["dart"] },
  { name: "MATLAB", category: "Programming Languages", aliases: ["matlab"] },
  { name: "Solidity", category: "Programming Languages", aliases: ["solidity"] },

  // Frontend
  { name: "React", category: "Frontend Development", aliases: ["react(?:js|\\.js)?"] },
  { name: "Next.js", category: "Frontend Development", aliases: ["next\\.?js", "nextjs"] },
  { name: "Angular", category: "Frontend Development", aliases: ["angular(?:js)?"] },
  { name: "Vue.js", category: "Frontend Development", aliases: ["vue(?:\\.js|js)?"] },
  { name: "Svelte", category: "Frontend Development", aliases: ["svelte(?:kit)?"] },
  { name: "Redux", category: "Frontend Development", aliases: ["redux(?: toolkit)?"] },
  { name: "HTML", category: "Frontend Development", aliases: ["html5?", "\\bhtml\\b"] },
  { name: "CSS", category: "Frontend Development", aliases: ["css3?", "\\bcss\\b"] },
  { name: "Tailwind CSS", category: "Frontend Development", aliases: ["tailwind(?: css)?"] },
  { name: "Bootstrap", category: "Frontend Development", aliases: ["bootstrap"] },
  { name: "Sass", category: "Frontend Development", aliases: ["sass", "scss"] },
  { name: "Material UI", category: "Frontend Development", aliases: ["material ui", "mui", "material-ui"] },
  { name: "React Native", category: "Mobile Development", aliases: ["react native"] },
  { name: "Flutter", category: "Mobile Development", aliases: ["flutter"] },
  { name: "Android", category: "Mobile Development", aliases: ["android"] },
  { name: "iOS", category: "Mobile Development", aliases: ["\\bios\\b", "swiftui"] },
  { name: "Webpack", category: "Frontend Development", aliases: ["webpack", "vite", "rollup"] },
  { name: "Accessibility", category: "Frontend Development", aliases: ["accessibility", "a11y", "wcag"] },

  // Backend
  { name: "Node.js", category: "Backend Development", aliases: ["node(?:\\.js|js)?", "nodejs"] },
  { name: "Express.js", category: "Backend Development", aliases: ["express(?:\\.js|js)?"] },
  { name: "NestJS", category: "Backend Development", aliases: ["nestjs"] },
  { name: "Django", category: "Backend Development", aliases: ["django"] },
  { name: "Flask", category: "Backend Development", aliases: ["flask"] },
  { name: "FastAPI", category: "Backend Development", aliases: ["fastapi"] },
  { name: "Spring Boot", category: "Backend Development", aliases: ["spring boot", "spring(?: mvc)?"] },
  { name: ".NET", category: "Backend Development", aliases: ["\\.net(?: core)?", "dotnet", "asp\\.net"] },
  { name: "Ruby on Rails", category: "Backend Development", aliases: ["ruby on rails", "rails"] },
  { name: "GraphQL", category: "Backend Development", aliases: ["graphql", "apollo"] },
  { name: "REST APIs", category: "Backend Development", aliases: ["rest(?:ful)? api", "restful", "\\brest\\b"] },
  { name: "gRPC", category: "Backend Development", aliases: ["grpc"] },
  { name: "Microservices", category: "Backend Development", aliases: ["microservice"] },
  { name: "WebSockets", category: "Backend Development", aliases: ["websocket", "socket\\.io"] },
  { name: "Kafka", category: "Backend Development", aliases: ["kafka"] },
  { name: "RabbitMQ", category: "Backend Development", aliases: ["rabbitmq"] },
  { name: "Celery", category: "Backend Development", aliases: ["celery", "bullmq", "sidekiq"] },
  { name: "System Design", category: "Computer Science Fundamentals", aliases: ["system design", "distributed system", "high availability", "scalab"] },

  // Databases
  { name: "MongoDB", category: "Databases", aliases: ["mongo(?:db|ose)?"] },
  { name: "PostgreSQL", category: "Databases", aliases: ["postgres(?:ql)?", "psql"] },
  { name: "MySQL", category: "Databases", aliases: ["mysql", "mariadb"] },
  { name: "SQLite", category: "Databases", aliases: ["sqlite"] },
  { name: "Redis", category: "Databases", aliases: ["redis"] },
  { name: "Elasticsearch", category: "Databases", aliases: ["elastic ?search", "opensearch"] },
  { name: "DynamoDB", category: "Databases", aliases: ["dynamodb"] },
  { name: "Cassandra", category: "Databases", aliases: ["cassandra"] },
  { name: "Oracle", category: "Databases", aliases: ["oracle db", "\\boracle\\b"] },
  { name: "Firebase", category: "Databases", aliases: ["firebase", "firestore"] },
  { name: "Supabase", category: "Databases", aliases: ["supabase"] },
  { name: "Snowflake", category: "Databases", aliases: ["snowflake", "bigquery", "redshift"] },

  // Cloud / DevOps
  { name: "AWS", category: "Cloud and DevOps", aliases: ["aws", "amazon web services", "ec2", "lambda", "s3"] },
  { name: "Azure", category: "Cloud and DevOps", aliases: ["azure"] },
  { name: "GCP", category: "Cloud and DevOps", aliases: ["gcp", "google cloud"] },
  { name: "Docker", category: "Cloud and DevOps", aliases: ["docker"] },
  { name: "Kubernetes", category: "Cloud and DevOps", aliases: ["kubernetes", "k8s", "eks", "gke"] },
  { name: "Terraform", category: "Cloud and DevOps", aliases: ["terraform"] },
  { name: "CI/CD", category: "Cloud and DevOps", aliases: ["ci/cd", "ci-cd", "jenkins", "github actions", "gitlab ci", "circleci"] },
  { name: "Linux", category: "Cloud and DevOps", aliases: ["linux", "ubuntu", "unix"] },
  { name: "Nginx", category: "Cloud and DevOps", aliases: ["nginx", "apache"] },
  { name: "Prometheus", category: "Cloud and DevOps", aliases: ["prometheus", "grafana", "datadog", "observability"] },
  { name: "Serverless", category: "Cloud and DevOps", aliases: ["serverless", "cloud functions"] },
  { name: "Vercel", category: "Cloud and DevOps", aliases: ["vercel", "netlify", "heroku", "render\\.com"] },

  // Data / AI
  { name: "Pandas", category: "Data and Analytics", aliases: ["pandas"] },
  { name: "NumPy", category: "Data and Analytics", aliases: ["numpy"] },
  { name: "Data Visualization", category: "Data and Analytics", aliases: ["matplotlib", "seaborn", "plotly", "tableau", "power bi", "looker"] },
  { name: "Machine Learning", category: "Data and Analytics", aliases: ["machine learning", "\\bml\\b", "scikit-?learn", "xgboost", "random forest"] },
  { name: "Deep Learning", category: "Data and Analytics", aliases: ["deep learning", "tensorflow", "pytorch", "keras", "neural network"] },
  { name: "NLP", category: "Data and Analytics", aliases: ["nlp", "natural language processing", "llm", "transformer", "langchain", "rag"] },
  { name: "Computer Vision", category: "Data and Analytics", aliases: ["computer vision", "opencv", "yolo"] },
  { name: "Data Engineering", category: "Data and Analytics", aliases: ["etl", "airflow", "dbt", "data pipeline", "spark", "hadoop"] },
  { name: "Statistics", category: "Data and Analytics", aliases: ["statistic", "a/b test", "hypothesis test", "regression"] },
  { name: "Excel", category: "Data and Analytics", aliases: ["excel", "google sheets", "vlookup"] },
  { name: "Power BI", category: "Data and Analytics", aliases: ["power bi", "tableau"] },

  // CS fundamentals
  { name: "Data Structures", category: "Data Structures and Algorithms", aliases: ["data structure", "linked list", "binary tree", "heap", "hash map", "hashtable", "trie", "graph"] },
  { name: "Algorithms", category: "Data Structures and Algorithms", aliases: ["algorithm", "dynamic programming", "recursion", "time complexity", "big o"] },
  { name: "Competitive Programming", category: "Data Structures and Algorithms", aliases: ["competitive programming", "codeforces", "leetcode", "hackerrank", "codechef"] },
  { name: "Operating Systems", category: "Computer Science Fundamentals", aliases: ["operating system", "\\bos\\b", "thread", "process", "deadlock"] },
  { name: "DBMS", category: "Computer Science Fundamentals", aliases: ["dbms", "normalization", "indexing", "query optimization", "acid"] },
  { name: "Networking", category: "Computer Science Fundamentals", aliases: ["networking", "tcp", "http/2", "dns", "load balancer"] },
  { name: "OOP", category: "Computer Science Fundamentals", aliases: ["oop", "object oriented", "object-oriented"] },
  { name: "Design Patterns", category: "Computer Science Fundamentals", aliases: ["design pattern", "solid principle", "singleton", "factory pattern"] },

  // Testing / tools
  { name: "Git", category: "Tools and Technologies", aliases: ["git(?:hub|lab)?", "version control"] },
  { name: "Unit Testing", category: "Tools and Technologies", aliases: ["unit test", "jest", "pytest", "junit", "mocha", "vitest", "tdd"] },
  { name: "E2E Testing", category: "Tools and Technologies", aliases: ["cypress", "playwright", "selenium", "end-to-end test"] },
  { name: "Postman", category: "Tools and Technologies", aliases: ["postman", "swagger", "openapi"] },
  { name: "Jira", category: "Tools and Technologies", aliases: ["jira", "confluence", "agile", "scrum", "kanban"] },
  { name: "Figma", category: "Tools and Technologies", aliases: ["figma", "adobe xd", "sketch"] },
  { name: "Linux Shell", category: "Tools and Technologies", aliases: ["vim", "tmux", "cron"] },
  { name: "Performance Optimization", category: "Tools and Technologies", aliases: ["performance optimi", "lighthouse", "caching", "memory leak", "profiling"] },
  { name: "Security", category: "Tools and Technologies", aliases: ["oauth", "jwt", "encryption", "owasp", "penetration test", "xss", "csrf"] },

  // Product / soft
  { name: "Product Management", category: "Communication and Soft Skills", aliases: ["product management", "roadmap priorit", "prd", "user story"] },
  { name: "Analytics", category: "Data and Analytics", aliases: ["google analytics", "mixpanel", "amplitude", "funnel analysis", "retention analysis"] },
  { name: "Stakeholder Management", category: "Communication and Soft Skills", aliases: ["stakeholder"] },
  { name: "Mentoring", category: "Communication and Soft Skills", aliases: ["mentor", "onboard", "code review"] },
  { name: "Communication", category: "Communication and Soft Skills", aliases: ["communication", "presentation", "public speaking", "technical writing"] },
  { name: "Leadership", category: "Communication and Soft Skills", aliases: ["leadership", "team lead", "led a team", "people management"] },
  { name: "Problem Solving", category: "Communication and Soft Skills", aliases: ["problem solving", "problem-solving", "analytical"] },
  { name: "Collaboration", category: "Communication and Soft Skills", aliases: ["collaborat", "cross-functional", "pair programming"] },
];

const SECTION_ALIASES = {
  summary: ["summary", "profile", "objective", "about me", "career objective"],
  skills: ["skills", "technical skills", "core competencies", "technologies", "tech stack", "skill set"],
  experience: ["experience", "work experience", "professional experience", "employment", "internship", "work history"],
  education: ["education", "academics", "academic background", "qualification"],
  projects: ["projects", "personal projects", "academic projects", "selected projects"],
  certifications: ["certification", "certificate", "licenses", "courses"],
  achievements: ["achievements", "awards", "honors", "accomplishments", "extra-curricular", "activities"],
  publications: ["publications", "research", "patents"],
  languages: ["languages known", "languages"],
};

const ACTION_VERBS = [
  "built", "led", "designed", "developed", "implemented", "launched", "migrated", "optimized",
  "improved", "reduced", "increased", "automated", "architected", "delivered", "shipped",
  "scaled", "mentored", "owned", "created", "refactored", "integrated", "deployed", "tested",
  "analyzed", "researched", "collaborated", "managed", "coordinated", "presented",
];

const STOPWORDS = new Set([
  "the", "and", "for", "with", "from", "that", "this", "have", "has", "was", "were", "will",
  "worked", "working", "using", "used", "also", "into", "over", "under", "their", "them", "they",
  "our", "your", "you", "its", "all", "any", "can", "may", "not", "but", "are", "been", "being",
  "which", "who", "whom", "what", "when", "where", "while", "about", "across", "after", "before",
  "more", "most", "some", "such", "than", "then", "there", "these", "those", "through", "very",
  "each", "other", "only", "same", "both", "etc", "via", "per", "job", "role", "company", "team",
  "teams", "project", "projects", "work", "experience", "skills", "year", "years", "month",
  "months", "present", "current", "resume", "curriculum", "vitae", "email", "phone", "linkedin",
  "github", "india", "mumbai", "bangalore", "bengaluru", "delhi", "pune", "hyderabad", "chennai",
]);

const DEGREE_PATTERNS = [
  { regex: /\bph\.?d\b|\bdoctorate\b/i, label: "PhD" },
  { regex: /\bm\.?tech\b|\bmaster of technology\b/i, label: "M.Tech" },
  { regex: /\bmba\b|\bmaster of business administration\b/i, label: "MBA" },
  { regex: /\bmca\b|\bmaster of computer applications\b/i, label: "MCA" },
  { regex: /\bm\.?sc\b|\bmaster of science\b/i, label: "M.Sc" },
  { regex: /\bm\.?c\.?a?\b|\bmaster of arts\b/i, label: "M.A" },
  { regex: /\bb\.?tech\b|\bbachelor of technology\b/i, label: "B.Tech" },
  { regex: /\bb\.?e\b|\bbachelor of engineering\b/i, label: "B.E" },
  { regex: /\bbca\b|\bbachelor of computer applications\b/i, label: "BCA" },
  { regex: /\bb\.?sc\b|\bbachelor of science\b/i, label: "B.Sc" },
  { regex: /\bb\.?com\b|\bbachelor of commerce\b/i, label: "B.Com" },
  { regex: /\bdiploma\b/i, label: "Diploma" },
  { regex: /\b12th\b|\bhigher secondary\b|\bhsc\b/i, label: "Higher Secondary" },
];

const CERT_PATTERNS = [
  { regex: /aws certified[^,\n]*/i, label: null },
  { regex: /azure (?:fundamentals|administrator|developer|solutions architect)[^,\n]*/i, label: null },
  { regex: /google cloud (?:certified|professional)[^,\n]*/i, label: null },
  { regex: /(?:certified )?scrum master[^,\n]*/i, label: null },
  { regex: /\bpmp\b|\bcapm\b/i, label: "PMP" },
  { regex: /cisco certified[^,\n]*|\bccna\b/i, label: null },
  { regex: /(?:certified )?kubernetes[^,\n]*|\bckad\b|\bcka\b/i, label: null },
  { regex: /tensorflow (?:developer )?certificate[^,\n]*/i, label: null },
  { regex: /nptel|coursera|udemy|edx|udacity/i, label: null },
];

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------
const MONTHS = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, sept: 8, oct: 9, nov: 10, dec: 11,
};

const normalizeText = (raw) =>
  String(typeof raw === "string" || typeof raw === "number" ? raw : "")
    .replace(/\r\n?/g, "\n")
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

const lines = (text) => normalizeText(text).split("\n").map((l) => l.trim());

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Match a taxonomy alias on word boundaries.
//
// Uses lookbehind/lookahead instead of consuming the surrounding characters.
// The older "(^|...)(alias)(...|$)" form silently failed whenever the match was
// followed by a space that was itself followed by more text ("python is fast" →
// no match, because the trailing " " had already been consumed by the previous
// iteration). Lookarounds do not consume, so consecutive aliases all match.
//
//   - the char before must not be a word char, "+", "#" or "."  (so ".NET" and
//     "Node.js" keep working while "xpython" and "google"→"go" do not)
//   - the char after must not be a word char, "+" or "#", which lets the far
//     more common end-of-sentence form "Kubernetes." match.
const aliasRegex = (alias) =>
  new RegExp(`(?<![a-z0-9+#.])(${alias})(?![a-z0-9+#])`, "gi");

const countMatches = (text, alias) => {
  if (!text) return 0;
  const matches = String(text).match(aliasRegex(alias));
  return matches ? matches.length : 0;
};

const hasSection = (sectionLines, key) => {
  const names = SECTION_ALIASES[key] || [];
  return sectionLines.some((line) => {
    const clean = line.replace(/[:\-–—•*]+/g, " ").trim().toLowerCase();
    return names.some((n) => clean === n || clean.startsWith(`${n} `) || clean === `${n}S`);
  });
};

// Split the resume into sections. A section starts at a heading-looking line.
const splitSections = (text) => {
  const all = lines(text);
  const headingKeys = Object.values(SECTION_ALIASES).flat();
  const sections = { header: [] };
  let current = "header";

  for (const line of all) {
    const clean = line.replace(/[:\-–—•*]+/g, " ").trim().toLowerCase();
    const isHeading =
      line.length > 0 &&
      line.length <= 48 &&
      headingKeys.some((k) => clean === k || clean === `${k}s` || clean.startsWith(`${k} `)) &&
      !/[.!?]$/.test(line);

    if (isHeading) {
      const key = Object.keys(SECTION_ALIASES).find((k) =>
        SECTION_ALIASES[k].some((a) => clean === a || clean === `${a}s` || clean.startsWith(`${a} `))
      );
      current = key || "other";
      if (!sections[current]) sections[current] = [];
      continue;
    }
    if (!sections[current]) sections[current] = [];
    sections[current].push(line);
  }
  return sections;
};

const parseMonthYear = (token, fallbackYear) => {
  const s = String(token || "").toLowerCase().trim();
  if (!s) return null;
  if (/present|current|now|ongoing/.test(s)) return { year: null, month: null, present: true };

  // "Jan 2021" / "January 2021" / "Jan'21"
  const monthYear = s.match(/([a-z]{3,9})\.?\s*['’]?\s*(\d{2,4})/);
  if (monthYear) {
    const month = MONTHS[monthYear[1].slice(0, 4)] ?? MONTHS[monthYear[1].slice(0, 3)];
    let year = Number(monthYear[2]);
    if (year < 100) year += year > 50 ? 1900 : 2000;
    if (month !== undefined) return { year, month, present: false };
  }
  // "05/2021" or "5-2021"
  const numeric = s.match(/(\d{1,2})[/-](\d{4})/);
  if (numeric) {
    const month = Number(numeric[1]) - 1;
    if (month >= 0 && month <= 11) return { year: Number(numeric[2]), month, present: false };
  }
  // "2021"
  const yearOnly = s.match(/\b(19|20)\d{2}\b/);
  if (yearOnly) return { year: Number(yearOnly[0]), month: 0, present: false };

  if (fallbackYear) return { year: fallbackYear, month: 0, present: false };
  return null;
};

const monthIndex = ({ year, month }) => year * 12 + (month || 0);

// Extract date ranges like "Jan 2020 – Present", "2019 - 2021", "05/2020-06/2021".
const extractDateRanges = (text) => {
  const ranges = [];
  const re =
    /((?:[a-z]{3,9}\.?\s*['’]?\s*\d{2,4})|(?:\d{1,2}[/-]\d{4})|(?:\b(?:19|20)\d{2}\b))(?:\s*(?:-|–|—|to|until)\s*)((?:[a-z]{3,9}\.?\s*['’]?\s*\d{2,4})|(?:\d{1,2}[/-]\d{4})|(?:\b(?:19|20)\d{2}\b)|present|current|now|ongoing)/gi;
  let match;
  while ((match = re.exec(text)) !== null) {
    const start = parseMonthYear(match[1]);
    const end = parseMonthYear(match[2], start?.year);
    if (!start || !end) continue;
    const startIdx = monthIndex(start);
    const endIdx = end.present ? monthIndex(currentMonth()) : monthIndex(end);
    if (!Number.isFinite(startIdx) || !Number.isFinite(endIdx)) continue;
    if (endIdx <= startIdx) continue;
    // Guard against parsing nonsense (e.g. a 40-year single "range").
    if (endIdx - startIdx > 40 * 12) continue;
    ranges.push({ start: startIdx, end: endIdx, raw: match[0].trim() });
  }
  return ranges;
};

const currentMonth = () => {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() };
};

// Union of intervals in months → total professional months (no double counting).
const unionMonths = (ranges) => {
  if (!ranges.length) return 0;
  const sorted = [...ranges].sort((a, b) => a.start - b.start);
  let total = 0;
  let curStart = sorted[0].start;
  let curEnd = sorted[0].end;
  for (const r of sorted.slice(1)) {
    if (r.start <= curEnd) {
      curEnd = Math.max(curEnd, r.end);
    } else {
      total += curEnd - curStart;
      curStart = r.start;
      curEnd = r.end;
    }
  }
  total += curEnd - curStart;
  return total;
};

// ---------------------------------------------------------------------------
// Public parsers
// ---------------------------------------------------------------------------

const extractContact = (text, headerLines) => {
  const emailMatch = text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/);
  // Accept common formats: +91 98765 43210, (022) 1234-5678, +1 415-555-0123.
  const phoneMatch =
    text.match(/\+\d{1,3}[\s-]?\d{3,5}[\s-]?\d{3,5}(?:[\s-]?\d{2,4})?/) ||
    text.match(/\(?\d{3,5}\)?[\s-]\d{3,5}[\s-]?\d{3,5}/);
  // Full URLs plus bare domains such as "linkedin.com/in/name" (very common on resumes).
  const links =
    text.match(
      /https?:\/\/[^\s,;)]+|(?:www\.)[^\s,;)]+|(?:[a-z0-9-]+\.)+(?:com|io|dev|me|net|org|in|co|ai|app|xyz|site|tech)\/[^\s,;)]*/gi
    ) || [];

  const findLink = (re) => links.find((l) => re.test(l)) || "";

  return {
    email: emailMatch ? emailMatch[0].trim() : "",
    phone: phoneMatch ? phoneMatch[0].trim() : "",
    linkedin: findLink(/linkedin\./i),
    github: findLink(/github\./i),
    portfolio: links.find((l) => !/linkedin\.|github\./i.test(l)) || "",
    links: [...new Set(links)].slice(0, 8),
    rawHeader: (headerLines || []).slice(0, 4),
  };
};

// Header lines often pack "Role | email | phone | links" into one line. Split
// on separators and drop contact-ish tokens so name/headline detection is clean.
const cleanHeaderTokens = (headerLines) => {
  const tokens = [];
  for (const line of headerLines.slice(0, 6)) {
    if (!line) continue;
    for (const part of line.split(/\s*[|•·]\s*|\s{3,}|\s*,\s*/)) {
      const t = part.trim();
      if (!t) continue;
      if (/@|https?:|www\.|linkedin|github\.com|\+?\d[\d\s()-]{6,}/i.test(t)) continue;
      tokens.push(t);
    }
  }
  return tokens;
};

const guessName = (headerLines) => {
  for (const line of cleanHeaderTokens(headerLines)) {
    if (!line || line.length > 48) continue;
    if (/@|http|www\.|\d{3,}/.test(line)) continue;
    if (/(resume|curriculum vitae|profile)/i.test(line)) continue;
    const words = line.split(/\s+/).filter(Boolean);
    if (words.length >= 2 && words.length <= 4 && /^[A-Za-z.'’\- ]+$/.test(line)) {
      return line.replace(/\s+/g, " ").trim();
    }
  }
  return "";
};

const guessHeadline = (headerLines, name) => {
  const candidates = cleanHeaderTokens(headerLines).filter(
    (l) => l && l !== name && l.length <= 90 && !/@|http|www\./.test(l) && !/^\d+$/.test(l)
  );
  const roleWords =
    /(engineer|developer|designer|analyst|scientist|manager|consultant|architect|intern|specialist|lead|administrator|programmer|devops|sre|marketer|recruiter|founder)/i;
  const hit = candidates.find((l) => roleWords.test(l));
  if (hit) return hit.replace(/\s+/g, " ").trim();
  return candidates.find((l) => l.split(/\s+/).length <= 6) || "";
};

const extractSkills = (text, sections) => {
  const lower = normalizeText(text).toLowerCase();
  const skillsSection = (sections.skills || []).join("\n").toLowerCase();
  const experienceSection = (sections.experience || []).join("\n").toLowerCase();
  const projectsSection = (sections.projects || []).join("\n").toLowerCase();

  const found = [];
  for (const skill of SKILL_TAXONOMY) {
    let mentions = 0;
    let inSkillsSection = false;
    let inExperience = false;
    let inProjects = false;

    for (const alias of skill.aliases) {
      const total = countMatches(lower, alias);
      if (total) {
        mentions += total;
        if (countMatches(skillsSection, alias)) inSkillsSection = true;
        if (countMatches(experienceSection, alias)) inExperience = true;
        if (countMatches(projectsSection, alias)) inProjects = true;
      }
    }
    if (!mentions) continue;

    // Where the skill appears changes how strong the evidence is:
    // listed in a skills section + used in a job/project = real usage.
    const contexts = [];
    if (inSkillsSection) contexts.push("skills section");
    if (inExperience) contexts.push("work experience");
    if (inProjects) contexts.push("projects");

    found.push({
      name: skill.name,
      category: skill.category,
      mentions,
      contexts,
      inSkillsSection,
      inExperience,
      inProjects,
      // Exposure level is computed later in the analyzer (deterministic bands).
      evidence: `Mentioned ${mentions} time${mentions === 1 ? "" : "s"}${
        contexts.length ? ` in ${contexts.join(" & ")}` : ""
      }.`,
    });
  }

  return found.sort((a, b) => b.mentions - a.mentions);
};

const extractExperience = (sections) => {
  const source = (sections.experience || []).length ? sections.experience : lines((sections.header || []).join("\n"));
  const entries = [];
  const roleWords =
    /(engineer|developer|designer|analyst|scientist|manager|consultant|architect|intern|specialist|lead|administrator|programmer|devops|sre|marketer|recruiter|founder|associate|executive|trainee)/i;
  const dateRe =
    /((?:[a-z]{3,9}\.?\s*['’]?\s*\d{2,4})|(?:\d{1,2}[/-]\d{4})|(?:\b(?:19|20)\d{2}\b))\s*(?:-|–|—|to|until)\s*((?:[a-z]{3,9}\.?\s*['’]?\s*\d{2,4})|(?:\d{1,2}[/-]\d{4})|(?:\b(?:19|20)\d{2}\b)|present|current|now|ongoing)/i;

  for (let i = 0; i < source.length; i++) {
    const line = source[i];
    // Bullet lines describe achievements, they are not role headers.
    if (!line || /^[-•*]/.test(line)) continue;
    const rangeMatch = line.match(dateRe);
    const looksLikeRole = roleWords.test(line) || rangeMatch;
    if (!looksLikeRole) continue;

    // A role line typically contains the title and/or company, the next line
    // often holds a location or date. Look around the matched line.
    const windowLines = [source[i - 1], line, source[i + 1]].filter(Boolean);
    const titleLine = windowLines.find((l) => roleWords.test(l)) || "";
    const dateLine = windowLines.find((l) => dateRe.test(l)) || "";
    const companyLine = windowLines.find(
      (l) => l && l !== titleLine && l !== dateLine && l.length <= 70 && !/^\d/.test(l)
    );

    const titles = titleLine
      .split(/\s*[|•·@,–—]\s*|\s{2,}/)
      .map((s) => s.trim())
      .filter(Boolean);
    const role = titles.find((t) => roleWords.test(t)) || titleLine || "";
    // Company = a non-title, non-date token on the same role line, else a nearby line.
    const inlineCompany = line
      .split(/\s*[|•·@]\s*/)
      .map((t) => t.trim())
      .find((t) => t && t !== role && !dateRe.test(t) && !roleWords.test(t) && t.length <= 70);
    const company = inlineCompany || (companyLine !== role ? companyLine : "");

    // Bullet lines that follow the role header are that role's achievements —
    // they are the strongest evidence of real usage for skill matching.
    const bullets = [];
    for (let j = i + 1; j < source.length; j++) {
      const next = source[j];
      if (!next) continue;
      const isNextRole =
        !/^[-•*]/.test(next) && (roleWords.test(next) || dateRe.test(next));
      if (isNextRole) break;
      if (/^[-•*]/.test(next) || next.length > 40) bullets.push(next.replace(/^[-•*]\s*/, "").trim());
      if (bullets.length >= 8) break;
    }

    entries.push({
      role: String(role).slice(0, 120),
      company: String(company || "").slice(0, 120),
      dates: rangeMatch ? rangeMatch[0].trim() : "",
      rawLine: line.slice(0, 220),
      bullets,
    });
    // Avoid pushing the same line repeatedly for multi-line entries.
    if (entries.length >= 12) break;
  }

  // Deduplicate identical role+dates pairs.
  const seen = new Set();
  return entries.filter((e) => {
    const key = `${e.role}|${e.dates}`.toLowerCase();
    if (!e.role || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const extractEducation = (text, sections) => {
  const block = (sections.education || []).join("\n") || text;
  const found = [];
  for (const degree of DEGREE_PATTERNS) {
    if (degree.regex.test(block) && !found.some((f) => f.degree === degree.label)) {
      const line =
        lines(block).find((l) => degree.regex.test(l)) || "";
      found.push({
        degree: degree.label,
        detail: line.replace(/\s+/g, " ").slice(0, 160),
      });
    }
  }
  const institutionLine = lines(block).find((l) =>
    /(university|college|institute|school|iit|nit|bits|academy)/i.test(l)
  );
  return { degrees: found, institution: institutionLine ? institutionLine.slice(0, 160) : "" };
};

const extractCertifications = (text, sections) => {
  const block = (sections.certifications || []).join("\n");
  const scope = block || text;
  const found = new Set();
  for (const cert of CERT_PATTERNS) {
    const match = scope.match(cert.regex);
    if (match) found.add((cert.label || match[0].replace(/\s+/g, " ")).trim().slice(0, 120));
  }
  // Certifications listed as bullet lines inside a certifications section.
  if (block) {
    for (const line of lines(block)) {
      if (line.length > 6 && line.length <= 120 && /certif|course|training|badge/i.test(line)) {
        found.add(line.replace(/^[-•*]\s*/, "").slice(0, 120));
      }
    }
  }
  return [...found].slice(0, 15);
};

const extractProjects = (sections) => {
  const block = sections.projects || [];
  const projects = [];
  let current = null;
  for (const line of block) {
    if (line.length < 3) continue;
    // Heading-style line: short, no trailing period, not a bullet.
    const isHeading = line.length <= 70 && !/^[-•*]/.test(line) && !/[.]$/.test(line);
    if (isHeading && (!current || current.details.length)) {
      if (current) projects.push(current);
      current = { title: line.slice(0, 120), details: [] };
    } else if (current) {
      current.details.push(line.replace(/^[-•*]\s*/, "").slice(0, 400));
    }
  }
  if (current) projects.push(current);
  return projects
    .filter((p) => p.title)
    .slice(0, 10)
    .map((p) => ({
      title: p.title,
      summary: p.details.join(" ").slice(0, 600),
      quantified: /\d/.test(p.details.join(" ")),
    }));
};

const extractAchievements = (sections) => {
  const block = [
    ...(sections.achievements || []),
    ...(sections.experience || []),
    ...(sections.projects || []),
  ];
  const bullets = block
    .filter((l) => /^[-•*]/.test(l) || l.length > 24)
    .map((l) => l.replace(/^[-•*]\s*/, "").trim())
    .filter((l) => l.length > 18 && /\d|%|led|built|launched|reduced|improved|increased|designed|migrat/i.test(l));

  const quantified = bullets.filter((b) => /\d/.test(b));
  return {
    items: [...new Set(bullets)].slice(0, 12),
    quantified: [...new Set(quantified)].slice(0, 8),
    quantifiedCount: new Set(quantified).size,
  };
};

const extractLanguages = (sections, text) => {
  const block = (sections.languages || []).join(" ") || text;
  const known = ["english", "hindi", "marathi", "tamil", "telugu", "kannada", "bengali", "gujarati",
    "punjabi", "malayalam", "urdu", "spanish", "french", "german", "mandarin", "japanese", "arabic", "portuguese"];
  return known.filter((l) => new RegExp(`\\b${l}\\b`, "i").test(block)).map((l) => l[0].toUpperCase() + l.slice(1));
};

const extractKeywords = (text, skills) => {
  const tokens = normalizeText(text)
    .toLowerCase()
    .replace(/[^a-z0-9+#. ]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !STOPWORDS.has(t) && !/^\d+$/.test(t));
  const counts = new Map();
  for (const t of tokens) counts.set(t, (counts.get(t) || 0) + 1);
  const skillNames = new Set(skills.map((s) => s.name.toLowerCase().split(".")[0]));
  return [...counts.entries()]
    .filter(([t]) => !skillNames.has(t))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([t]) => t);
};

const countActionVerbs = (text) => {
  const lower = normalizeText(text).toLowerCase();
  const used = ACTION_VERBS.filter((v) => new RegExp(`(^|[^a-z])${v}`, "i").test(lower));
  return { used, count: used.length };
};

const detectSeniority = (years, titles) => {
  const titleText = (titles || []).join(" ").toLowerCase();
  if (/principal|staff|architect|head of|director|vp\b/.test(titleText)) return "Principal / leadership";
  if (/lead|manager/.test(titleText)) return "Lead / manager";
  if (years >= 8) return "Senior (8+ years)";
  if (years >= 4) return "Mid-senior (4-8 years)";
  if (years >= 2) return "Mid-level (2-4 years)";
  if (years >= 0.8) return "Junior (1-2 years)";
  if (years > 0) return "Entry (under 1 year)";
  return "Fresher / student";
};

// ATS-style deterministic checks. Each item is explainable and actionable.
const atsChecks = ({ text, parsed, sections, contact, skills, achievements, verbs }) => {
  const checks = [];
  const push = (label, status, detail, weight = 1) =>
    checks.push({ label, status, detail, weight });

  const wordCount = normalizeText(text).split(/\s+/).filter(Boolean).length;

  push(
    "Contact information",
    contact.email ? "pass" : "fail",
    contact.email
      ? `Found ${contact.email}${contact.phone ? " and a phone number" : ""}${contact.linkedin ? " and LinkedIn" : ""}.`
      : "No email address found — recruiters and ATS parsers need at least an email and phone.",
    2
  );

  push(
    "Length and density",
    wordCount >= 250 && wordCount <= 1100 ? "pass" : wordCount < 250 ? "warn" : "warn",
    `${wordCount} words. 1–2 pages (≈350–800 words) parses best for ATS and human reviewers.`,
    1
  );

  const present = Object.keys(sections).filter(
    (k) => k !== "header" && k !== "other" && (sections[k] || []).filter(Boolean).length
  );
  const expected = ["skills", "experience", "education"];
  const missing = expected.filter((k) => !present.includes(k));
  push(
    "Standard section headings",
    missing.length === 0 ? "pass" : missing.length === 1 ? "warn" : "fail",
    missing.length
      ? `Missing recognizable heading(s): ${missing.join(", ")}. ATS software maps sections by heading.`
      : "Skills, experience and education headings were all recognized.",
    2
  );

  push(
    "Quantified impact",
    achievements.quantifiedCount >= 3 ? "pass" : achievements.quantifiedCount >= 1 ? "warn" : "fail",
    achievements.quantifiedCount
      ? `${achievements.quantifiedCount} bullet(s) contain numbers or percentages. 3+ is ideal.`
      : "No measurable outcomes found. Add numbers (%, ₹/$, users, latency, time saved).",
    2
  );

  push(
    "Strong action verbs",
    verbs.count >= 6 ? "pass" : verbs.count >= 3 ? "warn" : "fail",
    verbs.count
      ? `${verbs.count} distinct action verb(s) used: ${verbs.used.slice(0, 6).join(", ")}${verbs.count > 6 ? "…" : ""}.`
      : "Start bullets with verbs like Built, Led, Optimized, Reduced.",
    1
  );

  push(
    "Skills coverage",
    skills.length >= 8 ? "pass" : skills.length >= 4 ? "warn" : "fail",
    `${skills.length} recognized technical/professional skills${
      skills.length ? ` (top: ${skills.slice(0, 5).map((s) => s.name).join(", ")})` : ""
    }.`,
    2
  );

  push(
    "Dates and consistency",
    parsed.yearsFromDates > 0 ? "pass" : "warn",
    parsed.yearsFromDates > 0
      ? `Parsed ${parsed.yearsFromDates} year(s) of dated experience across ${parsed.experience.length} role(s).`
      : "Could not parse date ranges — use “Jan 2021 – Present” format so tenure is machine-readable.",
    1
  );

  push(
    "Links / online presence",
    contact.github || contact.linkedin || contact.portfolio ? "pass" : "warn",
    contact.github || contact.linkedin || contact.portfolio
      ? `Found ${[contact.linkedin && "LinkedIn", contact.github && "GitHub", contact.portfolio && "portfolio"].filter(Boolean).join(", ")}.`
      : "No GitHub/LinkedIn/portfolio link found. Recruiters usually check these.",
    1
  );

  push(
    "Readability of file",
    "pass",
    "Text extraction succeeded — this file is machine-readable (not a scanned image).",
    1
  );

  const totalWeight = checks.reduce((s, c) => s + c.weight, 0);
  const earned = checks.reduce(
    (s, c) => s + c.weight * (c.status === "pass" ? 1 : c.status === "warn" ? 0.55 : 0),
    0
  );
  const score = Math.round((earned / totalWeight) * 100);

  return {
    score,
    checks,
    passed: checks.filter((c) => c.status === "pass").length,
    warnings: checks.filter((c) => c.status === "warn").length,
    failed: checks.filter((c) => c.status === "fail").length,
    actions: checks
      .filter((c) => c.status !== "pass")
      .slice(0, 6)
      .map((c) => `${c.label}: ${c.detail}`),
  };
};

const computeProfileStrength = ({ contact, skills, years, achievements, education, projects, ats, verbs }) => {
  const factors = [
    { label: "Technical breadth", value: clamp(Math.round((skills.length / 14) * 100), 0, 100), weight: 0.2 },
    { label: "Experience depth", value: clamp(Math.round((years / 5) * 100), 0, 100), weight: 0.2 },
    { label: "Quantified impact", value: clamp(Math.round((achievements.quantifiedCount / 4) * 100), 0, 100), weight: 0.2 },
    { label: "ATS hygiene", value: ats.score, weight: 0.15 },
    { label: "Projects / evidence", value: clamp(Math.round((projects.length / 3) * 100), 0, 100), weight: 0.1 },
    { label: "Education", value: education.degrees.length ? 100 : 40, weight: 0.08 },
    { label: "Online presence", value: contact.github || contact.linkedin ? 100 : contact.portfolio ? 60 : 25, weight: 0.07 },
  ];
  const value = Math.round(
    factors.reduce((sum, f) => sum + f.value * f.weight, 0) / factors.reduce((s, f) => s + f.weight, 0)
  );
  return {
    value,
    level: value >= 80 ? "Strong" : value >= 60 ? "Solid" : value >= 40 ? "Developing" : "Early",
    factors,
  };
};

/**
 * Parse a resume into a structured, deterministic profile.
 * @param {string} rawText - resume text extracted from PDF/DOCX or pasted
 * @returns {object} parsed profile
 */
const parseResumeText = (rawText) => {
  const text = normalizeText(rawText);
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  // Fewer than 3 words is never a usable resume.
  if (!text || wordCount < 3 || !/[a-z]/i.test(text)) {
    return {
      empty: true,
      wordCount: 0,
      skills: [],
      categories: [],
      experience: [],
      yearsFromDates: 0,
      yearsClaimed: 0,
      years: 0,
      seniority: "Fresher / student",
      contact: { email: "", phone: "", linkedin: "", github: "", portfolio: "", links: [], rawHeader: [] },
      name: "",
      headline: "",
      education: { degrees: [], institution: "" },
      certifications: [],
      projects: [],
      achievements: { items: [], quantified: [], quantifiedCount: 0 },
      languages: [],
      keywords: [],
      sections: {},
      ats: { score: 0, checks: [], actions: [] },
      profileStrength: { value: 0, level: "Early", factors: [] },
    };
  }

  const sections = splitSections(text);
  const headerLines = (sections.header || []).filter(Boolean);
  const contact = extractContact(text, headerLines);
  const name = guessName(headerLines);
  const headline = guessHeadline(headerLines, name);
  const skills = extractSkills(text, sections);
  const experience = extractExperience(sections);

  // Years: union of dated ranges. If no experience section exists, fall back to
  // the whole document (projects / education dates can still imply tenure).
  const experienceRanges = extractDateRanges((sections.experience || []).join("\n"));
  const allRanges = extractDateRanges(text);
  const months = unionMonths(experienceRanges.length ? experienceRanges : allRanges);
  const yearsFromDates = Math.round((months / 12) * 10) / 10;

  const claimedMatch = text.match(/(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:relevant\s+|professional\s+|hands-on\s+)?experience/i);
  const yearsClaimed = claimedMatch ? Number(claimedMatch[1]) : 0;
  // Trust whichever is higher: dates can under-count (missing months), claims
  // can be aspirational — the larger number is the safer planning basis.
  const years = Math.round(Math.max(yearsFromDates, yearsClaimed) * 10) / 10;

  const education = extractEducation(text, sections);
  const certifications = extractCertifications(text, sections);
  const projects = extractProjects(sections);
  const achievements = extractAchievements(sections);
  const languages = extractLanguages(sections, text);
  const keywords = extractKeywords(text, skills);
  const verbs = countActionVerbs(text);
  const seniority = detectSeniority(years, [headline, ...experience.map((e) => e.role)]);

  const ats = atsChecks({ text, parsed: { yearsFromDates, experience }, sections, contact, skills, achievements, verbs });
  const profileStrength = computeProfileStrength({
    contact, skills, years, achievements, education, projects, ats, verbs,
  });

  const categories = [...new Set(skills.map((s) => s.category))].map((category) => {
    const items = skills.filter((s) => s.category === category);
    return { name: category, count: items.length, skills: items.map((s) => s.name) };
  });

  return {
    empty: false,
    wordCount: text.split(/\s+/).filter(Boolean).length,
    name,
    headline,
    contact,
    skills,
    categories,
    experience,
    yearsFromDates,
    yearsClaimed,
    years,
    seniority,
    education,
    certifications,
    projects,
    achievements,
    languages,
    keywords,
    actionVerbs: verbs,
    sectionsPresent: Object.keys(sections).filter(
      (k) => k !== "header" && k !== "other" && (sections[k] || []).filter(Boolean).length
    ),
    ats,
    profileStrength,
    parsedAt: new Date(),
  };
};

module.exports = {
  parseResumeText,
  normalizeText,
  splitSections,
  extractDateRanges,
  unionMonths,
  extractSkills,
  extractExperience,
  extractContact,
  detectSeniority,
  atsChecks,
  SKILL_TAXONOMY,
  ACTION_VERBS,
  matchAliasCount: countMatches,
};
