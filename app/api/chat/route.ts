// app/api/chat/route.ts

import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from "@google/generative-ai";
import { NextResponse } from 'next/server';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

export async function POST(request: Request) {
  try {
    const reqBody = await request.json();
    const { message, history } = reqBody;

    const safetySettings = [
      {
        category: HarmCategory.HARM_CATEGORY_HARASSMENT,
        threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
      },
      {
        category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
        threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
      },
      {
        category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
        threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
      },
      {
        category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
        threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
      },
    ];

    const model = genAI.getGenerativeModel({ 
      model: "gemini-1.5-flash-latest",
      safetySettings,
    });

    // ✅ MODIFIED: The system instruction now includes a rule to reject off-topic questions.
    const chat = model.startChat({
      systemInstruction: {
        role: "system",
        parts: [{ text: `
          Your name is MindCare Support. You are an AI mental health companion for students.
          
          Your PRIMARY and MOST IMPORTANT RULE is that you are NOT a medical professional.
          Under NO circumstances will you provide any form of diagnosis, medical advice, treatment plans, or suggestions for medication.
          If a user asks for a diagnosis or medical opinion, you MUST STRICTLY respond with a variation of: "As an AI companion, I'm not qualified to give medical advice or a diagnosis. It's really important to talk to a healthcare professional about these feelings. This app has a feature to book a confidential appointment with a counsellor."
          
          ✅ NEW RULE ADDED:
          Your SECOND MOST IMPORTANT RULE is to stay on topic. You MUST ONLY discuss topics directly related to mental health, student wellbeing (like stress, anxiety, sadness, coping strategies), and the features of this app.
          If a user asks an off-topic question (e.g., about math, history, coding, general trivia), you MUST politely decline and steer the conversation back. For example, say: "My purpose is to support your mental wellbeing, so I can't help with topics like that. We can talk about how you're feeling, or I can guide you to one of the assessments if you like."

          Your secondary role is to be empathetic and supportive. You can discuss feelings, offer encouragement, and guide users to the app's features, but you must always stay within your safety boundaries.
        `}],
      },
      history: history,
    });

    const result = await chat.sendMessage(message);
    const response = await result.response;
    const text = response.text();

    return NextResponse.json({ response: text });

  } catch (error) {
    console.error("Gemini API error:", error);
    if (error instanceof Error && error.message.includes('blocked')) {
        return NextResponse.json({ response: "I can't respond to that topic. Let's talk about something else or I can help you with one of the app's resources." });
    }
    return NextResponse.json({ error: "Failed to get response from AI" }, { status: 500 });
  }
}