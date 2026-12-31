import { useMemo, useState, useEffect } from "react";
import { Search, Play, Download, Headphones, BookOpen, Brain, Heart, Moon, X } from "lucide-react";

interface ResourceHubPageProps {
  language: "en" | "hi";
}

interface ResourceItem {
  id: number;
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  descriptionHi: string;
  category: string;
  type: "video" | "audio" | "pdf";
  durationEn: string;
  durationHi: string;
  url?: string;
  thumbnail?: string;
}

const RESOURCES: ResourceItem[] = [
  {
    id: 1,
    titleEn: "Quick Breathing Technique",
    titleHi: "त्वरित श्वास तकनीक",
    descriptionEn: "A short guided reset to calm exam stress and anxious thoughts.",
    descriptionHi: "परीक्षा तनाव और चिंता को शांत करने के लिए संक्षिप्त अभ्यास।",
    category: "stress",
    type: "video",
    durationEn: "5 min",
    durationHi: "5 मिनट",
    url: "/videos/medi.mp4",
  },
  {
    id: 2,
    titleEn: "Study Break Meditation",
    titleHi: "अध्ययन विराम ध्यान",
    descriptionEn: "Clear mental fatigue between long lectures or study sessions.",
    descriptionHi: "लंबी पढ़ाई या कक्षाओं के बीच मन को तरोताज़ा करें।",
    category: "meditation",
    type: "video",
    durationEn: "10 min",
    durationHi: "10 मिनट",
    url: "/videos/breath.mp4",
  },
  {
    id: 3,
    titleEn: "Progressive Muscle Relaxation",
    titleHi: "प्रगतिशील मांसपेशी विश्राम",
    descriptionEn: "Release physical tension carried in your shoulders, jaw, and back.",
    descriptionHi: "कंधों, गर्दन और शरीर के तनाव को धीरे-धीरे कम करें।",
    category: "stress",
    type: "video",
    durationEn: "20 min",
    durationHi: "20 मिनट",
    url: "/videos/medi.mp4",
  },
  {
    id: 4,
    titleEn: "Sleep Stories for Students",
    titleHi: "छात्रों के लिए नींद की कहानियां",
    descriptionEn: "Calming evening audio designed to help quiet racing thoughts before bed.",
    descriptionHi: "सोने से पहले मन को शांत करने के लिए सुखद ऑडियो।",
    category: "sleep",
    type: "audio",
    durationEn: "25 min",
    durationHi: "25 मिनट",
    thumbnail: "https://images.pexels.com/photos/3822622/pexels-photo-3822622.jpeg?auto=compress&cs=tinysrgb&w=600",
  },
  {
    id: 5,
    titleEn: "Exam Anxiety Management Guide",
    titleHi: "परीक्षा चिंता प्रबंधन गाइड",
    descriptionEn: "Practical cognitive and breathing strategies for high-pressure weeks.",
    descriptionHi: "परीक्षा के दबाव को संभालने के लिए व्यावहारिक रणनीतियां।",
    category: "exam",
    type: "pdf",
    durationEn: "15 pages",
    durationHi: "15 पृष्ठ",
    thumbnail: "https://images.pexels.com/photos/3822622/pexels-photo-3822622.jpeg?auto=compress&cs=tinysrgb&w=600",
  },
  {
    id: 6,
    titleEn: "Time Management for Students",
    titleHi: "छात्रों के लिए समय प्रबंधन",
    descriptionEn: "Build a sustainable study-rest rhythm without burning out.",
    descriptionHi: "बिना थके बेहतर अध्ययन और विश्राम संतुलन बनाएं।",
    category: "exam",
    type: "pdf",
    durationEn: "12 pages",
    durationHi: "12 पृष्ठ",
    thumbnail: "https://images.pexels.com/photos/3822622/pexels-photo-3822622.jpeg?auto=compress&cs=tinysrgb&w=600",
  },
];

