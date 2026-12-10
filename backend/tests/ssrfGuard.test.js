// Unit tests — SSRF protection for URL imports / company research.

const test = require("node:test");
const assert = require("node:assert/strict");

const { isPrivateIp, assertSafePublicUrl, stripHtml } = require("../utils/ssrfGuard");

test("private and reserved IPv4 addresses are rejected", () => {
  for (const ip of [
    "127.0.0.1", "127.8.8.8", "10.0.0.5", "172.16.0.1", "172.31.255.255",
    "192.168.1.1", "169.254.169.254", "0.0.0.0", "100.64.0.1", "198.18.0.1",
    "224.0.0.1", "255.255.255.255",
  ]) {
    assert.equal(isPrivateIp(ip), true, `${ip} should be private`);
  }
  for (const ip of ["8.8.8.8", "1.1.1.1", "93.184.216.34", "172.32.0.1", "100.63.0.1"]) {
    assert.equal(isPrivateIp(ip), false, `${ip} should be public`);
  }
});

test("private and reserved IPv6 addresses are rejected", () => {
  for (const ip of ["::1", "::", "fc00::1", "fd12::1", "fe80::1", "::ffff:127.0.0.1", "::ffff:10.0.0.1"]) {
    assert.equal(isPrivateIp(ip), true, `${ip} should be private`);
  }
  assert.equal(isPrivateIp("2606:4700::1111"), false);
});

test("assertSafePublicUrl enforces scheme, credentials and host rules", () => {
  // happy path
  const ok = assertSafePublicUrl("https://example.com/careers");
  assert.equal(ok.hostname, "example.com");

  assert.throws(() => assertSafePublicUrl("file:///etc/passwd"), /http/i);
  assert.throws(() => assertSafePublicUrl("ftp://example.com"), /http/i);
  assert.throws(() => assertSafePublicUrl("not a url"), /Invalid URL/);
  assert.throws(() => assertSafePublicUrl("https://user:pass@example.com"), /credentials/i);
  assert.throws(() => assertSafePublicUrl("http://localhost:5000/x"), /not allowed/i);
  assert.throws(() => assertSafePublicUrl("http://127.0.0.1:5000"), /private|not allowed/i);
  assert.throws(() => assertSafePublicUrl("http://169.254.169.254/latest/meta-data"), /private|not allowed/i);
  assert.throws(() => assertSafePublicUrl("http://0.0.0.0"), /not allowed/i);
  assert.throws(() => assertSafePublicUrl("http://metadata.google.internal"), /not allowed/i);
  assert.throws(() => assertSafePublicUrl("http://foo.internal"), /not allowed/i);
  assert.throws(() => assertSafePublicUrl("http://192.168.0.1/admin"), /private|not allowed/i);
});

test("stripHtml removes scripts and keeps readable text + title", () => {
  const { title, text } = stripHtml(
    "<html><head><title>Acme — Careers</title><script>alert(1)</script></head>" +
      "<body><h1>Join us</h1><p>We build&nbsp;tools &amp; things.</p><style>.x{}</style></body></html>"
  );
  assert.equal(title, "Acme — Careers");
  assert.ok(text.includes("Join us"));
  assert.ok(text.includes("tools & things"));
  assert.ok(!text.includes("alert"));
  assert.ok(!text.includes(".x{}"));
});
