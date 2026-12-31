import { db } from "@student/firebase";
import {
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";

export async function saveMessage(
  uid: string,
  message: string,
  sender: "user" | "bot"
) {
  const ref = collection(db, "users", uid, "chats");
  await addDoc(ref, {
    text: message,
    sender,
    createdAt: serverTimestamp(),
  });
}

export async function fetchHistory(uid: string) {
  const ref = collection(db, "users", uid, "chats");
  const q = query(ref, orderBy("createdAt", "asc"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }));
}