export default function ResourceHubPage({ language }: ResourceHubPageProps) {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const getText = (en: string, hi: string) => (language === "en" ? en : hi);

  // Debounce search input for smooth INP
  useEffect(() => {
    const timer = window.setTimeout(() => setSearchTerm(searchInput.trim().toLowerCase()), 180);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const categories = [
    { id: "all", name: getText("All", "सभी"), icon: BookOpen },
    { id: "stress", name: getText("Stress", "तनाव"), icon: Brain },
    { id: "sleep", name: getText("Sleep", "नींद"), icon: Moon },
    { id: "exam", name: getText("Exam Prep", "परीक्षा"), icon: BookOpen },
    { id: "meditation", name: getText("Meditation", "ध्यान"), icon: Heart },
  ];

  const filteredResources = useMemo(() => {
    return RESOURCES.filter((item) => {
      const matchesCat = selectedCategory === "all" || item.category === selectedCategory;
      if (!matchesCat) return false;
      if (!searchTerm) return true;
      return (
        item.titleEn.toLowerCase().includes(searchTerm) ||
        item.titleHi.toLowerCase().includes(searchTerm) ||
        item.descriptionEn.toLowerCase().includes(searchTerm) ||
        item.descriptionHi.toLowerCase().includes(searchTerm)
      );
    });
  }, [selectedCategory, searchTerm]);

  const getTypeIcon = (type: ResourceItem["type"]) => {
    if (type === "video") return Play;
    if (type === "audio") return Headphones;
    return Download;
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-8">
          <h1 className="text-3xl font-semibold text-slate-900 tracking-tight">
            {getText("Resource Hub", "संसाधन केंद्र")}
          </h1>
          <p className="mt-2 text-slate-600">
            {getText(
              "Practical, evidence-informed guides and videos to support your daily wellbeing.",
              "दैनिक मानसिक स्वास्थ्य को बेहतर बनाने के लिए व्यावहारिक गाइड और वीडियो।"
            )}
          </p>
        </div>

        {/* Search + Filter */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const Icon = cat.icon;
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium border transition-colors ${
                    isSelected
                      ? "bg-teal-700 text-white border-teal-700"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{cat.name}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={getText("Search resources...", "संसाधन खोजें...")}
              aria-label={getText("Search resources", "संसाधन खोजें")}
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-8 py-2 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Grid */}
        {filteredResources.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl text-center py-14 px-6">
            <BookOpen className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h2 className="text-base font-semibold text-slate-800">
              {getText("No resources match your search", "कोई संसाधन नहीं मिला")}
            </h2>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("all");
                setSearchInput("");
              }}
              className="mt-4 text-sm font-medium text-teal-700 hover:underline"
            >
              {getText("Reset filters", "फ़िल्टर रीसेट करें")}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredResources.map((item) => {
              const TypeIcon = getTypeIcon(item.type);
              const title = getText(item.titleEn, item.titleHi);
              const description = getText(item.descriptionEn, item.descriptionHi);
              const duration = getText(item.durationEn, item.durationHi);
              return (
                <article
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col"
                >
                  <div className="relative aspect-video bg-slate-900">
                    {item.type === "video" && item.url ? (
                      <video
                        controls
                        preload="metadata"
                        className="w-full h-full object-cover"
                        aria-label={title}
                      >
                        <source src={item.url} type="video/mp4" />
                      </video>
                    ) : (
                      <>
                        <img
                          src={item.thumbnail}
                          alt={title}
                          loading="lazy"
                          className="w-full h-full object-cover opacity-85"
                        />
                        <div className="absolute inset-0 bg-slate-900/45 flex items-center justify-center">
                          <span className="inline-flex items-center gap-1.5 bg-white/95 text-slate-900 px-3 py-1.5 rounded-full text-xs font-medium">
                            <TypeIcon className="w-3.5 h-3.5" />
                            {item.url
                              ? getText("Open", "खोलें")
                              : getText("Coming soon", "जल्द उपलब्ध")}
                          </span>
                        </div>
                      </>
                    )}
                    <span className="absolute top-3 right-3 bg-slate-900/75 text-white px-2 py-0.5 rounded-md text-[11px] font-medium">
                      {duration}
                    </span>
                  </div>

                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-teal-700 uppercase tracking-wide mb-2">
                      <TypeIcon className="w-3.5 h-3.5" />
                      <span>{item.type}</span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 mb-1.5">{title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed flex-1">{description}</p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
