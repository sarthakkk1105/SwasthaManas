import { Heart, Shield, Clock, Phone } from "lucide-react";

interface FooterProps {
  language: "en" | "hi";
}

export default function Footer({ language }: FooterProps) {
  const getText = (en: string, hi: string) => (language === "en" ? en : hi);

  return (
    <footer className="bg-slate-900 text-slate-200 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-teal-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-semibold text-xs tracking-wide">
                  SM
                </span>
              </div>
              <span className="font-semibold text-white text-lg">
                {getText("Swastha Manas", "स्वस्थ मनस")}
              </span>
            </div>
            <p className="text-slate-400 text-sm leading-relaxed max-w-sm">
              {getText(
                "Supporting students' mental health in higher education with confidential, accessible, and stigma-free care.",
                "उच्च शिक्षा में छात्रों के मानसिक स्वास्थ्य को गोपनीय, सुलभ और कलंक-मुक्त देखभाल के साथ सहारा देना।"
              )}
            </p>
          </div>

          {/* Commitments */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
              {getText("Our Promise", "हमारा वादा")}
            </h3>
            <ul className="space-y-3 text-sm text-slate-300">
              <li className="flex items-center gap-2.5">
                <Shield className="w-4 h-4 text-teal-400 flex-shrink-0" />
                <span>{getText("Confidential & Private", "गोपनीय और निजी")}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-teal-400 flex-shrink-0" />
                <span>{getText("24/7 AI Companion Support", "24/7 AI सहायता")}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Heart className="w-4 h-4 text-teal-400 flex-shrink-0" />
                <span>{getText("Stigma-Free Environment", "कलंक-मुक्त वातावरण")}</span>
              </li>
            </ul>
          </div>

          {/* Crisis Help */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-rose-300">
              {getText("24/7 Crisis Help", "24/7 संकट सहायता")}
            </h3>
            <div className="space-y-2.5 text-sm">
              <a
                href="tel:18005990019"
                className="flex items-center gap-2 text-white font-semibold text-base hover:text-rose-200 transition-colors"
              >
                <Phone className="w-4 h-4 text-rose-400" />
                <span>1800-599-0019</span>
              </a>
              <p className="text-slate-400">
                {getText("National Mental Health Helpline", "राष्ट्रीय मानसिक स्वास्थ्य हेल्पलाइन")}
              </p>
              <div className="pt-1 flex flex-wrap gap-x-4 gap-y-1 text-slate-300">
                <a href="tel:14416" className="hover:text-white underline-offset-2 hover:underline">
                  {getText("Tele-MANAS: 14416", "टेली-मानस: 14416")}
                </a>
                <a href="tel:112" className="hover:text-white underline-offset-2 hover:underline">
                  {getText("Emergency: 112", "आपातकाल: 112")}
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800 mt-10 pt-6 text-center space-y-2">
          <p className="text-slate-400 text-xs">
            {getText(
              "© 2026 Swastha Manas. An initiative by Higher Education Department, Government of Jammu & Kashmir.",
              "© 2026 स्वस्थ मनस। उच्च शिक्षा विभाग, जम्मू और कश्मीर सरकार की एक पहल।"
            )}
          </p>
          <p className="text-slate-500 text-xs">
            {getText(
              "This platform does not replace professional medical diagnosis. In an emergency, call a helpline immediately.",
              "यह प्लेटफ़ॉर्म पेशेवर चिकित्सा निदान का विकल्प नहीं है। आपातकाल में तुरंत हेल्पलाइन पर कॉल करें।"
            )}
          </p>
        </div>
      </div>
    </footer>
  );
}
