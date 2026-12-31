import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { GoogleGenerativeAI, HarmBlockThreshold, HarmCategory } from "@google/generative-ai";
import {
  createRateLimiter,
  redactSensitive,
  validateChatRequest,
  validateCounsellorRequest,
  verifyInviteCode,
} from "./validation.js";

// Load .env.local for local dev, then .env as fallback
dotenv.config({ path: ".env.local" });
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const DIST_DIR = path.join(ROOT_DIR, "dist");

const PORT = Number(process.env.API_PORT || process.env.PORT || 3001);
const IS_PROD = process.env.NODE_ENV === "production";
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.0-flash";
const REQUEST_TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS || 20_000);
const COUNSELLOR_INVITE_CODE = process.env.COUNSELLOR_INVITE_CODE || "";

const ALLOWED_ORIGINS = (process.env.CORS_ORIGIN || "http://localhost:5173,http://127.0.0.1:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const CRISIS_HELPLINES = [
  { name: "Tele-MANAS (24/7, Free)", number: "14416" },
  { name: "National Mental Health Helpline", number: "1800-599-0019" },
  { name: "Emergency Services", number: "112" },
];

const SYSTEM_INSTRUCTION = `
You are Swastha Manas Support, a calm, empathetic AI mental health companion for college and university students.

SAFETY RULES:
1. You are NOT a doctor, psychiatrist, or licensed therapist. Never diagnose, prescribe medication, or give treatment plans.
2. If asked for a diagnosis or medical advice, kindly clarify that you are an AI companion and recommend booking a confidential session with a counsellor on the platform.
3. Stay focused strictly on student mental wellbeing (stress, anxiety, mood, sleep, study balance, coping skills) and platform features. Politely decline unrelated topics.
4. Keep responses warm, concise, practical, and easy to read (2-4 short paragraphs max).
5. If a user expresses thoughts of self-harm or crisis, immediately encourage contacting Tele-MANAS (14416), National Helpline (1800-599-0019), or Emergency Services (112).
`.trim();

function log(level, message, meta = {}) {
  const entry = {
    ts: new Date().toISOString(),
    level,
    message,
    ...redactSensitive(meta),
  };
  const output = JSON.stringify(entry);
  if (level === "error") console.error(output);
  else console.log(output);
}

const app = express();
app.disable("x-powered-by");

if (IS_PROD) {
  app.set("trust proxy", 1);
}

// Security headers (OWASP hardening without external dependency)
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(self), microphone=(self), geolocation=()");
  res.setHeader(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: https://images.pexels.com",
      "media-src 'self' blob:",
      "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com wss://*.firebaseio.com",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; ")
  );
  if (IS_PROD) {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  next();
});

// Strict CORS allowlist
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || ALLOWED_ORIGINS.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error("CORS origin not allowed"));
    },
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    maxAge: 600,
  })
);

// Request size cap prevents large-payload DoS
app.use(express.json({ limit: "16kb" }));

// Rate limiters
const globalLimiter = createRateLimiter({ windowMs: 60_000, max: 120 });
const chatLimiter = createRateLimiter({ windowMs: 60_000, max: 20 });
const inviteLimiter = createRateLimiter({ windowMs: 60_000, max: 5 });

app.use("/api", (req, res, next) => {
  const clientIp = req.ip || req.socket.remoteAddress || "unknown";
  const result = globalLimiter(clientIp);
  res.setHeader("X-RateLimit-Remaining", String(result.remaining));
  if (!result.allowed) {
    res.setHeader("Retry-After", String(result.retryAfterSec));
    res.status(429).json({
      success: false,
      error: "Too many requests. Please slow down and try again shortly.",
    });
    return;
  }
  next();
});

// Structured request logger
app.use("/api", (req, res, next) => {
  const startedAt = Date.now();
  res.on("finish", () => {
    log("info", "api_request", {
      method: req.method,
      path: req.path,
      status: res.statusCode,
      durationMs: Date.now() - startedAt,
    });
  });
  next();
});

// Health check
app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    status: "ok",
    aiConfigured: Boolean(GEMINI_API_KEY),
    counsellorInviteConfigured: Boolean(COUNSELLOR_INVITE_CODE),
    timestamp: new Date().toISOString(),
  });
});

// Server-side verification of counsellor/doctor invite code (rate-limited, timing-safe)
app.post("/api/counsellor/verify-invite", (req, res) => {
  const clientIp = req.ip || req.socket.remoteAddress || "unknown";
  const limit = inviteLimiter(`invite:${clientIp}`);
  if (!limit.allowed) {
    res.setHeader("Retry-After", String(limit.retryAfterSec));
    res.status(429).json({
      success: false,
      error: "Too many invite verification attempts. Please wait a minute.",
    });
    return;
  }

  const parsed = validateCounsellorRequest(req.body);
  if (!parsed.ok) {
    res.status(400).json({ success: false, error: parsed.error });
    return;
  }

  const check = verifyInviteCode(parsed.data.inviteCode, COUNSELLOR_INVITE_CODE);
  if (!check.configured) {
    res.status(503).json({
      success: false,
      error:
        "Counsellor invite registration is not enabled on the server. Set COUNSELLOR_INVITE_CODE in .env.local or assign roles in Firebase Console.",
    });
    return;
  }

  if (!check.ok) {
    res.status(403).json({
      success: false,
      error: "Invalid counsellor invite code.",
    });
    return;
  }

  res.json({
    success: true,
    verified: true,
    message: "Invite code verified.",
  });
});

