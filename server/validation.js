import crypto from "crypto";

const MAX_MESSAGE_LENGTH = 2000;
const MAX_HISTORY_ITEMS = 20;
const MAX_HISTORY_PART_LENGTH = 2000;

const CRISIS_PATTERNS = [
  /\b(kill myself|end my life|want to die|suicide|suicidal)\b/i,
  /\b(self[- ]?harm|hurt myself|cutting myself)\b/i,
  /(आत्महत्या|मरना चाहता|मरना चाहती|खुद को नुकसान)/i,
];

/**
 * Validates and normalizes POST /api/chat payload.
 */
export function validateChatRequest(body) {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const rawMessage = typeof body.message === "string" ? body.message.trim() : "";
  if (!rawMessage) {
    return { ok: false, error: "Message is required." };
  }
  if (rawMessage.length > MAX_MESSAGE_LENGTH) {
    return {
      ok: false,
      error: `Message must not exceed ${MAX_MESSAGE_LENGTH} characters.`,
    };
  }

  const language = body.language === "hi" ? "hi" : "en";
  const rawHistory = Array.isArray(body.history) ? body.history : [];

  const history = [];
  for (const item of rawHistory.slice(-MAX_HISTORY_ITEMS)) {
    if (!item || typeof item !== "object") continue;
    const role = item.role === "model" ? "model" : item.role === "user" ? "user" : null;
    if (!role) continue;
    const text =
      Array.isArray(item.parts) && typeof item.parts[0]?.text === "string"
        ? item.parts[0].text.trim().slice(0, MAX_HISTORY_PART_LENGTH)
        : "";
    if (!text) continue;
    history.push({ role, parts: [{ text }] });
  }

  // Gemini requires history to start with a user turn, strictly alternate roles,
  // and end with a model turn before chat.sendMessage(userMessage).
  const firstUserIdx = history.findIndex((entry) => entry.role === "user");
  const sliced = firstUserIdx >= 0 ? history.slice(firstUserIdx) : [];

  const normalizedHistory = [];
  for (const entry of sliced) {
    const prev = normalizedHistory[normalizedHistory.length - 1];
    if (prev && prev.role === entry.role) {
      prev.parts[0].text = `${prev.parts[0].text}\n${entry.parts[0].text}`.slice(
        0,
        MAX_HISTORY_PART_LENGTH
      );
    } else {
      normalizedHistory.push({ role: entry.role, parts: [{ text: entry.parts[0].text }] });
    }
  }
  while (
    normalizedHistory.length > 0 &&
    normalizedHistory[normalizedHistory.length - 1].role === "user"
  ) {
    normalizedHistory.pop();
  }

  return {
    ok: true,
    data: {
      message: rawMessage,
      language,
      history: normalizedHistory,
      crisisDetected: CRISIS_PATTERNS.some((pattern) => pattern.test(rawMessage)),
    },
  };
}

/**
 * Creates a lightweight sliding-window in-memory rate limiter.
 */
export function createRateLimiter({ windowMs = 60_000, max = 30 } = {}) {
  const buckets = new Map();

  return function checkLimit(key, now = Date.now()) {
    const windowStart = now - windowMs;
    const existing = buckets.get(key) ?? [];
    const recent = existing.filter((ts) => ts > windowStart);

    if (recent.length >= max) {
      const oldest = recent[0];
      const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
      buckets.set(key, recent);
      return { allowed: false, remaining: 0, retryAfterSec };
    }

    recent.push(now);
    buckets.set(key, recent);

    // Opportunistic cleanup to keep memory bounded
    if (buckets.size > 5000) {
      for (const [k, timestamps] of buckets.entries()) {
        if (!timestamps.some((ts) => ts > windowStart)) {
          buckets.delete(k);
        }
      }
    }

    return { allowed: true, remaining: max - recent.length, retryAfterSec: 0 };
  };
}

/**
 * Constant-time invite code verification. Fails closed if no server code is configured.
 */
export function verifyInviteCode(providedCode, configuredCode) {
  if (typeof configuredCode !== "string" || !configuredCode.trim()) {
    return { ok: false, configured: false };
  }
  if (typeof providedCode !== "string" || !providedCode.trim()) {
    return { ok: false, configured: true };
  }

  const a = Buffer.from(providedCode.trim(), "utf8");
  const b = Buffer.from(configuredCode.trim(), "utf8");
  if (a.length !== b.length) {
    return { ok: false, configured: true };
  }
  return { ok: crypto.timingSafeEqual(a, b), configured: true };
}

/**
 * Validates counsellor access request metadata before invite verification.
 */
export function validateCounsellorRequest(body) {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Request body must be a JSON object." };
  }
  const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
  const licenseId = typeof body.licenseId === "string" ? body.licenseId.trim() : "";
  const inviteCode = typeof body.inviteCode === "string" ? body.inviteCode.trim() : "";

  if (!fullName || fullName.length > 120) {
    return { ok: false, error: "Full name is required (max 120 characters)." };
  }
  if (!licenseId || licenseId.length > 80) {
    return { ok: false, error: "License or institution ID is required (max 80 characters)." };
  }
  if (!inviteCode || inviteCode.length > 128) {
    return { ok: false, error: "Valid invite code is required." };
  }

  return { ok: true, data: { fullName, licenseId, inviteCode } };
}

/**
 * Redacts likely sensitive keys before structured logging.
 */
export function redactSensitive(obj) {
  if (!obj || typeof obj !== "object") return obj;
  const redacted = {};
  for (const [key, value] of Object.entries(obj)) {
    if (/pass|token|secret|key|auth|cookie/i.test(key)) {
      redacted[key] = "[REDACTED]";
    } else {
      redacted[key] = value;
    }
  }
  return redacted;
}
