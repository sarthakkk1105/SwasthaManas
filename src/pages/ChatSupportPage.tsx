import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Shield, Clock } from 'lucide-react';
import { CRISIS_HELPLINES, detectCrisisMessage } from "../utils/security";
import { collection, query, orderBy, getDocs, limit, addDoc } from "firebase/firestore";
import { db } from "../firebase";

console.log("Firestore limit loaded?", typeof limit);


interface ChatSupportPageProps {
  language: 'en' | 'hi';
}

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
}

export default function ChatSupportPage({ language = 'en' }: ChatSupportPageProps) {

  // ---------------- STATE ----------------
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const getText = (en: string, hi: string) => (language === "en" ? en : hi);

  // ---------------- SCROLL ----------------
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };
  useEffect(() => scrollToBottom(), [messages]);

  // ---------------- FIRESTORE: Fetch History ----------------
  const fetchHistory = async () => {
    try {
      const q = query(
        collection(db, "chat"),
        orderBy("timestamp", "asc"),
        limit(50)
      );

      const snapshot = await getDocs(q);

      const loadedMessages = snapshot.docs.map((doc) => ({
        id: doc.id,
        text: doc.data().text,
        sender: doc.data().sender,
        timestamp: doc.data().timestamp.toDate(),
      }));

      setMessages(loadedMessages);
    } catch (err) {
      console.error("fetch history error:", err);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  // ---------------- FIRESTORE: Save Message ----------------
  const saveMessage = async (msg: Message) => {
    try {
      await addDoc(collection(db, "chat"), {
        text: msg.text,
        sender: msg.sender,
        timestamp: msg.timestamp,
      });
    } catch (err) {
      console.log("save error:", err);
    }
  };

  // ---------------- SECURE BACKEND AI PROXY ----------------
  const generateBotResponse = async (userMessage: string): Promise<string> => {
    if (detectCrisisMessage(userMessage)) {
      const lines = CRISIS_HELPLINES.map((h) => `• ${h.name}: ${h.number}`).join("\n");
      return language === "en"
        ? `Please reach out for immediate support — free 24/7 helplines:\n${lines}`
        : `कृपया तुरंत निःशुल्क 24/7 हेल्पलाइन से संपर्क करें:\n${lines}`;
    }

    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: userMessage, language, history: [] }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || "AI request failed");
    }
    return data.reply || "";
  };

  // ---------------- SEND MESSAGE ----------------
  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      text: inputMessage,
      sender: "user",
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    saveMessage(userMsg);

    setInputMessage("");
    setIsTyping(true);

    try {
      const botText = await generateBotResponse(userMsg.text);

      const botMsg: Message = {
        id: (Date.now() + 1).toString(),
        text: botText,
        sender: "bot",
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, botMsg]);
      saveMessage(botMsg);

    } catch (err) {
      console.log("bot error:", err);
    }

    setIsTyping(false);
  };

  // ---------------- UI ----------------
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">

        {/* Header */}
        <div className="bg-white rounded-t-xl p-6 shadow border-b">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-full bg-gradient-to-r from-blue-500 to-green-500 flex items-center justify-center">
              <Bot className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">
                {getText("AI Mental Health Support", "AI मानसिक स्वास्थ्य सहायता")}
              </h1>
              <p className="text-gray-600">
                {getText("You're not alone.", "आप अकेले नहीं हैं।")}
              </p>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div className="bg-white h-96 overflow-y-auto p-6 space-y-4 shadow">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}>
              <div
                className={`px-4 py-2 rounded-lg max-w-xs ${
                  msg.sender === "user" ? "bg-blue-500 text-white" : "bg-blue-50"
                }`}
              >
                <p>{msg.text}</p>
                <p className="text-xs mt-1 opacity-70">
                  {msg.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
            </div>
          ))}

          {isTyping && (
            <div className="text-gray-500">MindCare is typing…</div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="bg-white rounded-b-xl p-4 border-t shadow">
          <div className="flex space-x-4">
            <textarea
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSendMessage()}
              className="flex-1 border rounded-lg px-4 py-2"
              placeholder={getText("Type your message...", "अपना संदेश टाइप करें…")}
              rows={2}
            />
            <button
              onClick={handleSendMessage}
              className="bg-blue-500 text-white px-6 py-2 rounded-lg"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
