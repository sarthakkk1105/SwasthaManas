import React, { useEffect, useState } from "react";
import {
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ArrowLeft,
  ShieldCheck,
  GraduationCap,
  Stethoscope,
} from "lucide-react";
import { Page } from "../types/Page";
import { useAuth, UserRole } from "../contexts/AuthContext";
import { useToast } from "../components/Toast";
import {
  clearLoginThrottle,
  getFriendlyAuthError,
  getLoginLockoutRemainingMs,
  isValidEmail,
  recordFailedLoginAttempt,
} from "../utils/security";

interface LoginPageProps {
  onNavigate: (page: Page) => void;
  language: "en" | "hi";
  onSuccess?: (role: UserRole) => void;
}

export default function LoginPage({ onNavigate, language, onSuccess }: LoginPageProps) {
  const { login, logout, resetPassword } = useAuth();
  const { showToast } = useToast();

  const [portal, setPortal] = useState<"student" | "counsellor">("student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [mode, setMode] = useState<"login" | "reset">("login");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [lockoutSeconds, setLockoutSeconds] = useState(() =>
    Math.ceil(getLoginLockoutRemainingMs() / 1000)
  );

  const getText = (en: string, hi: string) => (language === "en" ? en : hi);

  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const timer = window.setInterval(() => {
      const remaining = Math.ceil(getLoginLockoutRemainingMs() / 1000);
      setLockoutSeconds(remaining);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockoutSeconds]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfo("");

    if (!isValidEmail(email)) {
      setError(getText("Please enter a valid email address.", "कृपया मान्य ईमेल पता दर्ज करें।"));
      return;
    }

    if (mode === "reset") {
      setSubmitting(true);
      try {
        await resetPassword(email);
        setInfo(
          getText(
            "If an account exists for that email, a password reset link has been sent.",
            "यदि इस ईमेल से कोई खाता जुड़ा है, तो पासवर्ड रीसेट लिंक भेज दिया गया है।"
          )
        );
      } catch (err) {
        setInfo(getFriendlyAuthError(err, "reset", language));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const remainingMs = getLoginLockoutRemainingMs();
    if (remainingMs > 0) {
      setLockoutSeconds(Math.ceil(remainingMs / 1000));
      setError(
        getText(
          `Too many failed attempts. Please wait ${Math.ceil(remainingMs / 1000)}s.`,
          `बहुत अधिक विफल प्रयास। कृपया ${Math.ceil(remainingMs / 1000)} सेकंड प्रतीक्षा करें।`
        )
      );
      return;
    }

    if (!password) {
      setError(getText("Please enter your password.", "कृपया अपना पासवर्ड दर्ज करें।"));
      return;
    }

    setSubmitting(true);
    try {
      const { role } = await login(email, password);
      const isCounsellorAccount = role === "counsellor" || role === "admin";

      // Strict portal-role verification: prevent students entering Doctor/Counsellor portal
      if (portal === "counsellor" && !isCounsellorAccount) {
        await logout();
        setError(
          getText(
            "This account does not have Doctor / Counsellor access. Ask your administrator to assign the counsellor role, or sign in via the Student tab.",
            "इस खाते को डॉक्टर / परामर्शदाता अनुमति नहीं है। कृपया प्रशासक से संपर्क करें या छात्र टैब से लॉगिन करें।"
          )
        );
        return;
      }

      if (portal === "student" && isCounsellorAccount) {
        await logout();
        setError(
          getText(
            "This is a Doctor / Counsellor account. Please switch to the Doctor / Counsellor tab to sign in.",
            "यह एक डॉक्टर / परामर्शदाता खाता है। कृपया लॉगिन करने के लिए डॉक्टर / परामर्शदाता टैब चुनें।"
          )
        );
        return;
      }

      clearLoginThrottle();
      showToast(
        portal === "counsellor"
          ? getText("Welcome to the Counsellor Portal.", "परामर्शदाता पोर्टल में स्वागत है।")
          : getText("Welcome back!", "वापसी पर स्वागत है!"),
        "success"
      );

      if (onSuccess) {
        onSuccess(role);
      } else {
        onNavigate(isCounsellorAccount ? "c-dashboard" : "dashboard");
      }
    } catch (err) {
      const lockMs = recordFailedLoginAttempt();
      if (lockMs > 0) {
        setLockoutSeconds(Math.ceil(lockMs / 1000));
      }
      setError(getFriendlyAuthError(err, "login", language));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-slate-50">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-sm p-8 animate-fade-in">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center mb-3">
            {portal === "counsellor" ? (
              <Stethoscope className="w-6 h-6" />
            ) : (
              <ShieldCheck className="w-6 h-6" />
            )}
          </div>
          <h1 className="text-2xl font-semibold text-slate-900">
            {mode === "reset"
              ? getText("Reset your password", "अपना पासवर्ड रीसेट करें")
              : portal === "counsellor"
              ? getText("Doctor / Counsellor Login", "डॉक्टर / परामर्शदाता लॉगिन")
              : getText("Student Login", "छात्र लॉगिन")}
          </h1>
          <p className="text-sm text-slate-500 mt-1.5">
            {mode === "reset"
              ? getText(
                  "Enter your registered email to receive a secure reset link.",
                  "सुरक्षित रीसेट लिंक प्राप्त करने के लिए अपना पंजीकृत ईमेल दर्ज करें।"
                )
              : portal === "counsellor"
              ? getText(
                  "Authorized mental health professionals and staff only.",
                  "केवल अधिकृत मानसिक स्वास्थ्य पेशेवरों और कर्मचारियों के लिए।"
                )
              : getText(
                  "Access your confidential student support account.",
                  "अपने गोपनीय छात्र सहायता खाते तक पहुंचें।"
                )}
          </p>
        </div>

        {/* Portal selector tabs */}
        {mode === "login" && (
          <div
            role="tablist"
            aria-label={getText("Select account portal", "खाता पोर्टल चुनें")}
            className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 mb-6"
          >
            <button
              type="button"
              role="tab"
              aria-selected={portal === "student"}
              onClick={() => {
                setPortal("student");
                setError("");
                setInfo("");
              }}
              className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                portal === "student"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>{getText("Student", "छात्र")}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={portal === "counsellor"}
              onClick={() => {
                setPortal("counsellor");
                setError("");
                setInfo("");
              }}
              className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                portal === "counsellor"
                  ? "bg-white text-teal-800 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Stethoscope className="w-4 h-4" />
              <span>{getText("Doctor / Counsellor", "डॉक्टर / परामर्शदाता")}</span>
            </button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
          >
            {error}
          </div>
        )}

        {info && (
          <div
            role="status"
            className="mb-5 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-sm text-teal-900"
          >
            {info}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="login-email"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              {getText("Email Address", "ईमेल पता")}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder={
                  portal === "counsellor" ? "doctor@institution.edu" : "you@university.edu"
                }
                className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
              />
            </div>
          </div>

          {mode === "login" && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-slate-700"
                >
                  {getText("Password", "पासवर्ड")}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setMode("reset");
                    setError("");
                    setInfo("");
                  }}
                  className="text-xs font-medium text-teal-700 hover:text-teal-800 hover:underline"
                >
                  {getText("Forgot password?", "पासवर्ड भूल गए?")}
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? getText("Hide password", "पासवर्ड छिपाएं")
                      : getText("Show password", "पासवर्ड दिखाएं")
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || (mode === "login" && lockoutSeconds > 0)}
            className="w-full inline-flex items-center justify-center gap-2 bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white py-2.5 rounded-lg text-sm font-medium transition-colors"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {mode === "login"
              ? lockoutSeconds > 0
                ? getText(`Try again in ${lockoutSeconds}s`, `${lockoutSeconds}s में पुनः प्रयास करें`)
                : portal === "counsellor"
                ? getText("Sign In to Counsellor Portal", "परामर्शदाता पोर्टल में लॉगिन करें")
                : getText("Sign In", "लॉगिन करें")
              : getText("Send Reset Link", "रीसेट लिंक भेजें")}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-slate-100 text-center text-sm text-slate-600">
          {mode === "login" ? (
            <p>
              {portal === "counsellor"
                ? getText("Need a doctor / counsellor account?", "डॉक्टर / परामर्शदाता खाता चाहिए?")
                : getText("New to Swastha Manas?", "स्वस्थ मनस में नए हैं?")}{" "}
              <button
                type="button"
                onClick={() => onNavigate("register")}
                className="font-medium text-teal-700 hover:text-teal-800 hover:underline"
              >
                {portal === "counsellor"
                  ? getText("Register with invite code", "इनवाइट कोड से रजिस्टर करें")
                  : getText("Create student account", "छात्र खाता बनाएं")}
              </button>
            </p>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
                setInfo("");
              }}
              className="inline-flex items-center gap-1.5 font-medium text-teal-700 hover:text-teal-800 hover:underline"
            >
              <ArrowLeft className="w-4 h-4" />
              {getText("Back to sign in", "लॉगिन पर वापस जाएं")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
