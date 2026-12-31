import React, { useState } from "react";
import { Calendar, Clock, User, Phone, Video, CheckCircle2, Loader2, Lock } from "lucide-react";
import { addDoc, collection, serverTimestamp, Timestamp } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../components/Toast";
import { clampText, isValidEmail, isValidPhone } from "../utils/security";
import VideoCallCreate from "../components/VideoCallCreate";
import MessageSection from "./MessageSection";
import { Page } from "../types/Page";

interface BookingPageProps {
  language: "en" | "hi";
  onNavigate?: (page: Page) => void;
}

const SERVICE_STYLES = {
  counsellor: {
    selected: "border-teal-600 bg-teal-50/70",
    iconActive: "bg-teal-700 text-white",
  },
  helpline: {
    selected: "border-emerald-600 bg-emerald-50/70",
    iconActive: "bg-emerald-700 text-white",
  },
  teleconsult: {
    selected: "border-slate-700 bg-slate-100",
    iconActive: "bg-slate-800 text-white",
  },
} as const;

export default function BookingPage({ language, onNavigate }: BookingPageProps) {
  const { currentUser } = useAuth();
  const { showToast } = useToast();

  const [selectedService, setSelectedService] = useState<"counsellor" | "helpline" | "teleconsult">("counsellor");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    studentId: "",
    email: currentUser?.email ?? "",
    phone: "",
    concerns: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [appointmentId, setAppointmentId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const getText = (en: string, hi: string) => (language === "en" ? en : hi);

  const serviceOptions = [
    {
      id: "counsellor" as const,
      title: getText("Professional Counsellor", "व्यावसायिक परामर्शदाता"),
      description: getText(
        "One-on-one session with a certified counsellor",
        "प्रमाणित परामर्शदाता के साथ व्यक्तिगत सत्र"
      ),
      duration: getText("45 min", "45 मिनट"),
      icon: User,
    },
    {
      id: "helpline" as const,
      title: getText("Helpline Call", "हेल्पलाइन कॉल"),
      description: getText(
        "Supportive call with a trained listener",
        "प्रशिक्षित स्वयंसेवक के साथ सहायता कॉल"
      ),
      duration: getText("30 min", "30 मिनट"),
      icon: Phone,
    },
    {
      id: "teleconsult" as const,
      title: getText("Video Consultation", "वीडियो परामर्श"),
      description: getText(
        "Private online video session",
        "निजी ऑनलाइन वीडियो सत्र"
      ),
      duration: getText("60 min", "60 मिनट"),
      icon: Video,
    },
  ];

  const timeSlots = ["09:00", "10:00", "11:00", "12:00", "14:00", "15:00", "16:00", "17:00", "18:00"];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!currentUser) {
      setError(
        getText(
          "Please sign in first so your booking remains private and linked to your account.",
          "कृपया पहले लॉगिन करें ताकि आपकी बुकिंग सुरक्षित और निजी रहे।"
        )
      );
      return;
    }

    const email = clampText(formData.email, 254);
    const phone = clampText(formData.phone, 25);

    if (!selectedDate || !selectedTime) {
      setError(getText("Please select a preferred date and time.", "कृपया दिनांक और समय चुनें।"));
      return;
    }
    if (!isValidEmail(email)) {
      setError(getText("Please enter a valid email address.", "कृपया मान्य ईमेल पता दर्ज करें।"));
      return;
    }
    if (!isValidPhone(phone)) {
      setError(getText("Please enter a valid phone number.", "कृपया मान्य फ़ोन नंबर दर्ज करें।"));
      return;
    }

    setSubmitting(true);
    try {
      const docRef = await addDoc(collection(db, "booking_slot"), {
        userId: currentUser.uid,
        serviceType: selectedService,
        date: Timestamp.fromDate(new Date(selectedDate)),
        time: selectedTime,
        name: clampText(formData.name, 120),
        studentId: clampText(formData.studentId, 60) || currentUser.uid,
        email,
        phone,
        concerns: clampText(formData.concerns, 2000),
        status: "pending",
        createdAt: serverTimestamp(),
      });
      setAppointmentId(docRef.id);
      setShowSuccess(true);
      showToast(getText("Booking confirmed!", "बुकिंग की पुष्टि हुई!"), "success");
    } catch {
      setError(
        getText(
          "Failed to save booking. Please try again.",
          "बुकिंग सहेजने में विफल। पुनः प्रयास करें।"
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (showSuccess && appointmentId) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-slate-50 py-12 px-4">
        <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6 animate-fade-in">
          <div className="text-center">
            <div className="w-14 h-14 bg-emerald-50 text-emerald-700 rounded-full flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-semibold text-slate-900">
              {getText("Booking Confirmed", "बुकिंग पुष्ट हो गई")}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {getText(
                "Your confidential session has been scheduled.",
                "आपका गोपनीय सत्र निर्धारित हो गया है।"
              )}
            </p>
          </div>

          <div className="bg-teal-50 border border-teal-200 rounded-xl p-4 text-sm text-teal-900 flex flex-col sm:flex-row sm:justify-between gap-2">
            <p>
              <strong>{getText("Date & Time:", "दिनांक और समय:")}</strong> {selectedDate} • {selectedTime}
            </p>
            <p>
              <strong>{getText("Session ID:", "सत्र आईडी:")}</strong>{" "}
              <code className="font-mono">{appointmentId}</code>
            </p>
          </div>

          <VideoCallCreate roomId={appointmentId} />

          <MessageSection studentId={currentUser?.uid || appointmentId} />

          <button
            type="button"
            onClick={() => {
              setShowSuccess(false);
              setAppointmentId(null);
            }}
            className="w-full sm:w-auto bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors"
          >
            {getText("Book another session", "अन्य सत्र बुक करें")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-8">
          <h1 className="text-3xl font-semibold text-slate-900 tracking-tight">
            {getText("Confidential Booking", "गोपनीय बुकिंग")}
          </h1>
          <p className="mt-2 text-slate-600">
            {getText(
              "Schedule a private session with a counsellor or trained listener.",
              "परामर्शदाता या प्रशिक्षित स्वयंसेवक के साथ निजी सत्र बुक करें।"
            )}
          </p>
        </div>

        {!currentUser && (
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 flex-shrink-0" />
              <span>
                {getText(
                  "Sign in to keep your booking private and access video calls.",
                  "अपनी बुकिंग निजी रखने और वीडियो कॉल का उपयोग करने के लिए लॉगिन करें।"
                )}
              </span>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate("login")}
                className="font-medium underline whitespace-nowrap self-start sm:self-auto"
              >
                {getText("Sign in", "लॉगिन करें")}
              </button>
            )}
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          {/* Service selection */}
          <div className="p-6 border-b border-slate-200">
            <h2 className="text-base font-semibold text-slate-900 mb-4">
              {getText("1. Select service type", "1. सेवा प्रकार चुनें")}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {serviceOptions.map((service) => {
                const Icon = service.icon;
                const isSelected = selectedService === service.id;
                const style = SERVICE_STYLES[service.id];
                return (
                  <button
                    key={service.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedService(service.id)}
                    className={`p-4 rounded-xl border-2 text-left transition-all ${
                      isSelected ? style.selected : "border-slate-200 hover:border-slate-300 bg-white"
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${
                        isSelected ? style.iconActive : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <h3 className="font-semibold text-sm text-slate-900">{service.title}</h3>
                    <p className="text-xs text-slate-600 mt-1">{service.description}</p>
                    <span className="inline-block mt-2 text-[11px] font-medium text-slate-500">
                      {service.duration}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-5" noValidate>
            <h2 className="text-base font-semibold text-slate-900">
              {getText("2. Choose time & contact details", "2. समय और संपर्क विवरण चुनें")}
            </h2>

            {error && (
              <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
                {error}
              </div>
            )}

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="booking-date" className="block text-sm font-medium text-slate-700 mb-1">
                  <Calendar className="inline w-4 h-4 mr-1 text-slate-500" />
                  {getText("Preferred Date", "पसंदीदा दिनांक")} *
                </label>
                <input
                  id="booking-date"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  min={new Date().toISOString().split("T")[0]}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                />
              </div>
              <div>
                <label htmlFor="booking-time" className="block text-sm font-medium text-slate-700 mb-1">
                  <Clock className="inline w-4 h-4 mr-1 text-slate-500" />
                  {getText("Preferred Time", "पसंदीदा समय")} *
                </label>
                <select
                  id="booking-time"
                  value={selectedTime}
                  onChange={(e) => setSelectedTime(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                >
                  <option value="">{getText("Select time slot", "समय चुनें")}</option>
                  {timeSlots.map((time) => (
                    <option key={time} value={time}>
                      {time}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="booking-name" className="block text-sm font-medium text-slate-700 mb-1">
                  {getText("Name (optional)", "नाम (वैकल्पिक)")}
                </label>
                <input
                  id="booking-name"
                  type="text"
                  maxLength={120}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                />
              </div>
              <div>
                <label htmlFor="booking-student-id" className="block text-sm font-medium text-slate-700 mb-1">
                  {getText("Student ID (optional)", "छात्र ID (वैकल्पिक)")}
                </label>
                <input
                  id="booking-student-id"
                  type="text"
                  maxLength={60}
                  value={formData.studentId}
                  onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="booking-email" className="block text-sm font-medium text-slate-700 mb-1">
                  {getText("Email", "ईमेल")} *
                </label>
                <input
                  id="booking-email"
                  type="email"
                  maxLength={254}
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                />
              </div>
              <div>
                <label htmlFor="booking-phone" className="block text-sm font-medium text-slate-700 mb-1">
                  {getText("Phone", "फ़ोन")} *
                </label>
                <input
                  id="booking-phone"
                  type="tel"
                  maxLength={25}
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  required
                  placeholder="+91 XXXXX XXXXX"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                />
              </div>
            </div>

            <div>
              <label htmlFor="booking-concerns" className="block text-sm font-medium text-slate-700 mb-1">
                {getText("Brief notes (optional)", "संक्षिप्त विवरण (वैकल्पिक)")}
              </label>
              <textarea
                id="booking-concerns"
                rows={3}
                maxLength={2000}
                value={formData.concerns}
                onChange={(e) => setFormData({ ...formData, concerns: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 resize-y"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !currentUser}
              className="w-full inline-flex items-center justify-center gap-2 bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white py-3 rounded-lg text-sm font-medium transition-colors"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {getText("Confirm Booking", "बुकिंग की पुष्टि करें")}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
