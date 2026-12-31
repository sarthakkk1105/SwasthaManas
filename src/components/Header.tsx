import React, { useEffect } from "react";
import { Globe, LogOut, Menu, X, LucideIcon } from "lucide-react";
import { Page } from "../types/Page";
import { UserRole } from "../contexts/AuthContext";

export interface HeaderNavItem {
  id: Page;
  label: string;
  icon?: LucideIcon;
}

interface HeaderProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  navigation: HeaderNavItem[];
  language: "en" | "hi";
  onLanguageChange: (lang: "en" | "hi") => void;
  onLogout?: () => void;
  isAuthenticated?: boolean;
  userRole?: UserRole | null;
}

export default function Header({
  currentPage,
  onNavigate,
  navigation,
  language,
  onLanguageChange,
  onLogout,
  isAuthenticated = false,
  userRole = null,
}: HeaderProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

  const getText = (en: string, hi: string) => (language === "en" ? en : hi);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleNavClick = (page: Page) => {
    if (page === "logout" && onLogout) {
      onLogout();
    } else {
      onNavigate(page);
    }
    setIsMobileMenuOpen(false);
  };

  const primaryItems = navigation.filter((item) => item.id !== "logout");

  return (
    <header className="fixed top-0 inset-x-0 bg-white/95 backdrop-blur-sm z-50 border-b border-slate-200">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[60] focus:bg-teal-700 focus:text-white focus:px-4 focus:py-2 focus:rounded-lg focus:text-sm focus:font-medium"
      >
        {getText("Skip to main content", "मुख्य सामग्री पर जाएं")}
      </a>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 gap-4">
          {/* Brand */}
          <button
            type="button"
            onClick={() => handleNavClick("home")}
            className="flex items-center gap-2.5 flex-shrink-0 rounded-lg py-1 pr-2 text-left group"
          >
            <div className="w-8 h-8 bg-teal-700 group-hover:bg-teal-800 rounded-lg flex items-center justify-center transition-colors">
              <span className="text-white font-semibold text-xs tracking-wide">
                SM
              </span>
            </div>
            <div className="leading-tight">
              <span className="block font-semibold text-slate-900 text-sm sm:text-base">
                {getText("Swastha Manas", "स्वस्थ मनस")}
              </span>
              <span className="hidden sm:block text-[11px] text-slate-500">
                {getText("Student Wellbeing", "छात्र कल्याण")}
              </span>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav
            aria-label={getText("Primary navigation", "मुख्य नेविगेशन")}
            className="hidden lg:flex items-center gap-1"
          >
            {primaryItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? "bg-teal-50 text-teal-800"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  {Icon && <Icon className="w-4 h-4 opacity-80" />}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Controls */}
          <div className="flex items-center gap-2">
            {isAuthenticated && userRole && (
              <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 capitalize">
                {userRole}
              </span>
            )}

            <button
              type="button"
              onClick={() => onLanguageChange(language === "en" ? "hi" : "en")}
              aria-label={getText("Switch language to Hindi", "भाषा अंग्रेज़ी में बदलें")}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors text-sm font-medium"
            >
              <Globe className="w-4 h-4 text-slate-500" />
              <span>{language === "en" ? "EN" : "हि"}</span>
            </button>

            {isAuthenticated && onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 transition-colors text-sm font-medium"
              >
                <LogOut className="w-4 h-4" />
                <span>{getText("Logout", "लॉग आउट")}</span>
              </button>
            )}

            <button
              type="button"
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
              onClick={() => setIsMobileMenuOpen((open) => !open)}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-navigation"
              aria-label={getText("Toggle navigation menu", "नेविगेशन मेनू खोलें या बंद करें")}
            >
              {isMobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMobileMenuOpen && (
          <nav
            id="mobile-navigation"
            aria-label={getText("Mobile navigation", "मोबाइल नेविगेशन")}
            className="lg:hidden py-3 border-t border-slate-200 animate-fade-in"
          >
            <div className="flex flex-col gap-1">
              {primaryItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    aria-current={isActive ? "page" : undefined}
                    className={`flex items-center gap-2.5 w-full px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-teal-50 text-teal-800"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {Icon && <Icon className="w-4 h-4 opacity-80" />}
                    <span>{item.label}</span>
                  </button>
                );
              })}

              {isAuthenticated && onLogout && (
                <button
                  type="button"
                  onClick={() => handleNavClick("logout")}
                  className="flex items-center gap-2.5 w-full px-3 py-2.5 mt-1 border-t border-slate-100 text-sm font-medium text-rose-700 hover:bg-rose-50 rounded-lg transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{getText("Logout", "लॉग आउट")}</span>
                </button>
              )}
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
