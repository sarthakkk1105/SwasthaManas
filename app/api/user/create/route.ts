import { auth, db } from "../firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";

async function initUser() {
  const user = auth.currentUser;
  if (!user) return;

  const userRef = doc(db, "users", user.uid);
  const snap = await getDoc(userRef);

  if (!snap.exists()) {
    await setDoc(userRef, {
      uid: user.uid,
      email: user.email,
      createdAt: new Date(),
      role: "user",
    });
    console.log("User created in Firestore");
  } else {
    console.log("User already exists");
  }
}
