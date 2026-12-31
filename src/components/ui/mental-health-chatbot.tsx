"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@student/components/ui/button"
import { Card } from "@student/components/ui/card"
import { ScrollArea } from "@student/components/ui/scroll-area"

// --- 1. FIREBASE IMPORTS ---
// IMPORTANT: You must create a file (e.g., src/firebase.ts) that exports these:
// import { app } from "./firebase"
import { onAuthStateChanged, User } from "firebase/auth"
import { doc, setDoc, getDoc, collection, addDoc, query, where, orderBy, limit, getDocs, serverTimestamp } from "firebase/firestore"
import { auth, db } from "@student/firebase"
import { CRISIS_HELPLINES, detectCrisisMessage } from "@student/utils/security"

// --- 2. FIREBASE / GEMINI SERVICE FUNCTIONS (Internal to component for simplicity) ---

// Utility to create a user document in Firestore on first visit
async function initUser(user: User) {
  const userRef = doc(db, "users", user.uid);
  const docSnap = await getDoc(userRef);

  if (!docSnap.exists()) {
    console.log("Creating new user document in Firestore.");
    await setDoc(userRef, {
      uid: user.uid,
      email: user.email,
      createdAt: serverTimestamp(),
      role: "student",
    });
  }
}

// Utility to save a chat message to Firestore
async function saveChatMessage(uid: string, text: string, sender: "user" | "bot") {
  const ref = collection(db, "users", uid, "chats");
  await addDoc(ref, {
    text,
    sender,
    timestamp: serverTimestamp(),
  });
}

// Utility to get a response via the secure backend /api/chat proxy
async function getGeminiReply(
  message: string,
  history: { role: "user" | "model"; parts: { text: string }[] }[]
): Promise<string> {
  if (detectCrisisMessage(message)) {
    const lines = CRISIS_HELPLINES.map((h) => `• ${h.name}: ${h.number}`).join("\n");
    return `I'm really sorry you're carrying something so heavy right now. You don't have to face it alone — free, 24/7 confidential support is available immediately:\n${lines}`;
  }

  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, history, language: "en" }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `AI request failed with status ${res.status}`);
  }

  return (
    data?.reply ||
    "Sorry, I couldn’t understand that. The AI model returned an empty response."
  );
}

// ---------------------------------------------

interface Message {
  id: number
  text: string
  isBot: boolean
  timestamp: Date
  helplines?: { name: string; number: string }[]
}

interface Question {
  id: number
  question: string
  options: { value: number; label: string }[]
}

type QuestionnaireType = "PHQ9" | "GAD7" | "GHQ12"

interface QuestionnaireData {
  name: string
  emoji: string
  description: string
  questions: Question[]
  maxScore: number
  levels: { min: number; max: number; label: string; message: string }[]
}

