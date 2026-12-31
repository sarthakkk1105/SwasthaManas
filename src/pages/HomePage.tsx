import {
  MessageCircle,
  Calendar,
  Shield,
  Clock,
  Heart,
  Users,
  BookOpen,
  ArrowRight,
  Phone,
} from "lucide-react";
import { Page } from "../types/Page";

interface HomePageProps {
  onNavigate: (page: Page) => void;
  language: "en" | "hi";
}

export default function HomePage({ onNavigate, language }: HomePageProps) {
  const getText = (en: string, hi: string) => (language === "en" ? en : hi);

  const pillars = [
    {
      icon: Shield,
      title: getText("Confidential by Design", "पूरी तरह गोपनीय"),
      description: getText(
        "Your conversations and appointments stay private with role-based access controls.",
        "आपकी बातचीत और अपॉइंटमेंट सुरक्षित और निजी रहते हैं।"
      ),
    },
    {
      icon: Clock,
      title: getText("Always Available", "24/7 उपलब्ध"),
      description: getText(
        "Get immediate guided check-ins and coping support anytime, day or night.",
        "दिन हो या रात, कभी भी त्वरित सहायता और मार्गदर्शन पाएं।"
      ),
    },
    {
      icon: Heart,
      title: getText("Stigma-Free Space", "कलंक-मुक्त वातावरण"),
      description: getText(
        "A respectful, judgment-free platform designed specifically for university students.",
        "विशेष रूप से कॉलेज और विश्वविद्यालय के छात्रों के लिए बनाया गया सुरक्षित स्थान।"
      ),
    },
  ];

  const services = [
    {
      id: "chat" as Page,
      icon: MessageCircle,
      title: getText("AI Support & Screenings", "AI चैट और आकलन"),
      description: getText(
        "Guided PHQ-9, GAD-7, and GHQ-12 check-ins with compassionate AI support.",
        "PHQ-9, GAD-7 और GHQ-12 आकलन के साथ संवेदनशील AI सहायता।"
      ),
    },
    {
      id: "booking" as Page,
      icon: Calendar,
      title: getText("Book a Counsellor", "परामर्शदाता बुक करें"),
      description: getText(
        "Schedule private one-on-one counselling, helpline, or video sessions.",
        "प्रमाणित परामर्शदाताओं के साथ निजी सत्र या वीडियो कॉल बुक करें।"
      ),
    },
    {
      id: "resources" as Page,
      icon: BookOpen,
      title: getText("Resource Hub", "संसाधन केंद्र"),
      description: getText(
        "Practical breathing exercises, guided meditations, and exam-stress guides.",
        "सांस लेने के व्यायाम, निर्देशित ध्यान और परीक्षा तनाव मार्गदर्शिकाएँ।"
      ),
    },
    {
      id: "forum" as Page,
      icon: Users,
      title: getText("Peer Support Forum", "साथी समर्थन फोरम"),
      description: getText(
        "Share experiences safely and support fellow students with moderation.",
        "मॉडरेटेड फोरम में सुरक्षित रूप से अनुभव साझा करें और एक-दूसरे का साथ दें।"
      ),
    },
  ];

  const testimonials = [
    {
      quote: getText(
        "Having a calm place to check in during exams helped me ask for help without feeling judged.",
        "परीक्षा के दौरान इस प्लेटफॉर्म ने बिना झिझक मदद मांगना आसान बना दिया।"
      ),
      author: getText("Undergraduate Student", "स्नातक छात्र"),
    },
    {
      quote: getText(
        "Booking a confidential counselling slot took less than a minute and made a real difference.",
        "गोपनीय परामर्श सत्र बुक करने में एक मिनट से भी कम समय लगा और इससे बहुत मदद मिली।"
      ),
      author: getText("College Student", "कॉलेज छात्र"),
    },
    {
      quote: getText(
        "The breathing videos and guided breaks help me unwind after long study sessions.",
        "सांस लेने के वीडियो और ध्यान अभ्यास मुझे पढ़ाई के बाद तनाव कम करने में मदद करते हैं।"
      ),
      author: getText("Postgraduate Student", "स्नातकोत्तर छात्र"),
    },
  ];

  return (
    <div className="bg-slate-50">
      {/* Hero */}
      <section
        className="relative min-h-[78vh] flex items-center bg-slate-900 bg-cover bg-center"
        style={{ backgroundImage: "url('/img/back.png')" }}
      >
        <div className="absolute inset-0 bg-slate-950/65" aria-hidden="true" />
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center">
          <p className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-teal-100 text-xs font-medium tracking-wide mb-6 backdrop-blur-sm">
            {getText(
              "Higher Education Department • Jammu & Kashmir",
              "उच्च शिक्षा विभाग • जम्मू और कश्मीर"
            )}
          </p>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-semibold text-white tracking-tight leading-tight">
            {getText("Your mind matters.", "आपका मन महत्वपूर्ण है।")}
          </h1>
          <p className="mt-5 text-lg sm:text-xl text-slate-200 max-w-2xl mx-auto leading-relaxed">
            {getText(
              "Confidential, accessible mental health support built for students — whenever you need someone to listen.",
              "छात्रों के लिए गोपनीय और सुलभ मानसिक स्वास्थ्य सहायता — जब भी आपको सहारे की ज़रूरत हो।"
            )}
          </p>

          <div className="mt-10 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={() => onNavigate("chat")}
              className="inline-flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-500 text-white px-6 py-3.5 rounded-xl text-sm sm:text-base font-medium shadow-sm transition-colors"
            >
              <MessageCircle className="w-5 h-5" />
              <span>{getText("Start AI Support", "AI सहायता शुरू करें")}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("booking")}
              className="inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-100 text-slate-900 px-6 py-3.5 rounded-xl text-sm sm:text-base font-medium shadow-sm transition-colors"
            >
              <Calendar className="w-5 h-5" />
              <span>{getText("Book a Counsellor", "परामर्शदाता बुक करें")}</span>
            </button>
          </div>

          <p className="mt-8 text-xs sm:text-sm text-slate-300 flex items-center justify-center gap-2">
            <Phone className="w-4 h-4 text-rose-300" />
            <span>
              {getText("In crisis? Call ", "संकट में हैं? कॉल करें ")}
              <a href="tel:14416" className="underline text-white font-medium">
                14416
              </a>{" "}
              {getText("or ", "या ")}
              <a href="tel:18005990019" className="underline text-white font-medium">
                1800-599-0019
              </a>
            </span>
          </p>
        </div>
      </section>

      {/* Pillars */}
      <section className="py-16 sm:py-20 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
              {getText("Why Swastha Manas", "स्वस्थ मनस क्यों")}
            </h2>
            <p className="mt-2 text-slate-600">
              {getText(
                "Thoughtful, privacy-first support designed alongside educators and counsellors.",
                "शिक्षकों और परामर्शदाताओं के साथ मिलकर तैयार की गई गोपनीयता-प्रथम सहायता।"
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {pillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6"
                >
                  <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900 mb-2">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
              {getText("Support services", "सहायता सेवाएं")}
            </h2>
            <p className="mt-2 text-slate-600">
              {getText(
                "Choose the kind of support that feels right for you today.",
                "आज जो सहायता आपके लिए सही लगे, उसे चुनें।"
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {services.map((service) => {
              const Icon = service.icon;
              return (
                <button
                  key={service.id}
                  type="button"
                  onClick={() => onNavigate(service.id)}
                  className="group text-left bg-white border border-slate-200 hover:border-teal-300 rounded-2xl p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="w-10 h-10 rounded-lg bg-slate-100 group-hover:bg-teal-50 text-slate-700 group-hover:text-teal-700 flex items-center justify-center mb-4 transition-colors">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 mb-2">
                      {service.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {service.description}
                    </p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-teal-700 group-hover:gap-2 transition-all">
                    {getText("Explore", "देखें")}
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Voices */}
      <section className="py-16 sm:py-20 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight mb-10 text-center">
            {getText("Student voices", "छात्र अनुभव")}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((item) => (
              <figure
                key={item.author}
                className="rounded-2xl border border-slate-200 p-6 flex flex-col justify-between"
              >
                <blockquote className="text-sm text-slate-700 leading-relaxed">
                  “{item.quote}”
                </blockquote>
                <figcaption className="mt-5 text-xs font-medium text-slate-500">
                  — {item.author}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Key figures */}
      <section className="py-14 bg-teal-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div>
              <p className="text-3xl font-semibold">24/7</p>
              <p className="mt-1 text-sm text-teal-200">{getText("AI Support", "AI सहायता")}</p>
            </div>
            <div>
              <p className="text-3xl font-semibold">100%</p>
              <p className="mt-1 text-sm text-teal-200">{getText("Confidential", "गोपनीय")}</p>
            </div>
            <div>
              <p className="text-3xl font-semibold">PHQ / GAD</p>
              <p className="mt-1 text-sm text-teal-200">
                {getText("Self-Assessments", "स्व-आकलन")}
              </p>
            </div>
            <div>
              <p className="text-3xl font-semibold">14416</p>
              <p className="mt-1 text-sm text-teal-200">
                {getText("Tele-MANAS Helpline", "टेली-मानस हेल्पलाइन")}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
