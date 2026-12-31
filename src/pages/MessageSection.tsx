import React, { useEffect, useState } from "react";
import { db } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";
import { clampText, extractSafeLink } from "../utils/security";
import { Send, MessageSquare } from "lucide-react";

interface Message {
  id: string;
  sender: string;
  text: string;
  ownerId?: string;
}

export default function MessageSection({ studentId }: { studentId: string }) {
  const { currentUser, role } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMsg, setNewMsg] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!currentUser || !studentId) return;

    const q = query(
      collection(db, "messages"),
      where("studentId", "==", studentId),
      orderBy("timestamp", "asc")
    );

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...(docSnap.data() as Omit<Message, "id">),
        }));
        setMessages(list);
      },
      () => {
        setError("Unable to load messages right now.");
      }
    );

    return () => unsub();
  }, [currentUser, studentId]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!currentUser) {
      setError("Please sign in to send messages.");
      return;
    }

    const text = clampText(newMsg, 2000);
    if (!text) return;

    setSending(true);
    try {
      await addDoc(collection(db, "messages"), {
        studentId,
        ownerId: currentUser.uid,
        sender: role === "counsellor" || role === "admin" ? "Counsellor" : "Student",
        text,
        timestamp: serverTimestamp(),
      });
      setNewMsg("");
    } catch {
      setError("Message could not be sent. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mt-6 border-t border-slate-200 pt-5 text-left">
      <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
        <MessageSquare className="w-4 h-4 text-teal-700" />
        Session Messages
      </h3>

      {error && (
        <p role="alert" className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 mb-3">
          {error}
        </p>
      )}

      <div className="max-h-56 overflow-y-auto border border-slate-200 rounded-xl p-3 mb-3 bg-slate-50 space-y-2">
        {messages.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-4">
            No messages yet. Share a question or call ID here.
          </p>
        ) : (
          messages.map((msg) => {
            const safeUrl = extractSafeLink(msg.text);
            return (
              <div key={msg.id} className="text-sm text-slate-800">
                <span className="font-medium text-slate-900">{msg.sender}:</span>{" "}
                {safeUrl ? (
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-teal-700 underline break-all"
                  >
                    {safeUrl}
                  </a>
                ) : (
                  <span className="break-words">{msg.text}</span>
                )}
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={sendMessage} className="flex gap-2">
        <input
          value={newMsg}
          onChange={(e) => setNewMsg(e.target.value)}
          maxLength={2000}
          placeholder="Type a message or paste Call ID"
          aria-label="Session message"
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
        />
        <button
          type="submit"
          disabled={sending || !newMsg.trim()}
          className="inline-flex items-center gap-1.5 bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          <Send className="w-4 h-4" />
          <span className="sr-only sm:not-sr-only">Send</span>
        </button>
      </form>
    </div>
  );
}