const QUESTIONNAIRES: Record<QuestionnaireType, QuestionnaireData> = {
  PHQ9: {
    name: "Depression Check (PHQ-9)",
    emoji: "🧠",
    description: "9 questions about depression symptoms",
    maxScore: 27,
    questions: [
      { id: 1, question: "Little interest or pleasure in doing things", options: [{ value: 0, label: "Not at all (0)" }, { value: 1, label: "Several days (1)" }, { value: 2, label: "More than half the days (2)" }, { value: 3, label: "Nearly every day (3)" }]},
      { id: 2, question: "Feeling down, depressed, or hopeless", options: [{ value: 0, label: "Not at all (0)" }, { value: 1, label: "Several days (1)" }, { value: 2, label: "More than half the days (2)" }, { value: 3, label: "Nearly every day (3)" }]},
      { id: 3, question: "Trouble falling or staying asleep, or sleeping too much", options: [{ value: 0, label: "Not at all (0)" }, { value: 1, label: "Several days (1)" }, { value: 2, label: "More than half the days (2)" }, { value: 3, label: "Nearly every day (3)" }]},
      { id: 4, question: "Feeling tired or having little energy", options: [{ value: 0, label: "Not at all (0)" }, { value: 1, label: "Several days (1)" }, { value: 2, label: "More than half the days (2)" }, { value: 3, label: "Nearly every day (3)" }]},
      { id: 5, question: "Poor appetite or overeating", options: [{ value: 0, label: "Not at all (0)" }, { value: 1, label: "Several days (1)" }, { value: 2, label: "More than half the days (2)" }, { value: 3, label: "Nearly every day (3)" }]},
      { id: 6, question: "Feeling bad about yourself — or that you are a failure", options: [{ value: 0, label: "Not at all (0)" }, { value: 1, label: "Several days (1)" }, { value: 2, label: "More than half the days (2)" }, { value: 3, label: "Nearly every day (3)" }]},
      { id: 7, question: "Trouble concentrating on things", options: [{ value: 0, label: "Not at all (0)" }, { value: 1, label: "Several days (1)" }, { value: 2, "label": "More than half the days (2)" }, { value: 3, label: "Nearly every day (3)" }]},
      { id: 8, question: "Moving or speaking so slowly that others notice, or the opposite — restless", options: [{ value: 0, label: "Not at all (0)" }, { value: 1, label: "Several days (1)" }, { value: 2, "label": "More than half the days (2)" }, { value: 3, label: "Nearly every day (3)" }]},
      { id: 9, question: "Thoughts that you would be better off dead, or of hurting yourself", options: [{ value: 0, label: "Not at all (0)" }, { value: 1, label: "Several days (1)" }, { value: 2, label: "More than half the days (2)" }, { value: 3, label: "Nearly every day (3)" }]},
    ],
    levels: [
      { min: 0, max: 4, label: "Minimal", message: "🌸 You're doing well! Consider maintaining healthy habits like regular exercise, good sleep, and staying connected with loved ones." },
      { min: 5, max: 9, label: "Mild", message: "💙 You may be experiencing mild symptoms. Consider talking to a trusted friend, family member, or peer volunteer about how you're feeling." },
      { min: 10, max: 14, label: "Moderate", message: "🌱 You may be experiencing moderate symptoms. I recommend speaking with a counselor or mental health professional for support." },
      { min: 15, max: 19, label: "Moderately Severe", message: "🤗 You may be experiencing significant symptoms. Please consider scheduling an appointment with a mental health professional soon." },
      { min: 20, max: 27, label: "Severe", message: "🚨 You may be experiencing severe symptoms. Please reach out to a mental health professional or crisis helpline immediately for support." },
    ],
  },
  GAD7: {
    name: "Anxiety Check (GAD-7)",
    emoji: "😟",
    description: "7 questions about anxiety symptoms",
    maxScore: 21,
    questions: [
      { id: 1, question: "Feeling nervous, anxious, or on edge", options: [{ value: 0, label: "Not at all (0)" }, { value: 1, label: "Several days (1)" }, { value: 2, label: "More than half the days (2)" }, { value: 3, label: "Nearly every day (3)" }]},
      { id: 2, question: "Not being able to stop or control worrying", options: [{ value: 0, label: "Not at all (0)" }, { value: 1, label: "Several days (1)" }, { value: 2, label: "More than half the days (2)" }, { value: 3, label: "Nearly every day (3)" }]},
      { id: 3, question: "Worrying too much about different things", options: [{ value: 0, label: "Not at all (0)" }, { value: 1, label: "Several days (1)" }, { value: 2, label: "More than half the days (2)" }, { value: 3, label: "Nearly every day (3)" }]},
      { id: 4, question: "Trouble relaxing", options: [{ value: 0, label: "Not at all (0)" }, { value: 1, label: "Several days (1)" }, { value: 2, label: "More than half the days (2)" }, { value: 3, label: "Nearly every day (3)" }]},
      { id: 5, question: "Being so restless that it is hard to sit still", options: [{ value: 0, label: "Not at all (0)" }, { value: 1, label: "Several days (1)" }, { value: 2, label: "More than half the days (2)" }, { value: 3, label: "Nearly every day (3)" }]},
      { id: 6, question: "Becoming easily annoyed or irritable", options: [{ value: 0, label: "Not at all (0)" }, { value: 1, label: "Several days (1)" }, { value: 2, label: "More than half the days (2)" }, { value: 3, label: "Nearly every day (3)" }]},
      { id: 7, question: "Feeling afraid as if something awful might happen", options: [{ value: 0, label: "Not at all (0)" }, { value: 1, label: "Several days (1)" }, { value: 2, label: "More than half the days (2)" }, { value: 3, label: "Nearly every day (3)" }]},
    ],
    levels: [
      { min: 0, max: 4, label: "Minimal", message: "🌸 Your anxiety levels appear minimal. Keep up with healthy coping strategies like deep breathing and regular exercise." },
      { min: 5, max: 9, label: "Mild", message: "💙 You may be experiencing mild anxiety. Consider relaxation techniques and talking to someone you trust." },
      { min: 10, max: 14, label: "Moderate", message: "🌱 You may be experiencing moderate anxiety. Consider speaking with a counselor who can help you develop coping strategies." },
      { min: 15, max: 21, label: "Severe", message: "🚨 You may be experiencing severe anxiety. Please consider reaching out to a mental health professional for support and treatment options." },
    ],
  },
  GHQ12: {
    name: "General Health Check (GHQ-12)",
    emoji: "🌍",
    description: "12 questions about general mental health",
    maxScore: 36,
    questions: [
        { id: 1, question: "Able to concentrate", options: [{ value: 0, label: "Better than usual (0)" }, { value: 1, label: "Same as usual (1)" }, { value: 2, label: "Less than usual (2)" }, { value: 3, label: "Much less than usual (3)" }]},
        { id: 2, question: "Lost much sleep over worry", options: [{ value: 0, label: "Better than usual (0)" }, { value: 1, label: "Same as usual (1)" }, { value: 2, label: "Less than usual (2)" }, { value: 3, label: "Much less than usual (3)" }]},
        { id: 3, question: "Playing a useful part in life", options: [{ value: 0, label: "Better than usual (0)" }, { value: 1, label: "Same as usual (1)" }, { value: 2, label: "Less than usual (2)" }, { value: 3, label: "Much less than usual (3)" }]},
        { id: 4, question: "Capable of making decisions", options: [{ value: 0, label: "Better than usual (0)" }, { value: 1, label: "Same as usual (1)" }, { value: 2, label: "Less than usual (2)" }, { value: 3, label: "Much less than usual (3)" }]},
        { id: 5, question: "Felt constantly under strain", options: [{ value: 0, label: "Better than usual (0)" }, { value: 1, label: "Same as usual (1)" }, { value: 2, label: "Less than usual (2)" }, { value: 3, label: "Much less than usual (3)" }]},
        { id: 6, question: "Could not overcome difficulties", options: [{ value: 0, label: "Better than usual (0)" }, { value: 1, label: "Same as usual (1)" }, { value: 2, label: "Less than usual (2)" }, { value: 3, label: "Much less than usual (3)" }]},
        { id: 7, question: "Enjoy day-to-day activities", options: [{ value: 0, label: "Better than usual (0)" }, { value: 1, label: "Same as usual (1)" }, { value: 2, label: "Less than usual (2)" }, { value: 3, label: "Much less than usual (3)" }]},
        { id: 8, question: "Able to face up to problems", options: [{ value: 0, label: "Better than usual (0)" }, { value: 1, label: "Same as usual (1)" }, { value: 2, label: "Less than usual (2)" }, { value: 3, label: "Much less than usual (3)" }]},
        { id: 9, question: "Feeling unhappy or depressed", options: [{ value: 0, label: "Better than usual (0)" }, { value: 1, label: "Same as usual (1)" }, { value: 2, label: "Less than usual (2)" }, { value: 3, label: "Much less than usual (3)" }]},
        { id: 10, question: "Losing confidence", options: [{ value: 0, label: "Better than usual (0)" }, { value: 1, label: "Same as usual (1)" }, { value: 2, label: "Less than usual (2)" }, { value: 3, label: "Much less than usual (3)" }]},
        { id: 11, question: "Thinking of self as worthless", options: [{ value: 0, label: "Better than usual (0)" }, { value: 1, label: "Same as usual (1)" }, { value: 2, label: "Less than usual (2)" }, { value: 3, label: "Much less than usual (3)" }]},
        { id: 12, question: "Feeling reasonably happy", options: [{ value: 0, label: "Better than usual (0)" }, { value: 1, label: "Same as usual (1)" }, { value: 2, label: "Less than usual (2)" }, { value: 3, label: "Much less than usual (3)" }]},
    ],
    levels: [
      { min: 0, max: 11, label: "Healthy", message: "🌸 Your general mental health appears to be in a good state. Keep maintaining your healthy habits and support systems." },
      { min: 12, max: 15, label: "At Risk", message: "💙 You may be at risk for mental health concerns. Consider focusing on self-care and reaching out to supportive people in your life." },
      { min: 16, max: 20, label: "Distressed", message: "🌱 You may be experiencing significant distress. I recommend speaking with a mental health professional for support and guidance." },
      { min: 21, max: 36, label: "Severe Distress", message: "🚨 You may be experiencing severe distress. Please consider reaching out to a mental health professional or crisis support service immediately." },
    ],
  },
}

