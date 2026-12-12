// backend code here 
// npm i express bcryptjs cors dotenv jsonwebtoken mongoose 
// multer @google/genai
require("dns").setDefaultResultOrder("ipv4first");
require("dotenv").config();
const express = require("express")
const cors = require("cors")
const path = require("path");
const connectDB = require("./config/db")
const authRoute = require("./routes/authRoutes")
const sessionRoutes = require("./routes/sessionRoutes")
const questionRoutes = require("./routes/questionRoutes");
const careerAssistantRoutes = require("./routes/careerAssistantRoutes");
const careerIntelligenceRoutes = require("./routes/careerIntelligenceRoutes");
const careerFlowRoutes = require("./routes/careerFlowRoutes");
const { protect } = require("./middlewares/authMiddleware");
const { generateInterviewQuestions, generateConceptExplanation } = require("./controllers/aiController");


const app = express();

const requiredEnv = [
  "MONGO_URI",
  "JWT_SECRET",
  "FIREBASE_PROJECT_ID",
  "FIREBASE_CLIENT_EMAIL",
  "FIREBASE_PRIVATE_KEY",
  "OPENROUTER_API_KEY",
  "ADMIN_EMAIL",
];


const missingEnv = requiredEnv.filter((name) => !process.env[name]);
if (missingEnv.length) {
  console.error("Missing required environment variables:", missingEnv.join(", "));
  process.exit(1);
}

// Emails (Brevo) are fire-and-forget: warn instead of crashing when unconfigured.
if (!process.env.BREVO_API_KEY) {
  console.warn("BREVO_API_KEY is not set — welcome/admin emails will be skipped.");
}

// Allowed frontend origins: defaults + any extra origins from FRONTEND_URL (comma-separated).
const defaultOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "https://intervyoprep.vercel.app",
];

const allowedOrigins = new Set(
  [
    ...(process.env.FRONTEND_URL || "").split(",").map((s) => s.trim()).filter(Boolean),
    ...defaultOrigins,
  ]
);

// Allow Vercel deploy-preview URLs (https://*.vercel.app) alongside the list.
const isVercelPreview = (hostname) =>
  hostname === "vercel.app" || hostname.endsWith(".vercel.app");

// Middleware to handle CORS
app.use(
  cors({
    origin: (origin, callback) => {
      // No Origin header: same-origin, curl, or server-to-server — allow.
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      try {
        const { protocol, hostname } = new URL(origin);
        if (protocol === "https:" && isVercelPreview(hostname)) {
          return callback(null, true);
        }
      } catch {
        // invalid origin string — deny below
      }
      console.warn(`CORS origin denied: ${origin}`);
      callback(null, false);
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

connectDB();

// Correlation id + request logging (must be before routes)
app.use((req, res, next) => {
  const correlationId = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  req.correlationId = correlationId;
  res.setHeader("X-Correlation-Id", correlationId);
  console.log(`[${correlationId}] ${req.method} ${req.originalUrl}`);
  next();
});

// Middleware
app.use(express.json({ limit: "2mb" }));

// Routes
app.get('/api/auth/health', (req, res) => {
  res.json({
    ok: true,
    time: new Date().toISOString(),
    env: {
      hasMongoUri: !!process.env.MONGO_URI,
      hasJwtSecret: !!process.env.JWT_SECRET,
      hasFirebaseProjectId: !!process.env.FIREBASE_PROJECT_ID,
      hasFirebaseClientEmail: !!process.env.FIREBASE_CLIENT_EMAIL,
      hasFirebasePrivateKey: !!process.env.FIREBASE_PRIVATE_KEY,
    },
  });
});

app.use("/api/auth", authRoute);
app.use("/api/sessions",sessionRoutes);
app.use("/api/questions",questionRoutes);
app.use("/api/career-assistant", careerAssistantRoutes);
app.use("/api/career-intelligence", careerIntelligenceRoutes);
// Guided 5-step flow (resume → JD → gap → company → preparation).
app.use("/api/career-intelligence/flow", careerFlowRoutes);


app.use("/api/ai/generate-questions",protect, generateInterviewQuestions);
app.use("/api/ai/generate-explanation",protect, generateConceptExplanation);

// Serve uploads folder
app.use("/uploads",express.static(path.join(__dirname,"uploads"),{}))

// Global error handler (production safe)
app.use((err, req, res, next) => {
  const correlationId = req.correlationId || "n/a";
  console.error(`[${correlationId}] Unhandled error:`, err?.message || err, "stack:", err?.stack);

  const status = Number.isInteger(err?.status) ? err.status : 500;

  res.status(status).json({
    message: status === 500 ? "Internal Server Error" : err.message || "Request failed",
  });
});

// start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`))
