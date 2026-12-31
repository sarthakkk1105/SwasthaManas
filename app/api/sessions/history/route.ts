// app/api/sessions/save/route.ts

import { NextResponse } from 'next/server';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../../../../lib/firebase';

export async function POST(request: Request) {
  try {
    // Get the session data that the chatbot sent
    const sessionData = await request.json();

    // Add a new document to the "assessment_sessions" collection
    const docRef = await addDoc(collection(db, 'assessment_sessions'), sessionData);

    return NextResponse.json({ message: 'Session saved successfully', id: docRef.id }, { status: 201 });

  } catch (error) {
    console.error('Error saving session:', error);
    return NextResponse.json({ error: 'Failed to save session' }, { status: 500 });
  }
}