const CRISIS_KEYWORDS = [
  "suicide",
  "kill myself",
  "end life",
  "want to die",
  "better off dead",
  "hurt myself",
  "harm myself",
  "end it all",
  "no point living",
  "take my life",
]

export default function MentalHealthChatbot() {
  const [userId, setUserId] = useState<string | null>(null)
  const [historyLoaded, setHistoryLoaded] = useState(false)
  const [lastSession, setLastSession] = useState<any | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [currentQuestionnaire, setCurrentQuestionnaire] = useState<QuestionnaireType | null>(null)
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [answers, setAnswers] = useState<number[]>([])
  const [isComplete, setIsComplete] = useState(false)
  const [showActions, setShowActions] = useState(false)
  const [showBreathingExercise, setShowBreathingExercise] = useState(false)
  const [showQuestionOptions, setShowQuestionOptions] = useState(false)
  const initialized = useRef(false)
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const [previousAnswers, setPreviousAnswers] = useState<number[] | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [isChatting, setIsChatting] = useState(true);

  // Initial welcome message
  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true
      addBotMessage(
        "Hello! 🌱 Welcome to MindCare Support. I'm here to help you check in with your mental health. You're not alone in this journey.",
      )
    }
  }, [])

  // --- 2. CORRECTED: User Auth/Creation with Firebase Auth and Firestore ---
  useEffect(() => {
    // onAuthStateChanged is the standard way to get the current Firebase user
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUserId(user.uid);
        await initUser(user); // Calls the Firestore function above
      } else {
        // Handle case where user is not logged in.
        // For a public chatbot, you might use anonymous sign-in here.
        // For now, we'll keep the temp ID logic as a fallback for the rest of the code.
        let id = localStorage.getItem("mindcareUserId");
        if (!id) {
          id = `temp-${Date.now()}`;
          localStorage.setItem("mindcareUserId", id);
        }
        setUserId(id);
      }
    });

    return () => unsubscribe();
  }, [])

  // --- 3. CORRECTED: Fetch History with Firestore ---
  useEffect(() => {
    if (!userId || historyLoaded || userId.startsWith("temp-")) return;
    let mounted = true
    ;(async () => {
      try {
        const sessionRef = collection(db, "sessions");
        const q = query(
            sessionRef,
            where("userId", "==", userId),
            orderBy("completed_at", "desc"),
            limit(1)
        );
        const snapshot = await getDocs(q);

        if (!mounted) return

        if (!snapshot.empty) {
          const last = snapshot.docs[0].data();
          setLastSession(last)
          addBotMessage(
            `Welcome back — your last ${last.assessment_type} score was ${last.score} on ${new Date(
              last.completed_at.toDate(), // Convert Firestore Timestamp to Date
            ).toLocaleDateString()}.`,
          )
        }
      } catch (err) {
        console.error("fetch history error:", err) // This should now log Firestore errors, not HTML errors
      } finally {
        if (mounted) setHistoryLoaded(true)
      }
    })()
    return () => {
      mounted = false
    }
  }, [userId, historyLoaded])

  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector("[data-radix-scroll-area-viewport]")
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight
      }
    }
  }, [messages])

  useEffect(() => {
    if (currentQuestionnaire && !isComplete) {
      const askCurrentQuestion = () => {
        const questionnaire = QUESTIONNAIRES[currentQuestionnaire]
        const question = questionnaire.questions[currentQuestionIndex]

        setShowQuestionOptions(false)
        addBotMessage(
          `Question ${currentQuestionIndex + 1}/${questionnaire.questions.length}: Over the past 2 weeks, how often have you been bothered by: "${question.question}"? 🤔`,
        )
        setTimeout(() => {
          setShowQuestionOptions(true)
        }, 200)
      }

      if (currentQuestionIndex === 0) {
        const timer = setTimeout(askCurrentQuestion, 300)
        return () => clearTimeout(timer)
      } else {
        const timer = setTimeout(askCurrentQuestion, 80)
        return () => clearTimeout(timer)
      }
    }
  }, [currentQuestionnaire, currentQuestionIndex, isComplete])

  const detectCrisisKeywords = (text: string): boolean => {
    const lowerText = text.toLowerCase()
    return CRISIS_KEYWORDS.some((keyword) => lowerText.includes(keyword))
  }

  const addBotMessage = (text: string, helplines?: Message['helplines']) => {
    setMessages((prev) => [
      ...prev,
      {
        id: Date.now() + Math.floor(Math.random() * 1000),
        text,
        isBot: true,
        timestamp: new Date(),
        helplines,
      },
    ])
  }

  const addUserMessage = (text: string) => {
    if (detectCrisisKeywords(text)) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + Math.floor(Math.random() * 1000),
          text,
          isBot: false,
          timestamp: new Date(),
        },
      ])

      setTimeout(() => {
        const crisisMessage: Message = {
            id: Date.now(),
            text: "⚠️ It sounds like you may be in crisis. Please use the numbers below for immediate support.",
            isBot: true,
            timestamp: new Date(),
            helplines: [
              { name: "Suicide Prevention", number: "9152987821" },
              { name: "Mental Health Helpline", number: "1800-599-0019" },
            ],
          };
          setMessages((prev) => [...prev, crisisMessage]);
      }, 200)
      return
    }

    setMessages((prev) => [
      ...prev,
      {
        id: Date.now() + Math.floor(Math.random() * 1000),
        text,
        isBot: false,
        timestamp: new Date(),
      },
    ])
  }

  const startQuestionnaire = (type: QuestionnaireType) => {
    setIsChatting(false);
    const questionnaire = QUESTIONNAIRES[type];
    addUserMessage(`${questionnaire.emoji} ${questionnaire.name}`);

    setTimeout(() => {
      addBotMessage(
        `Great choice! 🌱 I'll guide you through the ${questionnaire.name} assessment. This involves ${questionnaire.questions.length} questions about how you've been feeling recently. Please answer honestly - there are no right or wrong answers.`,
      );

      if (lastSession && lastSession.assessment_type === type) {
        setPreviousAnswers(lastSession.answers);
      } else {
        setPreviousAnswers(null);
      }

      setCurrentQuestionnaire(type);
      setCurrentQuestionIndex(0);
      setAnswers([]);
      setIsComplete(false);
      setShowActions(false);
      setShowQuestionOptions(false);
    }, 200);
  };

  const handleAnswer = (value: number, label: string) => {
    setShowQuestionOptions(false);
    addUserMessage(label);

    const newAnswers = [...answers, value];
    setAnswers(newAnswers);

    if (!currentQuestionnaire) return;

    let conversationalMessage = "";
    if (previousAnswers && previousAnswers[currentQuestionIndex] !== undefined) {
      const previousAnswerValue = previousAnswers[currentQuestionIndex];
      const change = value - previousAnswerValue;

      if (change >= 2) {
        conversationalMessage = "I notice your answer is different from last time. It seems this has been bothering you more frequently. Thank you for sharing that.";
      } else if (change <= -2) {
        conversationalMessage = "That's great to see. It looks like this has been less of a challenge for you recently. That's a positive step.";
      }
    }

    const proceedToNextStep = () => {
      const questionnaire = QUESTIONNAIRES[currentQuestionnaire];
      if (currentQuestionIndex < questionnaire.questions.length - 1) {
        setTimeout(() => {
          setCurrentQuestionIndex((prev) => prev + 1);
        }, 300);
      } else {
        setIsComplete(true);
        setTimeout(() => {
          void calculateAndShowResults(newAnswers);
        }, 300);
      }
    };

    if (conversationalMessage) {
      setTimeout(() => {
        addBotMessage(conversationalMessage);
        setTimeout(proceedToNextStep, 1200);
      }, 600);
    } else {
      proceedToNextStep();
    }
  };
  
  // --- 4. CORRECTED: handleSendMessage with Gemini API and Firestore Saving ---
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || !userId) return;

    const userMessageText = inputValue;
    addUserMessage(userMessageText);
    setInputValue("");

    // 1. Save User Message to Firestore
    if (!userId.startsWith("temp-")) {
      await saveChatMessage(userId, userMessageText, "user");
    }

    // 2. Format prior conversation history (avoids stale state closure bug)
    const geminiHistory = messages
      .filter(msg => typeof msg.text === 'string' && !msg.helplines)
      .map(msg => ({
        role: (msg.isBot ? "model" : "user") as "user" | "model",
        parts: [{ text: msg.text }],
      }));

    const firstUserMessageIndex = geminiHistory.findIndex(msg => msg.role === 'user');
    const validHistory = firstUserMessageIndex > -1 ? geminiHistory.slice(firstUserMessageIndex) : [];

    let botReplyText = "Sorry, I'm having trouble reaching the AI support server right now. Make sure the backend server is running (`npm run server`) and try again.";

    try {
      botReplyText = await getGeminiReply(userMessageText.trim(), validHistory);
    } catch (error) {
      console.error("Failed to fetch from /api/chat:", error);
    }

    // 3. Display and Save Bot Reply
    addBotMessage(botReplyText);
    if (!userId.startsWith("temp-")) {
      await saveChatMessage(userId, botReplyText, "bot");
    }
  };

  // --- 5. CORRECTED: saveSessionToServer with Firestore Saving ---
  async function saveSessionToServer({
    userId,
    assessmentType,
    score,
    answers,
    urgent = false,
  }: {
    userId: string | null
    assessmentType: string
    score: number
    answers?: any
    urgent?: boolean
  }) {
    if (!userId || userId.startsWith("temp-")) {
      console.warn("Skipping session save: No permanent user ID found.");
      return;
    }
    try {
      const sessionData = {
        userId,
        assessment_type: assessmentType,
        score,
        answers,
        urgent,
        completed_at: serverTimestamp(), // Use Firestore's server timestamp
      }
      
      const sessionRef = collection(db, "sessions");
      await addDoc(sessionRef, sessionData);
      console.log("Session saved to Firestore successfully.");
      return { success: true };
    } catch (err) {
      console.error("saveSessionToServer error:", err)
      return null
    }
  }

  const calculateAndShowResults = async (finalAnswers: number[]) => {
    if (!currentQuestionnaire) return

    const questionnaire = QUESTIONNAIRES[currentQuestionnaire]
    const totalScore = finalAnswers.reduce((sum, answer) => sum + answer, 0)

    let comparisonMessage = ""
    if (lastSession && lastSession.assessment_type === currentQuestionnaire) {
      const previousScore = lastSession.score
      if (totalScore < previousScore) {
        comparisonMessage = `✨ Well done! Your new score of ${totalScore} is an improvement from your previous score of ${previousScore}. That's a great sign of progress.`
      } else if (totalScore > previousScore) {
        comparisonMessage = `It looks like your score of ${totalScore} is higher than last time (${previousScore}). Remember, healing isn't always a straight line. This might be a good time to explore the resources below or consider booking an appointment.`
      } else {
        comparisonMessage = `Your score of ${totalScore} is the same as last time. It's good that you're consistently checking in with yourself.`
      }
    }

    addBotMessage("Thank you for completing the assessment. Let me calculate your results... 📊")

    if (currentQuestionnaire === "PHQ9" && finalAnswers[8] > 0) {
      await saveSessionToServer({
        userId,
        assessmentType: "PHQ9",
        score: totalScore,
        answers: finalAnswers,
        urgent: true,
      });
      setTimeout(() => {
        const crisisMessage: Message = {
          id: Date.now(),
          text: "⚠️ Your responses indicate a potential crisis risk. Please use the numbers below to call for immediate support, or select 'Emergency Helpline' for more options.",
          isBot: true,
          timestamp: new Date(),
          helplines: [
            { name: "Suicide Prevention", number: "9152987821" },
            { name: "Mental Health Helpline", number: "1800-599-0019" },
          ],
        };
        setMessages((prev) => [...prev, crisisMessage]);
      }, 200);
    } else {
      void saveSessionToServer({ userId, assessmentType: currentQuestionnaire, score: totalScore, answers: finalAnswers })
    }

    setTimeout(() => {
      addBotMessage(`Your ${questionnaire.name} score is: ${totalScore}/${questionnaire.maxScore}`)
      
      const interpretationDelay = comparisonMessage ? 1600 : 800;
      
      if (comparisonMessage) {
        setTimeout(() => {
          addBotMessage(comparisonMessage)
        }, 800)
      }

      setTimeout(() => {
        const level = questionnaire.levels.find((l) => totalScore >= l.min && totalScore <= l.max)
        if (level) {
          addBotMessage(`Result: ${level.label} - ${level.message}`)
        }

        setTimeout(() => {
          addBotMessage("Here are some actions you can take to support your wellbeing: 💚")
          setTimeout(() => {
            setShowActions(true)
          }, 200)
        }, 300)
      }, interpretationDelay)
    }, 300)
  }

  const handleBreathingExercise = () => {
    addUserMessage("🌬 Breathing Exercise")
    setShowBreathingExercise(true)
    addBotMessage(
      "Let's do a simple breathing exercise together. 🌬️\n\n" +
        "1. Sit comfortably and close your eyes\n" +
        "2. Breathe in slowly through your nose for 4 counts\n" +
        "3. Hold your breath for 4 counts\n" +
        "4. Exhale slowly through your mouth for 6 counts\n" +
        "5. Repeat this cycle 5-10 times\n\n" +
        "Take your time and focus on the rhythm of your breathing. You're doing great! 🌸",
    )
  }

  // --- 6. CORRECTED: handleBookCounselor with Firestore Saving ---
  const handleBookCounselor = () => {
    addUserMessage("📅 Book a Counselor")
    addBotMessage(
      "I've noted your interest in speaking with a counselor. 📅\n\n" +
        "✅ Your booking request has been submitted\n" +
        "📞 A counselor will contact you within 24-48 hours\n" +
        "📧 You'll receive a confirmation email shortly\n\n" +
        "Remember, seeking help is a sign of strength. You're taking an important step for your wellbeing! 💙",
    )

    if (userId && !userId.startsWith("temp-")) {
        const bookingRef = collection(db, "bookings");
        addDoc(bookingRef, {
            userId: userId,
            counsellor: "Auto-assigned",
            time: serverTimestamp(),
            status: "pending",
        }).catch((e) => console.error("booking save error", e));
    } else {
        console.warn("Skipping booking save: No permanent user ID found.");
    }
  }

  const handleEmergencyHelpline = () => {
    addUserMessage("📞 Emergency Helpline");

    const helplineMessage: Message = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        text: "Here are important helpline numbers for immediate support: 📞\n\n🇮🇳 India Crisis Helplines:",
        isBot: true,
        timestamp: new Date(),
        helplines: [
            { name: "Suicide Prevention", number: "9152987821" },
            { name: "Mental Health Helpline", number: "1800-599-0019" },
            { name: "Vandrevala Foundation", number: "9999666555" },
            { name: "AASRA", number: "91-22-27546669" },
        ],
    };

    setMessages((prev) => [...prev, helplineMessage]);
  };
  
  const resetChat = () => {
    setMessages([])
    setCurrentQuestionnaire(null)
    setCurrentQuestionIndex(0)
    setAnswers([])
    setIsComplete(false)
    setShowActions(false)
    setShowBreathingExercise(false)
    setShowQuestionOptions(false)
    setPreviousAnswers(null)
    setIsChatting(true);

    setTimeout(() => {
      addBotMessage(
        "Hello! 🌱 Welcome to MindCare Support. I'm here to help you check in with your mental health. You're not alone in this journey.",
      )
    }, 100)
  }

  return (
    <div className="flex flex-col min-h-screen max-w-4xl mx-auto p-4 lg:p-6 bg-gradient-to-br from-blue-50 via-sky-50 to-emerald-50">
      <div className="sticky top-0 z-10 text-center mb-2 pt-4 pb-2 bg-gradient-to-br from-blue-50/95 via-sky-50/95 to-emerald-50/95 backdrop-blur-sm rounded-2xl">
        <h1 className="text-4xl lg:text-5xl font-bold text-slate-700 mb-2 font-sans">🌱 MindCare Support</h1>
        <p className="text-lg lg:text-xl text-slate-600 leading-relaxed font-light">
          You're not alone. Let's check how you're feeling today.
        </p>
        {lastSession && (
          <p className="text-sm text-slate-600 mt-2">
            Last: <strong>{lastSession.assessment_type}</strong> score <strong>{lastSession.score}</strong> on{" "}
            {new Date(lastSession.completed_at.toDate()).toLocaleDateString()}
          </p>
        )}
      </div>

      <Card className="flex flex-col flex-1 bg-white/90 backdrop-blur-sm shadow-2xl rounded-3xl border-0 overflow-hidden">
        <ScrollArea ref={scrollAreaRef} className="flex-1 min-h-0 p-6">
          <div className="space-y-4">
            {messages.map((message) => (
              <div key={message.id} className={`flex ${message.isBot ? "justify-start" : "justify-end"}`}>
                <div
                  className={`max-w-[85%] lg:max-w-[75%] p-4 rounded-2xl shadow-lg ${                    message.isBot
                      ? "bg-gradient-to-br from-blue-100 to-blue-50 text-blue-900 rounded-bl-md border border-blue-200"
                      : "bg-gradient-to-br from-emerald-100 to-emerald-50 text-emerald-900 rounded-br-md border border-emerald-200"
                  }`}                >
                  <p className="text-sm lg:text-base leading-relaxed font-medium whitespace-pre-line">{message.text}</p>
                  
                  {message.helplines && (
                    <ul className="list-disc list-inside mt-2 space-y-1">
                      {message.helplines.map((helpline, index) => (
                        <li key={index}>
                          <a 
                            href={`tel:${helpline.number}`} 
                            className="text-blue-600 hover:underline font-medium"
                          >
                            {helpline.name}: {helpline.number}
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}

                  <p className="text-xs opacity-60 mt-2">
                    {message.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
        
        <div className="p-4 bg-gradient-to-r from-white/80 to-blue-50/30 border-t border-slate-100">
          {!currentQuestionnaire && !isComplete && !isChatting && (
            <div className="space-y-1">
              <div className="text-center">
                <p className="text-sm text-slate-600 font-medium mb-1">Choose an assessment:</p>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-2">
                {Object.entries(QUESTIONNAIRES).map(([key, questionnaire]) => (
                  <Button
                    key={key}
                    onClick={() => startQuestionnaire(key as QuestionnaireType)}
                    className="h-auto py-4 px-6 rounded-full bg-gradient-to-r from-purple-100 to-pink-100 hover:from-purple-200 hover:to-pink-200 text-purple-800 border-2 border-purple-200 hover:border-purple-300 transition-all duration-300 transform hover:scale-105 hover:shadow-lg"
                  >
                    <div className="text-center">
                      <div className="text-2xl mb-1">{questionnaire.emoji}</div>
                      <div className="text-sm font-semibold">{questionnaire.name}</div>
                      <div className="text-xs opacity-75">{questionnaire.description}</div>
                    </div>
                  </Button>
                ))}
              </div>
              <div className="text-center mt-2">
                <Button variant="link" onClick={() => setIsChatting(true)}>Or just chat</Button>
              </div>
            </div>
          )}

          {!currentQuestionnaire && !isComplete && isChatting && (
            <div className="space-y-2">
                <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                    <input
                        type="text"
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        placeholder="Type your message..."
                        className="flex-1 p-2 border rounded-full focus:ring-2 focus:ring-blue-300 focus:outline-none"
                        autoComplete="off"
                    />
                    <Button type="submit" className="rounded-full">Send</Button>
                </form>
                <div className="text-center">
                    <Button variant="link" onClick={() => setIsChatting(false)}>Want to take an assessment?</Button>
                </div>
            </div>
          )}

          {currentQuestionnaire &&
            !isComplete &&
            currentQuestionIndex < QUESTIONNAIRES[currentQuestionnaire].questions.length &&
            showQuestionOptions && (
              <div className="space-y-4">
                <div className="text-center">
                  <div className="inline-flex items-center bg-gradient-to-r from-blue-100 to-emerald-100 rounded-full px-4 py-2 mb-3">
                    <span className="text-sm font-medium text-slate-700">
                      Question {currentQuestionIndex + 1} of {QUESTIONNAIRES[currentQuestionnaire].questions.length}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {QUESTIONNAIRES[currentQuestionnaire].questions[currentQuestionIndex].options.map((option) => (
                    <Button
                      key={option.value}
                      variant="outline"
                      onClick={() => handleAnswer(option.value, option.label)}
                      className="justify-start text-left h-auto py-4 px-6 rounded-full border-2 border-slate-200 hover:border-blue-300 hover:bg-gradient-to-r hover:from-blue-50 hover:to-sky-50 transition-all duration-300 transform hover:scale-105 hover:shadow-lg"
                    >
                      <span className="text-sm lg:text-base font-medium text-slate-700">{option.label}</span>
                    </Button>
                  ))}
                </div>
              </div>
            )}

          {showActions && (
            <div className="space-y-4">
              <div className="text-center">
                <p className="text-sm text-slate-600 font-medium mb-3">Choose an action to support your wellbeing:</p>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                <Button
                  onClick={handleBreathingExercise}
                  className="h-auto py-4 px-6 rounded-full bg-gradient-to-r from-sky-100 to-blue-100 hover:from-sky-200 hover:to-blue-200 text-sky-800 border-2 border-sky-200 hover:border-sky-300 transition-all duration-300 transform hover:scale-105 hover:shadow-lg"
                >
                  <div className="text-center">
                    <div className="text-xl mb-1">🌬</div>
                    <div className="text-sm font-semibold">Breathing Exercise</div>
                  </div>
                </Button>
                <Button
                  onClick={handleBookCounselor}
                  className="h-auto py-4 px-6 rounded-full bg-gradient-to-r from-emerald-100 to-green-100 hover:from-emerald-200 hover:to-green-200 text-emerald-800 border-2 border-emerald-200 hover:border-emerald-300 transition-all duration-300 transform hover:scale-105 hover:shadow-lg"
                >
                  <div className="text-center">
                    <div className="text-xl mb-1">📅</div>
                    <div className="text-sm font-semibold">Book a Counselor</div>
                  </div>
                </Button>
                <Button
                  onClick={handleEmergencyHelpline}
                  className="h-auto py-4 px-6 rounded-full bg-gradient-to-r from-red-100 to-pink-100 hover:from-red-200 hover:to-pink-200 text-red-800 border-2 border-red-200 hover:border-red-300 transition-all duration-300 transform hover:scale-105 hover:shadow-lg"
                >
                  <div className="text-center">
                    <div className="text-xl mb-1">📞</div>
                    <div className="text-sm font-semibold">Emergency Helpline</div>
                  </div>
                </Button>
              </div>
            </div>
          )}
          
          {(isComplete || showActions) && (
            <div className="flex justify-center mt-6">
              <Button
                onClick={resetChat}
                className="bg-gradient-to-r from-purple-400 to-pink-400 hover:from-purple-500 hover:to-pink-500 text-white px-8 py-3 rounded-full text-lg font-medium shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
              >
                Start New Assessment 🔄
              </Button>
            </div>
          )}
        </div>
      </Card>

      <div className="mt-4 text-center">
        <p className="text-xs lg:text-sm text-slate-500 bg-white/70 backdrop-blur-sm rounded-full px-6 py-3 inline-block shadow-sm">
          ⚠️ This chatbot is not a replacement for professional care. For urgent issues, please contact a licensed
          counselor or helpline.
        </p>
      </div>
    </div>
  )
}