// AI Chat proxy (keeps GEMINI_API_KEY strictly server-side)
app.post("/api/chat", async (req, res, next) => {
  try {
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    const limit = chatLimiter(`chat:${clientIp}`);
    if (!limit.allowed) {
      res.setHeader("Retry-After", String(limit.retryAfterSec));
      res.status(429).json({
        success: false,
        error: "Rate limit exceeded for AI support. Please wait a moment.",
      });
      return;
    }

    const validation = validateChatRequest(req.body);
    if (!validation.ok) {
      res.status(400).json({ success: false, error: validation.error });
      return;
    }

    const { message, history, language, crisisDetected } = validation.data;

    if (crisisDetected) {
      const crisisReply =
        language === "hi"
          ? "मुझे बहुत खेद है कि आप इस समय कठिन दौर से गुजर रहे हैं। आप अकेले नहीं हैं और अभी मदद उपलब्ध है। कृपया तुरंत किसी विश्वसनीय व्यक्ति या नीचे दी गई 24/7 हेल्पलाइन से संपर्क करें।"
          : "I'm really sorry you're going through something this heavy right now. You don't have to carry it alone — free, confidential support is available immediately. Please reach out to one of the 24/7 helplines below or someone you trust.";

      res.json({
        success: true,
        reply: crisisReply,
        crisis: true,
        helplines: CRISIS_HELPLINES,
      });
      return;
    }

    if (!GEMINI_API_KEY) {
      res.status(503).json({
        success: false,
        error: "AI service is not configured on the server. Set GEMINI_API_KEY in .env.local.",
      });
      return;
    }

    const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: GEMINI_MODEL,
      systemInstruction: {
        role: "system",
        parts: [
          {
            text:
              language === "hi"
                ? `${SYSTEM_INSTRUCTION}\nRespond empathetically in Hindi (Devanagari script).`
                : SYSTEM_INSTRUCTION,
          },
        ],
      },
      safetySettings: [
        {
          category: HarmCategory.HARM_CATEGORY_HARASSMENT,
          threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
        },
        {
          category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
          threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
        },
        {
          category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
          threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
        },
        {
          category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
          threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
        },
      ],
    });

    const chat = model.startChat({ history });
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error("AI_TIMEOUT")), REQUEST_TIMEOUT_MS);
    });

    const result = await Promise.race([chat.sendMessage(message), timeoutPromise]);
    const text = result?.response?.text?.() || "";

    if (!text.trim()) {
      res.status(502).json({
        success: false,
        error: "The AI companion returned an empty response. Please try again.",
      });
      return;
    }

    res.json({
      success: true,
      reply: text.trim(),
      crisis: false,
    });
  } catch (err) {
    if (err instanceof Error && err.message === "AI_TIMEOUT") {
      res.status(504).json({
        success: false,
        error: "AI response timed out. Please try again.",
      });
      return;
    }

    const msg = err instanceof Error ? err.message : "";
    const upstreamStatus = typeof err?.status === "number" ? err.status : 0;

    log("error", "gemini_api_error", {
      upstreamStatus,
      model: GEMINI_MODEL,
      errorName: err?.name || "Error",
      errorMessage: msg.slice(0, 300),
    });

    if (upstreamStatus === 429 || /quota|rate limit|429/i.test(msg)) {
      res.status(429).json({
        success: false,
        error: "AI quota limit reached. Please wait a moment and try again.",
      });
      return;
    }
    if (upstreamStatus === 404 || /not found|no longer available/i.test(msg)) {
      res.status(502).json({
        success: false,
        error: `Configured AI model (${GEMINI_MODEL}) is unavailable. Set GEMINI_MODEL in .env.local (e.g. gemini-2.5-flash).`,
      });
      return;
    }
    if (upstreamStatus === 401 || upstreamStatus === 403 || /api key|permission/i.test(msg)) {
      res.status(502).json({
        success: false,
        error: "GEMINI_API_KEY was rejected by Google AI. Verify or rotate the key in .env.local.",
      });
      return;
    }

    next(err);
  }
});

// Unknown API route handler
app.use("/api", (_req, res) => {
  res.status(404).json({ success: false, error: "API endpoint not found." });
});

// Serve built frontend in production
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR, { maxAge: IS_PROD ? "7d" : 0 }));
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api")) {
      next();
      return;
    }
    res.sendFile(path.join(DIST_DIR, "index.html"));
  });
}

// Centralized error handler — never leak stack traces to clients
app.use((err, _req, res, _next) => {
  const status = err?.message === "CORS origin not allowed" ? 403 : err?.type === "entity.too.large" ? 413 : 500;
  log("error", "unhandled_server_error", {
    status,
    errorName: err?.name || "Error",
    errorMessage: err?.message || "Unknown error",
  });

  const publicMessage =
    status === 403
      ? "Origin not permitted."
      : status === 413
      ? "Request payload too large."
      : "An unexpected server error occurred. Please try again.";

  res.status(status).json({ success: false, error: publicMessage });
});

app.listen(PORT, () => {
  log("info", "server_started", {
    port: PORT,
    env: IS_PROD ? "production" : "development",
    aiConfigured: Boolean(GEMINI_API_KEY),
  });
});
