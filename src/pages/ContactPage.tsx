import React, { useState } from "react";
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  AlertTriangle,
  MessageCircle,
  Send,
  CheckCircle2,
  Shield,
  Loader2,
} from "lucide-react";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../components/Toast";
import { clampText, isValidEmail, isValidPhone } from "../utils/security";

interface ContactPageProps {
  language: "en" | "hi";
}

export default function ContactPage({ language }: ContactPageProps) {
  const { currentUser } = useAuth();
  const { showToast } = useToast();

  const [formData, setFormData] = useState({
    name: "",
    email: currentUser?.email ?? "",
    phone: "",
    subject: "",
    message: "",
    urgency: "normal",
  });
  const [submitting, setSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [error, setError] = useState("");

  const getText = (en: string, hi: string) => (language === "en" ? en : hi);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const name = clampText(formData.name, 120);
    const email = clampText(formData.email, 254);
    const phone = clampText(formData.phone, 25);
    const subject = clampText(formData.subject, 200);
    const message = clampText(formData.message, 4000);

    if (!name || !subject || !message) {
      setError(getText("Please complete all required fields.", "कृपया सभी आवश्यक फ़ील्ड भरें।"));
      return;
    }
    if (!isValidEmail(email)) {
      setError(getText("Please enter a valid email address.", "कृपया मान्य ईमेल पता दर्ज करें।"));
      return;
    }
    if (phone && !isValidPhone(phone)) {
      setError(getText("Please enter a valid phone number.", "कृपया मान्य फ़ोन नंबर दर्ज करें।"));
      return;
    }

    setSubmitting(true);
    try {
      await addDoc(collection(db, "contact_messages"), {
        name,
        email,
        phone,
        subject,
        message,
        urgency: formData.urgency,
        userId: currentUser?.uid ?? null,
        createdAt: serverTimestamp(),
      });

      setShowSuccess(true);
      showToast(getText("Message sent successfully.", "संदेश सफलतापूर्वक भेजा गया।"), "success");
    } catch {
      setError(
        getText(
          "Could not send your message right now. Please try again or call a helpline.",
          "अभी आपका संदेश भेजा नहीं जा सका। कृपया पुनः प्रयास करें या हेल्पलाइन पर कॉल करें।"
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (showSuccess) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 shadow-sm text-center animate-fade-in">
          <div className="w-14 h-14 bg-emerald-50 text-emerald-700 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-semibold text-slate-900 mb-2">
            {getText("Message Sent", "संदेश भेजा गया")}
          </h2>
          <p className="text-sm text-slate-600 mb-6 leading-relaxed">
            {getText(
              "Thank you for reaching out. Our team will respond within 24 hours. If you need immediate help, please call our emergency helpline.",
              "संपर्क करने के लिए धन्यवाद। हमारी टीम 24 घंटों के भीतर संपर्क करेगी। तत्काल सहायता के लिए हेल्पलाइन पर कॉल करें।"
            )}
          </p>
          <a
            href="tel:18005990019"
            className="block rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-sm text-rose-800 mb-6 hover:bg-rose-100 transition-colors"
          >
            <strong>{getText("Emergency:", "आपातकाल:")}</strong> 1800-599-0019
          </a>
          <button
            type="button"
            onClick={() => {
              setShowSuccess(false);
              setFormData({
                name: "",
                email: currentUser?.email ?? "",
                phone: "",
                subject: "",
                message: "",
                urgency: "normal",
              });
            }}
            className="w-full bg-teal-700 hover:bg-teal-800 text-white py-2.5 rounded-lg text-sm font-medium transition-colors"
          >
            {getText("Send another message", "दूसरा संदेश भेजें")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-8">
          <h1 className="text-3xl font-semibold text-slate-900 tracking-tight">
            {getText("Contact & Crisis Help", "संपर्क और संकट सहायता")}
          </h1>
          <p className="mt-2 text-slate-600">
            {getText(
              "Reach out for general inquiries, counselling support, or immediate crisis resources.",
              "सामान्य पूछताछ, परामर्श सहायता या तत्काल संकट संसाधनों के लिए संपर्क करें।"
            )}
          </p>
        </div>

        {/* Crisis Banner */}
        <div className="bg-rose-700 text-white rounded-2xl p-6 mb-8">
          <div className="flex items-start gap-3 mb-5">
            <AlertTriangle className="w-6 h-6 flex-shrink-0 mt-0.5 text-rose-200" />
            <div>
              <h2 className="text-lg font-semibold">
                {getText("Need immediate mental health support?", "क्या आपको तत्काल सहायता चाहिए?")}
              </h2>
              <p className="text-sm text-rose-100 mt-1">
                {getText(
                  "If you are in distress or having thoughts of self-harm, call a free 24/7 helpline right away.",
                  "यदि आप संकट में हैं या आत्म-हानि के विचार आ रहे हैं, तो तुरंत निःशुल्क 24/7 हेल्पलाइन पर कॉल करें।"
                )}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <a
              href="tel:18005990019"
              className="bg-rose-800/80 hover:bg-rose-800 rounded-xl p-4 transition-colors"
            >
              <p className="font-semibold text-lg">1800-599-0019</p>
              <p className="text-xs text-rose-100">{getText("National Helpline", "राष्ट्रीय हेल्पलाइन")}</p>
            </a>
            <a
              href="tel:14416"
              className="bg-rose-800/80 hover:bg-rose-800 rounded-xl p-4 transition-colors"
            >
              <p className="font-semibold text-lg">14416</p>
              <p className="text-xs text-rose-100">{getText("Tele-MANAS", "टेली-मानस")}</p>
            </a>
            <a
              href="tel:112"
              className="bg-rose-800/80 hover:bg-rose-800 rounded-xl p-4 transition-colors"
            >
              <p className="font-semibold text-lg">112</p>
              <p className="text-xs text-rose-100">{getText("Emergency Services", "आपातकालीन सेवाएं")}</p>
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Contact Form */}
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-2.5 mb-6">
              <MessageCircle className="w-5 h-5 text-teal-700" />
              <h2 className="text-xl font-semibold text-slate-900">
                {getText("Send us a message", "हमें संदेश भेजें")}
              </h2>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-name" className="block text-sm font-medium text-slate-700 mb-1">
                    {getText("Full name", "पूरा नाम")} *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    maxLength={120}
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-sm font-medium text-slate-700 mb-1">
                    {getText("Email address", "ईमेल पता")} *
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    maxLength={254}
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="contact-phone" className="block text-sm font-medium text-slate-700 mb-1">
                    {getText("Phone (optional)", "फ़ोन (वैकल्पिक)")}
                  </label>
                  <input
                    id="contact-phone"
                    type="tel"
                    maxLength={25}
                    placeholder="+91 XXXXX XXXXX"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                  />
                </div>
                <div>
                  <label htmlFor="contact-urgency" className="block text-sm font-medium text-slate-700 mb-1">
                    {getText("Urgency", "प्राथमिकता")}
                  </label>
                  <select
                    id="contact-urgency"
                    value={formData.urgency}
                    onChange={(e) => setFormData({ ...formData, urgency: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                  >
                    <option value="low">{getText("Low — General inquiry", "कम — सामान्य पूछताछ")}</option>
                    <option value="normal">{getText("Normal — Reply within 24 hours", "सामान्य — 24 घंटों में जवाब")}</option>
                    <option value="high">{getText("High — Reply within 4 hours", "उच्च — 4 घंटों में जवाब")}</option>
                    <option value="urgent">{getText("Urgent — Please call helpline", "तत्काल — कृपया हेल्पलाइन पर कॉल करें")}</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="contact-subject" className="block text-sm font-medium text-slate-700 mb-1">
                  {getText("Subject", "विषय")} *
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  maxLength={200}
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                />
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-sm font-medium text-slate-700 mb-1">
                  {getText("Message", "संदेश")} *
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  maxLength={4000}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 resize-y"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white px-6 py-2.5 rounded-lg text-sm font-medium transition-colors"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>{getText("Send Message", "संदेश भेजें")}</span>
              </button>
            </form>
          </div>

          {/* Right Column — Office Info & Confidentiality */}
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
              <h3 className="text-base font-semibold text-slate-900">
                {getText("Support Office", "सहायता कार्यालय")}
              </h3>
              <div className="space-y-4 text-sm text-slate-600">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-teal-700 mt-0.5 flex-shrink-0" />
                  <p>
                    {getText(
                      "Student Welfare Cell, Higher Education Department, Jammu & Kashmir",
                      "छात्र कल्याण प्रकोष्ठ, उच्च शिक्षा विभाग, जम्मू और कश्मीर"
                    )}
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-teal-700 mt-0.5 flex-shrink-0" />
                  <p>support@swasthamanas.edu.in</p>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-teal-700 mt-0.5 flex-shrink-0" />
                  <p>1800-599-0019 / 14416</p>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-teal-700 mt-0.5 flex-shrink-0" />
                  <p>
                    {getText(
                      "Office hours: Mon–Sat, 9:00 AM – 6:00 PM IST. Crisis lines operate 24/7.",
                      "कार्यालय समय: सोम–शनि, सुबह 9:00 – शाम 6:00 बजे। संकट हेल्पलाइन 24/7 उपलब्ध हैं।"
                    )}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-teal-50 border border-teal-200 rounded-2xl p-6">
              <div className="flex items-center gap-2 text-teal-900 font-semibold text-sm mb-2">
                <Shield className="w-4 h-4" />
                <span>{getText("Confidentiality Notice", "गोपनीयता सूचना")}</span>
              </div>
              <p className="text-xs text-teal-900/80 leading-relaxed">
                {getText(
                  "Messages submitted here are accessible only to authorized counsellors and administrators. Never share passwords or financial details.",
                  "यहाँ भेजे गए संदेश केवल अधिकृत परामर्शदाताओं और प्रशासकों के लिए उपलब्ध होते हैं। कृपया पासवर्ड या वित्तीय जानकारी साझा न करें।"
                )}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
