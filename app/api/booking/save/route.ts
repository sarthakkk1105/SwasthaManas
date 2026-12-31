// src/services/booking.ts
import { addDoc, collection } from "firebase/firestore";
import { db } from "../firebase";

export async function saveBooking(bookingData: any) {
  try {
    const docRef = await addDoc(collection(db, "bookings"), bookingData);
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error("Error saving booking:", error);
    return { success: false, error };
  }
}
