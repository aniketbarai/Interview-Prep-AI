// ======================== BREVO (Sendinblue) EMAIL SERVICE ========================
// The Brevo SDK is loaded lazily so a missing dependency can never crash the API
// server. Emails are fire-and-forget: if the SDK or BREVO_API_KEY is unavailable
// we log a warning and skip sending instead of throwing.

let api = null;
let sdkUnavailable = false;

const getMailApi = () => {
  if (api) return api;
  if (sdkUnavailable) return null;

  if (!process.env.BREVO_API_KEY) {
    console.warn("BREVO_API_KEY is not set — email sending is disabled.");
    sdkUnavailable = true;
    return null;
  }

  try {
    // eslint-disable-next-line global-require
    const SibApiV3Sdk = require("sib-api-v3-sdk");
    const client = SibApiV3Sdk.ApiClient.instance;
    client.authentications["api-key"].apiKey = process.env.BREVO_API_KEY;
    api = new SibApiV3Sdk.TransactionalEmailsApi();
    return api;
  } catch (err) {
    console.warn(
      "sib-api-v3-sdk is not installed — email sending is disabled.",
      err?.message || err
    );
    sdkUnavailable = true;
    return null;
  }
};

// User-controlled values (name, email) must be escaped before HTML interpolation.
const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// ========================
// COMMON EMAIL STYLES
// ========================
const baseTemplate = (content) => `
  <div style="font-family:Arial;background:#f4f6f8;padding:30px;">
    <div style="max-width:600px;margin:auto;background:white;padding:25px;border-radius:10px;box-shadow:0 4px 12px rgba(0,0,0,0.1);">

      <div style="text-align:center;margin-bottom:20px;">
        <h2 style="color:#4f46e5;">Interview Prep AI 🚀</h2>
      </div>

      ${content}

      <hr style="margin:20px 0;" />

      <p style="font-size:12px;color:#888;text-align:center;">
        © ${new Date().getFullYear()} Interview Prep AI. All rights reserved.
      </p>

    </div>
  </div>
`;

// ========================
// WELCOME EMAIL
// ========================
const sendWelcomeEmail = async (email, name) => {
  const mailApi = getMailApi();
  if (!mailApi) {
    console.warn("Welcome email skipped (email service unavailable):", email);
    return null;
  }

  try {
    const html = baseTemplate(`
      <h2 style="color:#111;">Welcome, ${escapeHtml(name)}</h2>

      <p style="color:#555;">
        Your account has been created successfully. You are now ready to start your
        <b>AI-powered interview preparation journey</b>.
      </p>

      <ul style="color:#444;">
        <li>🎯 AI Interview Practice</li>
        <li>📄 Resume Review</li>
        <li>🧠 Concept Learning</li>
        <li>💼 Career Guidance</li>
      </ul>

      <div style="text-align:center;margin-top:25px;">
        <a href="${process.env.FRONTEND_URL || "#"}"
           style="background:#4f46e5;color:white;padding:12px 20px;
           text-decoration:none;border-radius:6px;display:inline-block;">
          Start Practicing 🚀
        </a>
      </div>
    `);

    const res = await mailApi.sendTransacEmail({
      sender: {
        email: process.env.ADMIN_EMAIL,
        name: "Interview Prep AI",
      },
      to: [{ email }],
      subject: "Welcome to Interview Prep AI 🚀",
      htmlContent: html,
    });

    console.log("Welcome email sent:", res.messageId);
    return res;
  } catch (err) {
    console.error("Welcome email error:", err?.response?.body || err.message);
    throw err;
  }
};

// ========================
// ADMIN NOTIFICATION EMAIL
// ========================
const notifyAdmin = async (email, name, type = "REGISTER") => {
  const mailApi = getMailApi();
  if (!mailApi) {
    console.warn("Admin notification skipped (email service unavailable):", email);
    return null;
  }

  try {
    const html = baseTemplate(`
      <h2 style="color:#111;">Admin Alert ⚡</h2>

      <p style="color:#555;">
        A new user activity was detected in Interview Prep AI system.
      </p>

      <div style="background:#f9fafb;padding:15px;border-radius:8px;">
        <p><b>Type:</b> ${escapeHtml(type)}</p>
        <p><b>Name:</b> ${escapeHtml(name)}</p>
        <p><b>Email:</b> ${escapeHtml(email)}</p>
        <p><b>Time:</b> ${new Date().toLocaleString()}</p>
      </div>

      <p style="margin-top:15px;color:#666;">
        You can monitor all users from your DB.
      </p>
    `);

    const res = await mailApi.sendTransacEmail({
      sender: {
        email: process.env.ADMIN_EMAIL,
        name: "Interview Prep AI System",
      },
      to: [{ email: process.env.ADMIN_EMAIL }],
      subject: `New User ${type} - Interview Prep AI`,
      htmlContent: html,
    });

    console.log("Admin email sent:", res.messageId);
    return res;
  } catch (err) {
    console.error("Admin email error:", err?.response?.body || err.message);
    throw err;
  }
};

module.exports = {
  sendWelcomeEmail,
  notifyAdmin,
};
