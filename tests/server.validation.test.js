import test from "node:test";
import assert from "node:assert/strict";
import {
  validateChatRequest,
  validateCounsellorRequest,
  verifyInviteCode,
  createRateLimiter,
  redactSensitive,
} from "../server/validation.js";

test("validateChatRequest rejects empty or non-object payloads", () => {
  assert.equal(validateChatRequest(null).ok, false);
  assert.equal(validateChatRequest({}).ok, false);
  assert.equal(validateChatRequest({ message: "   " }).ok, false);
});

test("validateChatRequest enforces max length", () => {
  const longMessage = "a".repeat(2001);
  const res = validateChatRequest({ message: longMessage });
  assert.equal(res.ok, false);
});

test("validateChatRequest normalizes history to start with a user message", () => {
  const res = validateChatRequest({
    message: "Feeling stressed about finals",
    language: "en",
    history: [
      { role: "model", parts: [{ text: "Welcome!" }] },
      { role: "user", parts: [{ text: "Hi" }] },
      { role: "model", parts: [{ text: "How are you?" }] },
      { role: "system", parts: [{ text: "ignored" }] },
    ],
  });

  assert.equal(res.ok, true);
  assert.equal(res.data.history.length, 2);
  assert.equal(res.data.history[0].role, "user");
  assert.equal(res.data.history[1].role, "model");
  assert.equal(res.data.crisisDetected, false);
});

test("validateChatRequest merges consecutive roles and drops trailing user turn", () => {
  const res = validateChatRequest({
    message: "Next question",
    history: [
      { role: "user", parts: [{ text: "First" }] },
      { role: "user", parts: [{ text: "Second" }] },
      { role: "model", parts: [{ text: "Reply 1" }] },
      { role: "model", parts: [{ text: "Reply 2" }] },
      { role: "user", parts: [{ text: "Unanswered" }] },
    ],
  });

  assert.equal(res.ok, true);
  assert.equal(res.data.history.length, 2);
  assert.equal(res.data.history[0].role, "user");
  assert.equal(res.data.history[0].parts[0].text, "First\nSecond");
  assert.equal(res.data.history[1].role, "model");
  assert.equal(res.data.history[1].parts[0].text, "Reply 1\nReply 2");
});

test("validateChatRequest detects crisis language", () => {
  const res = validateChatRequest({ message: "I want to end my life" });
  assert.equal(res.ok, true);
  assert.equal(res.data.crisisDetected, true);
});

test("createRateLimiter blocks requests beyond window max", () => {
  const limiter = createRateLimiter({ windowMs: 1000, max: 2 });
  assert.equal(limiter("ip-1", 100).allowed, true);
  assert.equal(limiter("ip-1", 200).allowed, true);
  const blocked = limiter("ip-1", 300);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 1);

  // Allowed again after window expires
  assert.equal(limiter("ip-1", 1500).allowed, true);
});

test("redactSensitive masks secrets, passwords, and tokens", () => {
  const output = redactSensitive({
    method: "POST",
    password: "secret",
    apiKey: "AIza-fake",
    authToken: "tok",
    status: 200,
  });

  assert.equal(output.method, "POST");
  assert.equal(output.status, 200);
  assert.equal(output.password, "[REDACTED]");
  assert.equal(output.apiKey, "[REDACTED]");
  assert.equal(output.authToken, "[REDACTED]");
});

test("verifyInviteCode fails closed when server code is unset", () => {
  assert.deepEqual(verifyInviteCode("anything", ""), { ok: false, configured: false });
});

test("verifyInviteCode validates exact match using timing-safe comparison", () => {
  assert.deepEqual(verifyInviteCode("SM-SECRET-2026", "SM-SECRET-2026"), {
    ok: true,
    configured: true,
  });
  assert.deepEqual(verifyInviteCode("WRONG", "SM-SECRET-2026"), {
    ok: false,
    configured: true,
  });
  assert.deepEqual(verifyInviteCode("SM-SECRET-2027", "SM-SECRET-2026"), {
    ok: false,
    configured: true,
  });
});

test("validateCounsellorRequest checks required onboarding fields", () => {
  assert.equal(validateCounsellorRequest({}).ok, false);
  const ok = validateCounsellorRequest({
    fullName: "Dr. Meera Nair",
    licenseId: "RCI-12345",
    inviteCode: "SM-SECRET-2026",
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.data.fullName, "Dr. Meera Nair");
});
