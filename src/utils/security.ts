export interface PasswordValidationResult {
  isValid: boolean;
  score: number; // 0..4
  label: "Very Weak" | "Weak" | "Fair" | "Strong" | "Very Strong";
  errors: string[];
}

const PASSWORD_MIN_LENGTH = 8;
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 60_000;
const THROTTLE_STORAGE_KEY = "swastha_login_throttle_v1";

/**
 * Only allows http:// and https:// URLs to prevent javascript:, data:, or vbscript: XSS.
 */
export function isSafeHttpUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Extracts a safe http/https URL if the message itself is a valid URL, otherwise null.
 */
export function extractSafeLink(text: string): string | null {
  const trimmed = text.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  if (/\s/.test(trimmed)) return null;
  return isSafeHttpUrl(trimmed) ? trimmed : null;
}

/**
 * Trims text and enforces a maximum character length without HTML injection.
 */
export function clampText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

/**
 * Basic RFC-pragmatic email validation.
 */
export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed) && trimmed.length <= 254;
}

/**
 * Validates Indian or international phone numbers (digits, optional leading +, 7-15 digits).
 */
export function isValidPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s\-()]/g, "");
  return /^\+?\d{7,15}$/.test(cleaned);
}

/**
 * Enforces strong password policy for new accounts.
 */
export function validatePassword(password: string): PasswordValidationResult {
  const errors: string[] = [];
  let score = 0;

  if (password.length >= PASSWORD_MIN_LENGTH) {
    score += 1;
  } else {
    errors.push(`At least ${PASSWORD_MIN_LENGTH} characters`);
  }

  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) {
    score += 1;
  } else {
    errors.push("Both uppercase and lowercase letters");
  }

  if (/\d/.test(password)) {
    score += 1;
  } else {
    errors.push("At least one number");
  }

  if (/[^A-Za-z0-9]/.test(password)) {
    score += 1;
  } else {
    errors.push("At least one special character");
  }

  const labels: PasswordValidationResult["label"][] = [
    "Very Weak",
    "Weak",
    "Fair",
    "Strong",
    "Very Strong",
  ];

  return {
    isValid: errors.length === 0,
    score,
    label: labels[score],
    errors,
  };
}

/**
 * Maps raw Firebase Auth error codes to safe, user-friendly messages without
 * leaking internal details or enabling account enumeration during sign-in.
 */
export function getFriendlyAuthError(
  error: unknown,
  context: "login" | "register" | "reset",
  language: "en" | "hi" = "en"
): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: string }).code)
      : "";

  const t = (en: string, hi: string) => (language === "en" ? en : hi);

  if (context === "login") {
    switch (code) {
      case "auth/invalid-credential":
      case "auth/wrong-password":
      case "auth/user-not-found":
      case "auth/invalid-email":
        return t(
          "Invalid email or password. Please try again.",
          "अमान्य ईमेल या पासवर्ड। कृपया पुनः प्रयास करें।"
        );
      case "auth/too-many-requests":
        return t(
          "Too many failed attempts. Please wait a minute before trying again.",
          "बहुत अधिक विफल प्रयास। कृपया एक मिनट बाद पुनः प्रयास करें।"
        );
      case "auth/user-disabled":
        return t(
          "This account has been disabled. Please contact support.",
          "यह खाता निष्क्रिय कर दिया गया है। कृपया सहायता से संपर्क करें।"
        );
      default:
        return t(
          "Unable to sign in right now. Please check your connection and try again.",
          "अभी साइन इन नहीं हो पा रहा है। कृपया अपना कनेक्शन जांचें और पुनः प्रयास करें।"
        );
    }
  }

  if (context === "register") {
    switch (code) {
      case "auth/email-already-in-use":
        return t(
          "An account with this email already exists. Try signing in instead.",
          "इस ईमेल से पहले से एक खाता मौजूद है। कृपया लॉगिन करें।"
        );
      case "auth/invalid-email":
        return t("Please enter a valid email address.", "कृपया एक मान्य ईमेल पता दर्ज करें।");
      case "auth/weak-password":
      case "auth/password-does-not-meet-requirements":
        return t(
          "Please choose a stronger password that meets all requirements.",
          "कृपया एक मजबूत पासवर्ड चुनें जो सभी आवश्यकताओं को पूरा करे।"
        );
      case "auth/operation-not-allowed":
      case "auth/admin-restricted-operation":
        return t(
          "Email/Password sign-up is disabled in Firebase Console. Enable it under Authentication → Sign-in method.",
          "फ़ायरबेस कंसोल में ईमेल/पासवर्ड साइन-अप बंद है। कृपया इसे सक्षम करें।"
        );
      case "auth/configuration-not-found":
        return t(
          "Firebase Authentication is not configured yet for this project.",
          "इस प्रोजेक्ट के लिए फ़ायरबेस ऑथेंटिकेशन अभी कॉन्फ़िगर नहीं है।"
        );
      case "auth/api-key-not-valid.-please-pass-a-valid-api-key.":
      case "auth/invalid-api-key":
        return t(
          "The Firebase API key in .env.local appears invalid or restricted.",
          ".env.local में फ़ायरबेस API कुंजी अमान्य या प्रतिबंधित है।"
        );
      case "auth/unauthorized-domain":
        return t(
          "This domain (localhost) is not authorized in Firebase Auth → Settings → Authorized domains.",
          "यह डोमेन फ़ायरबेस ऑथेंटिकेशन में अधिकृत नहीं है।"
        );
      case "auth/too-many-requests":
        return t(
          "Too many sign-up attempts. Please wait a minute and try again.",
          "बहुत अधिक प्रयास। कृपया एक मिनट बाद पुनः प्रयास करें।"
        );
      case "permission-denied":
        return t(
          "Account was created, but Firestore blocked saving your profile (permission-denied). Publish firestore.rules in Firebase Console.",
          "खाता बन गया, लेकिन फ़ायरस्टोर नियम प्रोफ़ाइल सहेजने से रोक रहे हैं। कृपया firestore.rules प्रकाशित करें।"
        );
      default:
        return t(
          `Registration failed (${code || "unknown error"}). Please check your Firebase Auth settings and try again.`,
          `पंजीकरण विफल रहा (${code || "अज्ञात त्रुटि"})। कृपया पुनः प्रयास करें।`
        );
    }
  }

  // Password reset — neutral message avoids account enumeration
  if (code === "auth/invalid-email") {
    return t("Please enter a valid email address.", "कृपया एक मान्य ईमेल पता दर्ज करें।");
  }
  return t(
    "If an account exists for that email, a password reset link has been sent.",
    "यदि इस ईमेल के लिए कोई खाता है, तो पासवर्ड रीसेट लिंक भेज दिया गया है।"
  );
}

