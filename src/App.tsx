import { lazy, Suspense, useMemo, useState } from "react";
import {
  MessageCircle,
  Calendar,
  BookOpen,
  Users,
  BarChart3,
  Info,
  Phone,
  Video,
  PieChart,
  Lock,
  MailCheck,
} from "lucide-react";

import Header, { HeaderNavItem } from "./components/Header";
import Footer from "./components/Footer";
import { Page } from "./types/Page";
import { useAuth, UserRole } from "./contexts/AuthContext";
import { useToast } from "./components/Toast";

// Route-based code splitting for fast initial page loads
const HomePage = lazy(() => import("./pages/HomePage"));
const BookingPage = lazy(() => import("./pages/BookingPage"));
const ResourceHubPage = lazy(() => import("./pages/ResourceHubPage"));
const ForumPage = lazy(() => import("./pages/ForumPage"));
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const ContactPage = lazy(() => import("./pages/ContactPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const MessagesPage = lazy(() => import("./pages/MessagesPage"));
const VideoPage = lazy(() => import("./pages/VideoPage"));
const MentalHealthChatbot = lazy(() => import("./components/ui/mental-health-chatbot"));

// Counsellor portal pages
const CounsellorDashboard = lazy(() => import("../counsellorportal/pages/Dashboard"));
const Appointments = lazy(() => import("../counsellorportal/pages/Appointments"));
const Students = lazy(() => import("../counsellorportal/pages/Students"));
const StudentProfile = lazy(() => import("../counsellorportal/pages/StudentProfile"));
const Analytics = lazy(() => import("../counsellorportal/pages/Analytics"));
const Resources = lazy(() => import("../counsellorportal/pages/Resources"));

const COUNSELLOR_PAGES = new Set<Page>([
  "c-dashboard",
  "c-appointments",
  "c-students",
  "c-student-profile",
  "c-video",
  "c-messages",
  "c-analytics",
  "c-resources",
]);

function PageSkeleton() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-12 space-y-6 animate-pulse" aria-busy="true">
      <div className="h-8 bg-slate-200 rounded-lg w-1/3" />
      <div className="h-4 bg-slate-200 rounded w-2/3" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
        <div className="h-40 bg-slate-200 rounded-2xl" />
        <div className="h-40 bg-slate-200 rounded-2xl" />
        <div className="h-40 bg-slate-200 rounded-2xl" />
      </div>
    </div>
  );
}

function AccessGuard({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm">
        <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center mx-auto mb-4">
          <Lock className="w-5 h-5" />
        </div>
        <h2 className="text-xl font-semibold text-slate-900 mb-2">{title}</h2>
        <p className="text-sm text-slate-600 mb-6">{description}</p>
        <button
          type="button"
          onClick={onAction}
          className="bg-teal-700 hover:bg-teal-800 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors"
        >
          {actionLabel}
        </button>
      </div>
    </div>
  );
}

