// SSRF-safe outbound URL fetching for JD URL imports and company research.
// Rules enforced here:
//   - http/https only, no credentials in the URL
//   - hostnames like localhost / *.local / metadata endpoints are rejected
//   - every resolved address must be a public address (IPv4 + IPv6 aware)
//   - redirects are followed manually and re-validated (max 3)
//   - response size and time are capped
// Responses are untrusted DATA — callers must never treat fetched content
// as instructions (prompt-injection defense lives in the prompt layer).

const net = require("net");
const dns = require("dns").promises;

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB
const TIMEOUT_MS = 12000;
const MAX_REDIRECTS = 3;

const ipv4ToInt = (ip) => {
  const parts = ip.split(".").map((p) => Number(p));
  if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) {
    return null;
  }
  return ((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3];
};

// Private / reserved IPv4 ranges that must never be reachable.
const PRIVATE_V4 = [
  "0.0.0.0/8",
  "10.0.0.0/8",
  "100.64.0.0/10",
  "127.0.0.0/8",
  "169.254.0.0/16",
  "172.16.0.0/12",
  "192.0.0.0/24",
  "192.168.0.0/16",
  "198.18.0.0/15",
  "224.0.0.0/3",
];

const parseCidr = (cidr) => {
  const [base, bitsStr] = cidr.split("/");
  const bits = Number(bitsStr);
  const baseInt = ipv4ToInt(base);
  return { baseInt, bits };
};

const isPrivateIp = (ip) => {
  if (!ip) return true;
  let addr = ip;

  // IPv4-mapped IPv6 (::ffff:a.b.c.d) → evaluate as IPv4.
  const mapped = addr.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (mapped) addr = mapped[1];
  // IPv4-compatible / dotted form "a.b.c.d" inside brackets already handled by URL parsing.

  if (net.isIPv4(addr)) {
    const int = ipv4ToInt(addr);
    if (int === null) return true;
    return PRIVATE_V4.some((cidr) => {
      const { baseInt, bits } = parseCidr(cidr);
      const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
      return (int & mask) === (baseInt & mask);
    });
  }

  if (net.isIPv6(addr)) {
    const lower = addr.toLowerCase();
    if (lower === "::" || lower === "::1") return true; // loopback/unspecified
    if (lower.startsWith("fc") || lower.startsWith("fd")) return true; // fc00::/7 unique local
    if (/^fe[89ab]/.test(lower)) return true; // fe80::/10 link-local
    if (lower.startsWith("64:ff9b:")) return true; // NAT64 — treat as sensitive
    if (lower.startsWith("2002:")) return false; // 6to4 — public by convention
    // Anything outside 2000::/3 is not global unicast.
    const firstGroup = parseInt(lower.split(":")[0] || "0", 16);
    if (Number.isFinite(firstGroup) && (firstGroup & 0xe000) !== 0x2000) return true;
    return false;
  }

  return true; // unparseable → reject
};

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "0.0.0.0",
  "metadata.google.internal",
  "metadata",
  "instance-data",
]);

const assertSafePublicUrl = (rawUrl) => {
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    throw httpError(400, "Invalid URL");
  }
  if (!["http:", "https:"].includes(url.protocol)) {
    throw httpError(400, "Only http and https URLs are allowed");
  }
  if (url.username || url.password) {
    throw httpError(400, "URLs with embedded credentials are not allowed");
  }
  const hostname = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    hostname.endsWith(".localhost")
  ) {
    throw httpError(400, "This host is not allowed");
  }
  // IP-literal hosts can be checked immediately.
  if (net.isIP(hostname) && isPrivateIp(hostname)) {
    throw httpError(400, "Private or reserved addresses are not allowed");
  }
  return { url: url.toString(), hostname };
};

const resolveAndAssertPublic = async (hostname) => {
  if (net.isIP(hostname)) {
    if (isPrivateIp(hostname)) throw httpError(400, "Private or reserved addresses are not allowed");
    return [hostname];
  }
  let addresses;
  try {
    addresses = await dns.lookup(hostname, { all: true });
  } catch {
    throw httpError(400, `Could not resolve host: ${hostname}`);
  }
  if (!addresses.length) throw httpError(400, `Could not resolve host: ${hostname}`);
  for (const { address } of addresses) {
    if (isPrivateIp(address)) {
      throw httpError(400, "Host resolves to a private or reserved address");
    }
  }
  return addresses.map((a) => a.address);
};

const httpError = (status, message) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

const stripHtml = (html) => {
  const titleMatch = String(html).match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1].trim().replace(/\s+/g, " ") : "";
  const text = String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
  return { title, text };
};

const readCapped = async (res, maxBytes) => {
  const reader = res.body?.getReader?.();
  if (!reader) {
    const buf = Buffer.from(await res.arrayBuffer());
    return buf.slice(0, maxBytes);
  }
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    chunks.push(value);
    if (total >= maxBytes) {
      try {
        await reader.cancel();
      } catch {
        /* ignore */
      }
      break;
    }
  }
  return Buffer.concat(chunks).slice(0, maxBytes);
};

// Fetch a public URL and return { title, text, url, contentType, truncated }.
// PDFs are parsed to text; HTML is stripped to readable text.
const fetchTextFromUrl = async (rawUrl, { maxBytes = MAX_BYTES, timeoutMs = TIMEOUT_MS } = {}) => {
  let current = assertSafePublicUrl(rawUrl);
  await resolveAndAssertPublic(current.hostname);

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let res;
    try {
      res = await fetch(current.url, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": "IntervyoPrep-CareerResearch/1.0",
          Accept: "text/html,application/xhtml+xml,text/plain,application/pdf",
        },
      });
    } catch (e) {
      throw httpError(502, `Could not fetch URL: ${e.name === "AbortError" ? "timed out" : e.message}`);
    } finally {
      clearTimeout(timer);
    }

    if ([301, 302, 303, 307, 308].includes(res.status)) {
      const location = res.headers.get("location");
      if (!location) throw httpError(502, "Redirect without a location header");
      const next = new URL(location, current.url).toString();
      current = assertSafePublicUrl(next); // re-validate every hop
      await resolveAndAssertPublic(current.hostname);
      continue;
    }

    if (!res.ok) throw httpError(502, `URL responded with status ${res.status}`);

    const contentType = (res.headers.get("content-type") || "").toLowerCase();
    if (
      !/text\/|application\/pdf|application\/xhtml|application\/json/.test(contentType) &&
      contentType !== ""
    ) {
      throw httpError(415, `Unsupported content type: ${contentType}`);
    }

    const buffer = await readCapped(res, maxBytes);
    const truncated = buffer.length >= maxBytes;

    if (/application\/pdf/.test(contentType) || buffer.slice(0, 5).toString() === "%PDF-") {
      const pdfParse = require("pdf-parse");
      const data = await pdfParse(buffer);
      return {
        title: (data.info && data.info.Title) || current.url,
        text: (data.text || "").slice(0, 120000),
        url: current.url,
        contentType: "application/pdf",
        truncated,
      };
    }

    const { title, text } = stripHtml(buffer.toString("utf-8"));
    return {
      title: title || current.url,
      text: text.slice(0, 120000),
      url: current.url,
      contentType: contentType || "text/html",
      truncated,
    };
  }

  throw httpError(502, "Too many redirects");
};

module.exports = {
  isPrivateIp,
  assertSafePublicUrl,
  resolveAndAssertPublic,
  fetchTextFromUrl,
  stripHtml,
};
