import React, { useState, useEffect, useRef } from "react";
import {
  MessageSquare,
  ThumbsUp,
  Reply,
  Clock,
  Shield,
  Plus,
  Users,
  X,
  Loader2,
} from "lucide-react";
import {
  collection,
  addDoc,
  query,
  orderBy,
  serverTimestamp,
  onSnapshot,
  updateDoc,
  doc,
  setDoc,
  getDoc,
  increment,
  Unsubscribe,
} from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../contexts/AuthContext";
import { useToast } from "../components/Toast";
import { clampText } from "../utils/security";
import { Page } from "../types/Page";

interface ForumPageProps {
  language: "en" | "hi";
  onNavigate?: (page: Page) => void;
}

interface ForumPost {
  id: string;
  title: string;
  content: string;
  author: string;
  isAnonymous: boolean;
  timestamp: Date;
  likes: number;
  replies: number;
  category: string;
}

interface ReplyType {
  id: string;
  content: string;
  author: string;
  timestamp: Date;
}

const BADGE_CLASSES: Record<string, string> = {
  exam: "bg-rose-50 text-rose-700 border-rose-200",
  relationships: "bg-amber-50 text-amber-700 border-amber-200",
  anxiety: "bg-sky-50 text-sky-700 border-sky-200",
  depression: "bg-indigo-50 text-indigo-700 border-indigo-200",
  general: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

export default function ForumPage({ language, onNavigate }: ForumPageProps) {
  const { currentUser } = useAuth();
  const { showToast } = useToast();

  const [selectedCategory, setSelectedCategory] = useState("all");
  const [showNewPostModal, setShowNewPostModal] = useState(false);
  const [newPost, setNewPost] = useState({
    title: "",
    content: "",
    category: "general",
    isAnonymous: true,
  });
  const [forumPosts, setForumPosts] = useState<ForumPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [replyContent, setReplyContent] = useState<Record<string, string>>({});
  const [replies, setReplies] = useState<Record<string, ReplyType[]>>({});
  const [showReplies, setShowReplies] = useState<Record<string, boolean>>({});
  const replyUnsubscribers = useRef<Record<string, Unsubscribe>>({});

  const getText = (en: string, hi: string) => (language === "en" ? en : hi);

  const categories = [
    { id: "all", name: getText("All Topics", "सभी विषय") },
    { id: "exam", name: getText("Exam Stress", "परीक्षा तनाव") },
    { id: "relationships", name: getText("Relationships", "रिश्ते") },
    { id: "anxiety", name: getText("Anxiety Help", "चिंता सहायता") },
    { id: "depression", name: getText("Depression Support", "अवसाद सहायता") },
    { id: "general", name: getText("General", "सामान्य चर्चा") },
  ];

  // Clean up all reply listeners on unmount
  useEffect(() => {
    const subs = replyUnsubscribers.current;
    return () => {
      Object.values(subs).forEach((unsub) => unsub());
    };
  }, []);

  // Escape key closes modal
  useEffect(() => {
    if (!showNewPostModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowNewPostModal(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showNewPostModal]);

  useEffect(() => {
    const q = query(collection(db, "forumPosts"), orderBy("timestamp", "desc"));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setForumPosts(
          snapshot.docs.map((docSnap) => {
            const data = docSnap.data();
            return {
              id: docSnap.id,
              title: String(data.title ?? ""),
              content: String(data.content ?? ""),
              author: String(data.author ?? "Anonymous"),
              isAnonymous: Boolean(data.isAnonymous),
              likes: Number(data.likes ?? 0),
              replies: Number(data.replies ?? 0),
              category: String(data.category ?? "general"),
              timestamp: data.timestamp?.toDate?.() || new Date(),
            };
          })
        );
        setLoading(false);
      },
      () => {
        setError(getText("Unable to load forum posts right now.", "अभी फोरम पोस्ट लोड नहीं हो सकीं।"));
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const filteredPosts =
    selectedCategory === "all"
      ? forumPosts
      : forumPosts.filter((post) => post.category === selectedCategory);

  const checkToxicityLazy = async (text: string): Promise<boolean> => {
    try {
      const { isTextToxic } = await import("../utils/toxicityFilter");
      return await isTextToxic(text);
    } catch {
      return false;
    }
  };

  const requireAuth = () => {
    if (currentUser) return true;
    showToast(getText("Please sign in to participate in the forum.", "फोरम में भाग लेने के लिए लॉगिन करें।"), "info");
    if (onNavigate) onNavigate("login");
    return false;
  };

  const handleSubmitPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireAuth() || !currentUser) return;

    const title = clampText(newPost.title, 180);
    const content = clampText(newPost.content, 4000);
    if (!title || !content) return;

    setSubmitting(true);
    try {
      const toxic = await checkToxicityLazy(`${title} ${content}`);
      if (toxic) {
        showToast(
          getText(
            "Your post may contain harmful language. Please revise it gently.",
            "आपकी पोस्ट में अनुचित भाषा हो सकती है। कृपया इसे संशोधित करें।"
          ),
          "error"
        );
        return;
      }

      await addDoc(collection(db, "forumPosts"), {
        title,
        content,
        category: newPost.category,
        isAnonymous: newPost.isAnonymous,
        authorId: currentUser.uid,
        author: newPost.isAnonymous ? getText("Anonymous", "अज्ञात") : "Student",
        timestamp: serverTimestamp(),
        likes: 0,
        replies: 0,
      });

      setNewPost({ title: "", content: "", category: "general", isAnonymous: true });
      setShowNewPostModal(false);
      showToast(getText("Post shared with the community.", "पोस्ट साझा की गई।"), "success");
    } catch {
      showToast(getText("Failed to publish post. Try again.", "पोस्ट प्रकाशित नहीं हो सकी।"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLikePost = async (postId: string) => {
    if (!requireAuth() || !currentUser) return;
    try {
      const likeRef = doc(db, "forumPosts", postId, "likes", currentUser.uid);
      const likeSnap = await getDoc(likeRef);
      if (!likeSnap.exists()) {
        await setDoc(likeRef, { likedAt: serverTimestamp() });
        await updateDoc(doc(db, "forumPosts", postId), { likes: increment(1) });
      }
    } catch {
      showToast(getText("Could not record like.", "लाइक दर्ज नहीं हो सका।"), "error");
    }
  };

  const loadReplies = (postId: string) => {
    if (replyUnsubscribers.current[postId]) return;
    const repliesRef = collection(db, "forumPosts", postId, "replies");
    const q = query(repliesRef, orderBy("timestamp", "asc"));

    const unsub = onSnapshot(q, (snapshot) => {
      setReplies((prev) => ({
        ...prev,
        [postId]: snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            content: String(data.content ?? ""),
            author: String(data.author ?? "Student"),
            timestamp: data.timestamp?.toDate?.() || new Date(),
          };
        }),
      }));
    });

    replyUnsubscribers.current[postId] = unsub;
  };

  const handleSubmitReply = async (postId: string) => {
    if (!requireAuth() || !currentUser) return;
    const content = clampText(replyContent[postId] || "", 2000);
    if (!content) return;

    try {
      const toxic = await checkToxicityLazy(content);
      if (toxic) {
        showToast(
          getText(
            "Your reply may contain harmful language. Please revise it.",
            "आपके उत्तर में अनुचित भाषा हो सकती है।"
          ),
          "error"
        );
        return;
      }

      await addDoc(collection(db, "forumPosts", postId, "replies"), {
        content,
        authorId: currentUser.uid,
        author: "Student",
        timestamp: serverTimestamp(),
      });
      await updateDoc(doc(db, "forumPosts", postId), { replies: increment(1) });
      setReplyContent((prev) => ({ ...prev, [postId]: "" }));
      showToast(getText("Reply posted.", "उत्तर पोस्ट किया गया।"), "success");
    } catch {
      showToast(getText("Could not post reply.", "उत्तर पोस्ट नहीं हो सका।"), "error");
    }
  };

  const formatTimeAgo = (date: Date) => {
    const diffHours = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60));
    if (diffHours < 1) return getText("Just now", "अभी");
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${Math.floor(diffHours / 24)}d ago`;
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-semibold text-slate-900 tracking-tight">
            {getText("Peer Support Forum", "साथी सहायता फोरम")}
          </h1>
          <p className="mt-2 text-slate-600">
            {getText(
              "A safe, moderated space to share experiences and encourage one another.",
              "अनुभव साझा करने और एक-दूसरे का हौसला बढ़ाने के लिए एक सुरक्षित स्थान।"
            )}
          </p>
          <div className="flex flex-wrap gap-4 mt-4 text-xs font-medium text-teal-800">
            <span className="inline-flex items-center gap-1.5">
              <Shield className="w-4 h-4" />
              {getText("AI Toxicity Screening & Moderation", "सुरक्षा जांच और मॉडरेशन")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="w-4 h-4" />
              {getText("Anonymous Posting Supported", "गुमनाम पोस्टिंग उपलब्ध")}
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex flex-wrap gap-2">
            {categories.map((category) => {
              const isSelected = selectedCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => setSelectedCategory(category.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    isSelected
                      ? "bg-teal-700 text-white border-teal-700"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {category.name}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              if (requireAuth()) setShowNewPostModal(true);
            }}
            className="inline-flex items-center justify-center gap-1.5 bg-teal-700 hover:bg-teal-800 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {getText("New Post", "नई पोस्ट")}
          </button>
        </div>

        {error && (
          <div role="alert" className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white border border-slate-200 rounded-2xl p-6 animate-pulse space-y-3">
                <div className="h-4 bg-slate-200 rounded w-1/4" />
                <div className="h-5 bg-slate-200 rounded w-2/3" />
                <div className="h-4 bg-slate-200 rounded w-full" />
              </div>
            ))}
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl text-center py-14 px-6">
            <MessageSquare className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h2 className="text-base font-semibold text-slate-800">
              {getText("No posts in this category yet", "इस श्रेणी में अभी कोई पोस्ट नहीं है")}
            </h2>
            <p className="text-sm text-slate-500 mt-1 mb-5">
              {getText("Be the first to start a supportive conversation.", "पहली सकारात्मक चर्चा शुरू करें।")}
            </p>
            <button
              type="button"
              onClick={() => {
                if (requireAuth()) setShowNewPostModal(true);
              }}
              className="bg-teal-700 hover:bg-teal-800 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-colors"
            >
              {getText("Start Discussion", "चर्चा शुरू करें")}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredPosts.map((post) => {
              const badgeClass = BADGE_CLASSES[post.category] ?? BADGE_CLASSES.general;
              const categoryName = categories.find((c) => c.id === post.category)?.name ?? post.category;
              return (
                <article
                  key={post.id}
                  className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-medium text-sm">
                        {post.isAnonymous ? "?" : post.author.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-900">{post.author}</p>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <Clock className="w-3 h-3" />
                          <span>{formatTimeAgo(post.timestamp)}</span>
                        </div>
                      </div>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${badgeClass}`}>
                      {categoryName}
                    </span>
                  </div>

                  <h3 className="text-base font-semibold text-slate-900 mb-2">{post.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap break-words">
                    {post.content}
                  </p>

                  <div className="flex items-center gap-5 mt-4 pt-4 border-t border-slate-100 text-xs font-medium text-slate-600">
                    <button
                      type="button"
                      onClick={() => handleLikePost(post.id)}
                      className="inline-flex items-center gap-1.5 hover:text-teal-700 transition-colors"
                    >
                      <ThumbsUp className="w-4 h-4" />
                      <span>{post.likes}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!showReplies[post.id]) loadReplies(post.id);
                        setShowReplies((prev) => ({ ...prev, [post.id]: !prev[post.id] }));
                      }}
                      className="inline-flex items-center gap-1.5 hover:text-teal-700 transition-colors"
                    >
                      <Reply className="w-4 h-4" />
                      <span>
                        {post.replies} {getText("replies", "उत्तर")}
                      </span>
                    </button>
                  </div>

                  {showReplies[post.id] && (
                    <div className="mt-4 pt-4 border-t border-slate-100 space-y-3">
                      {replies[post.id]?.length ? (
                        replies[post.id].map((reply) => (
                          <div key={reply.id} className="border-l-2 border-teal-200 pl-3 py-1 text-sm">
                            <p className="text-xs font-medium text-slate-500">
                              {reply.author} • {formatTimeAgo(reply.timestamp)}
                            </p>
                            <p className="text-slate-700 mt-0.5 break-words">{reply.content}</p>
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-slate-500">{getText("No replies yet.", "अभी कोई उत्तर नहीं है।")}</p>
                      )}

                      <div className="flex gap-2 pt-2">
                        <input
                          type="text"
                          maxLength={2000}
                          value={replyContent[post.id] || ""}
                          onChange={(e) =>
                            setReplyContent((prev) => ({ ...prev, [post.id]: e.target.value }))
                          }
                          placeholder={getText("Write a supportive reply...", "सहानुभूतिपूर्ण उत्तर लिखें...")}
                          aria-label="Reply text"
                          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                        />
                        <button
                          type="button"
                          onClick={() => handleSubmitReply(post.id)}
                          className="bg-teal-700 hover:bg-teal-800 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                        >
                          {getText("Reply", "उत्तर")}
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {showNewPostModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-post-title"
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center z-50 p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowNewPostModal(false);
            }}
          >
            <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-xl animate-fade-in max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-5">
                <h2 id="new-post-title" className="text-lg font-semibold text-slate-900">
                  {getText("Create New Post", "नई पोस्ट बनाएं")}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowNewPostModal(false)}
                  aria-label={getText("Close dialog", "बंद करें")}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmitPost} className="space-y-4">
                <div>
                  <label htmlFor="post-title" className="block text-sm font-medium text-slate-700 mb-1">
                    {getText("Title", "शीर्षक")} *
                  </label>
                  <input
                    id="post-title"
                    type="text"
                    maxLength={180}
                    required
                    value={newPost.title}
                    onChange={(e) => setNewPost({ ...newPost, title: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="post-category" className="block text-sm font-medium text-slate-700 mb-1">
                    {getText("Category", "श्रेणी")}
                  </label>
                  <select
                    id="post-category"
                    value={newPost.category}
                    onChange={(e) => setNewPost({ ...newPost, category: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
                  >
                    {categories
                      .filter((c) => c.id !== "all")
                      .map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="post-content" className="block text-sm font-medium text-slate-700 mb-1">
                    {getText("Message", "संदेश")} *
                  </label>
                  <textarea
                    id="post-content"
                    rows={5}
                    maxLength={4000}
                    required
                    value={newPost.content}
                    onChange={(e) => setNewPost({ ...newPost, content: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm resize-y"
                  />
                </div>

                <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newPost.isAnonymous}
                    onChange={(e) => setNewPost({ ...newPost, isAnonymous: e.target.checked })}
                    className="rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                  />
                  <span>{getText("Post anonymously", "गुमनाम रूप से पोस्ट करें")}</span>
                </label>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowNewPostModal(false)}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    {getText("Cancel", "रद्द करें")}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white text-sm font-medium"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    {getText("Publish Post", "पोस्ट प्रकाशित करें")}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
