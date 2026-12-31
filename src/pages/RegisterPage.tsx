import React, { useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Info,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Stethoscope,
  User,
  UserPlus,
  BadgeCheck,
} from "lucide-react";
import { Page } from "../types/Page";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../components/Toast";
import {
  clampText,
  getFriendlyAuthError,
  isValidEmail,
  validatePassword,
} from "../utils/security";

interface RegisterPageProps {
  onNavigate: (page: Page) => void;
  language: "en" | "hi";
}

const STRENGTH_BAR_COLORS = [
  "bg-slate-200",
  "bg-rose-500",
  "bg-amber-500",
  "bg-teal-500",
  "bg-emerald-600",
];

export default function RegisterPage({ onNavigate, language }: RegisterPageProps) {
  const { signup, signupCounsellorRequest } = useAuth();
  const { showToast } = useToast();

  const [accountType, setAccountType] = useState<"student" | "counsellor">("student");
  const [fullName, setFullName] = useState("");
  const [licenseId, setLicenseId] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [requestSubmitted, setRequestSubmitted] = useState(false);

  const getText = (en: string, hi: string) => (language === "en" ? en : hi);
  const strength = useMemo(() => validatePassword(password), [password]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!isValidEmail(email)) {
      setError(getText("Please enter a valid email address.", "कृपया मान्य ईमेल पता दर्ज करें।"));
      return;
    }

    if (!strength.isValid) {
      setError(
        getText(
          "Please choose a stronger password that meets all requirements below.",
          "कृपया नीचे दी गई सभी आवश्यकताओं को पूरा करने वाला मजबूत पासवर्ड चुनें।"
        )
      );
      return;
    }

    if (password !== confirmPassword) {
      setError(getText("Passwords do not match.", "पासवर्ड मेल नहीं खा रहे हैं।"));
      return;
    }

    if (accountType === "counsellor") {
      const cleanedName = clampText(fullName, 120);
      const cleanedLicense = clampText(licenseId, 80);
      const cleanedCode = inviteCode.trim();

      if (!cleanedName || !cleanedLicense || !cleanedCode) {
        setError(
          getText(
            "Please enter your full name, license/institution ID, and invite code.",
            "कृपया अपना पूरा नाम, लाइसेंस/संस्थान आईडी और इनवाइट कोड दर्ज करें।"
          )
        );
        return;
      }

      setSubmitting(true);
      try {
        // 1. Verify invite code server-side first (timing-safe, rate-limited)
        const verifyRes = await fetch("/api/counsellor/verify-invite", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: cleanedName,
            licenseId: cleanedLicense,
            inviteCode: cleanedCode,
          }),
        });
        const verifyData = await verifyRes.json().catch(() => ({}));
        if (!verifyRes.ok || !verifyData?.verified) {
          setError(
            verifyData?.error ||
              getText(
                "Invalid or unconfigured invite code. Ensure the backend server is running.",
                "अमान्य या कॉन्फ़िगर न किया गया इनवाइट कोड।"
              )
          );
          return;
        }

        // 2. Create account + pending counsellor request (strictly no client-side role elevation)
        await signupCounsellorRequest(email, password, {
          fullName: cleanedName,
          licenseId: cleanedLicense,
        });

        setRequestSubmitted(true);
        showToast(
          getText(
            "Invite verified! Your counsellor access request has been submitted.",
            "इनवाइट सत्यापित! आपका परामर्शदाता अनुरोध जमा हो गया है।"
          ),
          "success"
        );
      } catch (err) {
        const code =
          typeof err === "object" && err !== null && "code" in err
            ? String((err as { code?: string }).code)
            : "unknown";
        console.error("Counsellor registration error code:", code);
        setError(getFriendlyAuthError(err, "register", language));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    try {
      await signup(email, password);
      showToast(
        getText(
          "Account created. Please check your inbox to verify your email.",
          "खाता बन गया। कृपया अपना ईमेल सत्यापित करने के लिए इनबॉक्स जांचें।"
        ),
        "success"
      );
      onNavigate("dashboard");
    } catch (err) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: string }).code)
          : "unknown";
      console.error("Registration error code:", code);
      setError(getFriendlyAuthError(err, "register", language));
    } finally {
      setSubmitting(false);
    }
  };

  if (requestSubmitted) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-slate-50">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-sm p-8 text-center animate-fade-in">
          <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-semibold text-slate-900 mb-2">
            {getText("Request Submitted", "अनुरोध जमा हो गया")}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed mb-5">
            {getText(
              "Your invite code was verified and your account has been created with a pending counsellor access request. For security, an administrator must promote your role to \"counsellor\" in Firebase Console (users collection) before Counsellor Portal access unlocks.",
              "आपका इनवाइट कोड सत्यापित हो गया है। सुरक्षा के लिए, प्रशासक द्वारा आपकी भूमिका \"counsellor\" करने के बाद ही परामर्शदाता पोर्टल खुलेगा।"
            )}
          </p>
          <button
            type="button"
            onClick={() => onNavigate("login")}
            className="w-full bg-teal-700 hover:bg-teal-800 text-white py-2.5 rounded-lg text-sm font-medium transition-colors"
          >
            {getText("Go to Login", "लॉगिन पर जाएं")}
          </button>
        </div>
      </div>
    );
  }

  const requirements = [
    { label: getText("At least 8 characters", "कम से कम 8 अक्षर"), met: password.length >= 8 },
    {
      label: getText("Uppercase & lowercase letters", "बड़े और छोटे अक्षर"),
      met: /[a-z]/.test(password) && /[A-Z]/.test(password),
    },
    { label: getText("At least one number", "कम से कम एक अंक"), met: /\d/.test(password) },
    {
      label: getText("At least one special character", "कम से कम एक विशेष चिह्न"),
      met: /[^A-Za-z0-9]/.test(password),
    },
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-slate-50">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-sm p-8 animate-fade-in">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center mb-3">
            {accountType === "counsellor" ? (
              <Stethoscope className="w-6 h-6" />
            ) : (
              <UserPlus className="w-6 h-6" />
            )}
          </div>
          <h1 className="text-2xl font-semibold text-slate-900">
            {accountType === "counsellor"
              ? getText("Doctor / Counsellor Registration", "डॉक्टर / परामर्शदाता पंजीकरण")
              : getText("Create Student Account", "छात्र खाता बनाएं")}
          </h1>
          <p className="text-sm text-slate-500 mt-1.5">
            {accountType === "counsellor"
              ? getText(
                  "Requires a server-verified institution invite code.",
                  "संस्थान के इनवाइट कोड का सर्वर सत्यापन आवश्यक है।"
                )
              : getText(
                  "Confidential support tailored for students.",
                  "छात्रों के लिए गोपनीय मानसिक स्वास्थ्य सहायता।"
                )}
          </p>
        </div>

        {/* Account type selector */}
        <div
          role="tablist"
          aria-label={getText("Select registration type", "पंजीकरण प्रकार चुनें")}
          className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 mb-5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={accountType === "student"}
            onClick={() => {
              setAccountType("student");
              setError("");
            }}
            className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium transition-colors ${
              accountType === "student"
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
            aria-selected={accountType === "counsellor"}
            onClick={() => {
              setAccountType("counsellor");
              setError("");
            }}
            className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium transition-colors ${
              accountType === "counsellor"
                ? "bg-white text-teal-800 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Stethoscope className="w-4 h-4" />
            <span>{getText("Doctor / Counsellor", "डॉक्टर / परामर्शदाता")}</span>
          </button>
        </div>

        {accountType === "counsellor" && (
          <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-xs text-teal-900">
            <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>
              {getText(
                "For student privacy, counsellor accounts require a valid COUNSELLOR_INVITE_CODE checked by the backend server plus final admin role approval.",
                "छात्र गोपनीयता के लिए, परामर्शदाता खातों को सर्वर-सत्यापित इनवाइट कोड और प्रशासक की स्वीकृति आवश्यक है।"
              )}
            </span>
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

        <form onSubmit={handleRegister} className="space-y-4" noValidate>
          {accountType === "counsellor" && (
            <>
              <div>
                <label
                  htmlFor="register-fullname"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  {getText("Full Name", "पूरा नाम")} *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="register-fullname"
                    type="text"
                    maxLength={120}
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Dr. A. Sharma"
                    className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="register-license"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  {getText("License / Institution ID", "लाइसेंस / संस्थान आईडी")} *
                </label>
                <div className="relative">
                  <BadgeCheck className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="register-license"
                    type="text"
                    maxLength={80}
                    required
                    value={licenseId}
                    onChange={(e) => setLicenseId(e.target.value)}
                    placeholder="RCI / MCI / Employee ID"
                    className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="register-invite"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  {getText("Counsellor Invite Code", "परामर्शदाता इनवाइट कोड")} *
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="register-invite"
                    type="password"
                    autoComplete="off"
                    maxLength={128}
                    required
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    placeholder={getText("Enter server invite code", "इनवाइट कोड दर्ज करें")}
                    className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label
              htmlFor="register-email"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              {getText("Email Address", "ईमेल पता")} *
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="register-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder={
                  accountType === "counsellor" ? "doctor@institution.edu" : "you@university.edu"
                }
                className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="register-password"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              {getText("Password", "पासवर्ड")} *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="register-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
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

            {password.length > 0 && (
              <div className="mt-2.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">
                    {getText("Password strength", "पासवर्ड की मजबूती")}
                  </span>
                  <span className="font-medium text-slate-700">{strength.label}</span>
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {[1, 2, 3, 4].map((level) => (
                    <div
                      key={level}
                      className={`h-1.5 rounded-full transition-colors ${
                        strength.score >= level
                          ? STRENGTH_BAR_COLORS[strength.score]
                          : "bg-slate-200"
                      }`}
                    />
                  ))}
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-xs pt-0.5">
                  {requirements.map((req) => (
                    <li
                      key={req.label}
                      className={`flex items-center gap-1.5 ${
                        req.met ? "text-emerald-700" : "text-slate-500"
                      }`}
                    >
                      <Check
                        className={`w-3.5 h-3.5 flex-shrink-0 ${
                          req.met ? "opacity-100" : "opacity-30"
                        }`}
                      />
                      <span>{req.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="register-confirm"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              {getText("Confirm Password", "पासवर्ड की पुष्टि करें")} *
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="register-confirm"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                placeholder="••••••••"
                className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white py-2.5 rounded-lg text-sm font-medium transition-colors"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {accountType === "counsellor"
              ? getText("Verify Invite & Submit Request", "कोड सत्यापित करें और अनुरोध भेजें")
              : getText("Create Account", "खाता बनाएं")}
          </button>
        </form>

        <p className="text-sm text-slate-600 mt-6 pt-6 border-t border-slate-100 text-center">
          {getText("Already have an account?", "पहले से खाता है?")}{" "}
          <button
            type="button"
            onClick={() => onNavigate("login")}
            className="font-medium text-teal-700 hover:text-teal-800 hover:underline"
          >
            {getText("Sign in", "लॉगिन करें")}
          </button>
        </p>
      </div>
    </div>
  );
}