interface ThrottleState {
  attempts: number;
  lockedUntil: number;
}

function readThrottleState(): ThrottleState {
  try {
    const raw = sessionStorage.getItem(THROTTLE_STORAGE_KEY);
    if (!raw) return { attempts: 0, lockedUntil: 0 };
    const parsed = JSON.parse(raw) as Partial<ThrottleState>;
    return {
      attempts: typeof parsed.attempts === "number" ? parsed.attempts : 0,
      lockedUntil: typeof parsed.lockedUntil === "number" ? parsed.lockedUntil : 0,
    };
  } catch {
    return { attempts: 0, lockedUntil: 0 };
  }
}

function writeThrottleState(state: ThrottleState): void {
  try {
    sessionStorage.setItem(THROTTLE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or SSR errors
  }
}

export function getLoginLockoutRemainingMs(now: number = Date.now()): number {
  const state = readThrottleState();
  return state.lockedUntil > now ? state.lockedUntil - now : 0;
}

export function recordFailedLoginAttempt(now: number = Date.now()): number {
  const current = readThrottleState();
  const attempts = current.lockedUntil > now ? current.attempts : current.attempts + 1;
  if (attempts >= MAX_LOGIN_ATTEMPTS) {
    const lockedUntil = now + LOCKOUT_DURATION_MS;
    writeThrottleState({ attempts: 0, lockedUntil });
    return LOCKOUT_DURATION_MS;
  }
  writeThrottleState({ attempts, lockedUntil: 0 });
  return 0;
}

export function clearLoginThrottle(): void {
  try {
    sessionStorage.removeItem(THROTTLE_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

/**
 * Lightweight client-side crisis intent check to surface immediate helpline resources.
 */
const CRISIS_PATTERNS: RegExp[] = [
  /\b(kill myself|end my life|want to die|suicide|suicidal)\b/i,
  /\b(self[- ]?harm|hurt myself|cutting myself)\b/i,
  /(आत्महत्या|मरना चाहता|मरना चाहती|खुद को नुकसान)/i,
];

export function detectCrisisMessage(text: string): boolean {
  return CRISIS_PATTERNS.some((pattern) => pattern.test(text));
}

export const CRISIS_HELPLINES = [
  { name: "Tele-MANAS (24/7, Free)", number: "14416" },
  { name: "National Mental Health Helpline", number: "1800-599-0019" },
  { name: "Emergency Services", number: "112" },
];
