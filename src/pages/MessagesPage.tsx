import React, { useEffect, useRef, useState } from "react";
import { db } from "../firebase";
import {
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { clampText, extractSafeLink } from "../utils/security";
import { MessageCircle, Send } from "lucide-react";

interface Message {
  id: string;
  senderId: string;
  text: string;
  timestamp?: { toDate?: () => Date };
}

interface MessagesPageProps {
  userId: string;
  conversationId: string;
}

export default function MessagesPage({ userId, conversationId }: MessagesPageProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!conversationId) {
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, "messages", conversationId, "chat"),
      orderBy("timestamp", "asc")
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const msgs: Message[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            senderId: String(data.senderId ?? ""),
            text: String(data.text ?? ""),
            timestamp: data.timestamp,
          };
        });
        setMessages(msgs);
        setLoading(false);
      },
      () => {
        setError("Unable to load messages. Check your permissions or connection.");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [conversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const text = clampText(newMessage, 2000);
    if (!text || !userId || !conversationId) return;

    setSending(true);
    try {
      await addDoc(collection(db, "messages", conversationId, "chat"), {
        senderId: userId,
        text,
        timestamp: serverTimestamp(),
      });
      setNewMessage("");
    } catch {
      setError("Failed to send message. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
            <MessageCircle className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-semibold text-slate-900">Private Messages</h1>
            <p className="text-xs text-slate-500">Scoped to your authenticated account</p>
          </div>
        </div>

        {error && (
          <div role="alert" className="mx-6 mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm text-rose-800">
            {error}
          </div>
        )}

        <div className="h-96 overflow-y-auto px-6 py-4 space-y-3 bg-slate-50">
          {loading ? (
            <div className="space-y-3 animate-pulse">
              <div className="h-10 bg-slate-200 rounded-xl w-2/3" />
              <div className="h-10 bg-slate-200 rounded-xl w-1/2 ml-auto" />
              <div className="h-10 bg-slate-200 rounded-xl w-3/5" />
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-slate-500">
              No messages yet. Start a private conversation below.
            </div>
          ) : (
            messages.map((msg) => {
              const isOwn = msg.senderId === userId;
              const safeUrl = extractSafeLink(msg.text);
              return (
                <div
                  key={msg.id}
                  className={`flex ${isOwn ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-xs ${
                      isOwn
                        ? "bg-teal-700 text-white"
                        : "bg-white border border-slate-200 text-slate-800"
                    }`}
                  >
                    {safeUrl ? (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`underline break-all ${isOwn ? "text-teal-100" : "text-teal-700"}`}
                      >
                        {safeUrl}
                      </a>
                    ) : (
                      <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={sendMessage} className="p-4 border-t border-slate-200 bg-white flex gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            maxLength={2000}
            aria-label="Type a message"
            className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            placeholder="Write a confidential message..."
          />
          <button
            type="submit"
            disabled={sending || !newMessage.trim()}
            className="inline-flex items-center gap-1.5 bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
          >
            <Send className="w-4 h-4" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