function App() {
  const { currentUser, role, loading, emailVerified, logout, resendVerification } = useAuth();
  const { showToast } = useToast();

  const [currentPage, setCurrentPage] = useState<Page>("home");
  const [language, setLanguage] = useState<"en" | "hi">("en");
  const [selectedStudentId, setSelectedStudentId] = useState<string>("1");

  const isAuthenticated = Boolean(currentUser);
  const isCounsellor = role === "counsellor" || role === "admin";

  const handleLogout = async () => {
    await logout();
    setCurrentPage("home");
    showToast(language === "en" ? "You have been signed out." : "आप लॉग आउट हो गए हैं।", "info");
  };

  const handleAuthSuccess = (resolvedRole: UserRole) => {
    setCurrentPage(resolvedRole === "counsellor" || resolvedRole === "admin" ? "c-dashboard" : "dashboard");
  };

  const handleResendVerification = async () => {
    try {
      await resendVerification();
      showToast("Verification email sent. Check your inbox.", "success");
    } catch {
      showToast("Please wait a moment before requesting another email.", "error");
    }
  };

  const navigation: HeaderNavItem[] = useMemo(() => {
    if (!isAuthenticated) {
      return [
        { id: "home", label: "Home" },
        { id: "chat", label: "AI Support", icon: MessageCircle },
        { id: "booking", label: "Booking", icon: Calendar },
        { id: "resources", label: "Resources", icon: BookOpen },
        { id: "forum", label: "Forum", icon: Users },
        { id: "about", label: "About", icon: Info },
        { id: "contact", label: "Contact", icon: Phone },
        { id: "login", label: "Login" },
        { id: "register", label: "Register" },
      ];
    }

    if (isCounsellor) {
      return [
        { id: "c-dashboard", label: "Dashboard", icon: BarChart3 },
        { id: "c-appointments", label: "Appointments", icon: Calendar },
        { id: "c-students", label: "Students", icon: Users },
        { id: "c-video", label: "Video", icon: Video },
        { id: "c-messages", label: "Messages", icon: MessageCircle },
        { id: "c-analytics", label: "Analytics", icon: PieChart },
        { id: "c-resources", label: "Resources", icon: BookOpen },
      ];
    }

    return [
      { id: "home", label: "Home" },
      { id: "chat", label: "AI Support", icon: MessageCircle },
      { id: "booking", label: "Booking", icon: Calendar },
      { id: "resources", label: "Resources", icon: BookOpen },
      { id: "forum", label: "Forum", icon: Users },
      { id: "dashboard", label: "Analytics", icon: BarChart3 },
      { id: "messages", label: "Messages", icon: MessageCircle },
      { id: "contact", label: "Help", icon: Phone },
    ];
  }, [isAuthenticated, isCounsellor]);

  const renderPage = () => {
    if (loading) {
      return <PageSkeleton />;
    }

    // RBAC protection for counsellor routes
    if (COUNSELLOR_PAGES.has(currentPage)) {
      if (!isAuthenticated) {
        return (
          <AccessGuard
            title="Sign in required"
            description="Please sign in with an authorized counsellor account to view this portal."
            actionLabel="Go to Login"
            onAction={() => setCurrentPage("login")}
          />
        );
      }
      if (!isCounsellor) {
        return (
          <AccessGuard
            title="Access denied (403)"
            description="This portal is restricted to verified counsellors and administrators."
            actionLabel="Return to Home"
            onAction={() => setCurrentPage("home")}
          />
        );
      }
    }

    // Private student messages require authentication
    if (currentPage === "messages" && !isAuthenticated) {
      return (
        <AccessGuard
          title="Sign in required"
          description="Please sign in to access your private messages."
          actionLabel="Go to Login"
          onAction={() => setCurrentPage("login")}
        />
      );
    }

    const userUid = currentUser?.uid ?? "";
    const personalConversationId = userUid ? `student_${userUid}` : "";

    switch (currentPage) {
      case "home":
        return <HomePage onNavigate={setCurrentPage} language={language} />;
      case "chat":
        return <MentalHealthChatbot />;
      case "booking":
        return <BookingPage language={language} onNavigate={setCurrentPage} />;
      case "resources":
        return <ResourceHubPage language={language} />;
      case "forum":
        return <ForumPage language={language} onNavigate={setCurrentPage} />;
      case "dashboard":
        return <DashboardPage language={language} />;
      case "about":
        return <AboutPage language={language} />;
      case "contact":
        return <ContactPage language={language} />;
      case "login":
        return (
          <LoginPage
            onNavigate={setCurrentPage}
            language={language}
            onSuccess={handleAuthSuccess}
          />
        );
      case "register":
        return <RegisterPage onNavigate={setCurrentPage} language={language} />;
      case "messages":
        return <MessagesPage userId={userUid} conversationId={personalConversationId} />;
      case "c-dashboard":
        return <CounsellorDashboard />;
      case "c-appointments":
        return <Appointments />;
      case "c-students":
        return (
          <Students
            onSelectStudent={(id) => {
              setSelectedStudentId(id);
              setCurrentPage("c-student-profile");
            }}
          />
        );
      case "c-student-profile":
        return (
          <StudentProfile
            studentId={selectedStudentId}
            onBack={() => setCurrentPage("c-students")}
          />
        );
      case "c-video":
        return <VideoPage />;
      case "c-messages":
        return (
          <MessagesPage
            userId={userUid}
            conversationId={selectedStudentId ? `counsellor_${selectedStudentId}` : `counsellor_${userUid}`}
          />
        );
      case "c-analytics":
        return <Analytics />;
      case "c-resources":
        return <Resources />;
      default:
        return <HomePage onNavigate={setCurrentPage} language={language} />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        navigation={navigation}
        language={language}
        onLanguageChange={setLanguage}
        onLogout={handleLogout}
        isAuthenticated={isAuthenticated}
        userRole={role}
      />

      <main id="main-content" className="flex-1 pt-16">
        {isAuthenticated && !emailVerified && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5">
            <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
              <span className="inline-flex items-center gap-2">
                <MailCheck className="w-4 h-4 flex-shrink-0" />
                {language === "en"
                  ? "Please verify your email address to keep your account secure."
                  : "अपने खाते को सुरक्षित रखने के लिए कृपया अपना ईमेल सत्यापित करें।"}
              </span>
              <button
                type="button"
                onClick={handleResendVerification}
                className="font-semibold underline hover:text-amber-950"
              >
                {language === "en" ? "Resend link" : "लिंक पुनः भेजें"}
              </button>
            </div>
          </div>
        )}

        <Suspense fallback={<PageSkeleton />}>{renderPage()}</Suspense>
      </main>

      <Footer language={language} />
    </div>
  );
}

export default App;
