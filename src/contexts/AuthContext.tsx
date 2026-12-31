import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  sendEmailVerification,
  User,
  UserCredential,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "../firebase";

export type UserRole = "student" | "counsellor" | "admin";

interface AuthContextType {
  currentUser: User | null;
  role: UserRole | null;
  loading: boolean;
  emailVerified: boolean;
  signup: (email: string, password: string) => Promise<UserCredential>;
  signupCounsellorRequest: (
    email: string,
    password: string,
    details: { fullName: string; licenseId: string }
  ) => Promise<UserCredential>;
  login: (email: string, password: string) => Promise<{ credential: UserCredential; role: UserRole }>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};

async function fetchUserRole(user: User, allowCreate = true): Promise<UserRole> {
  const userRef = doc(db, "users", user.uid);
  const snap = await getDoc(userRef);

  if (!snap.exists()) {
    console.warn(`[Auth] No Firestore document found at users/${user.uid}`);
    if (!allowCreate) return "student";
    // Least privilege default: always provision missing profile as student
    await setDoc(
      userRef,
      {
        uid: user.uid,
        email: user.email ?? "",
        role: "student",
        createdAt: serverTimestamp(),
      },
      { merge: true }
    );
    return "student";
  }

  const rawRole = snap.data()?.role;
  const normalizedRole =
    typeof rawRole === "string" ? rawRole.trim().toLowerCase() : "";

  if (normalizedRole === "counsellor" || normalizedRole === "admin") {
    return normalizedRole;
  }

  console.warn(
    `[Auth] Account users/${user.uid} has role=${JSON.stringify(rawRole)} (expected "counsellor" or "admin").`
  );
  return "student";
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);
  const signupInFlightRef = useRef(false);

  useEffect(() => {
    let active = true;
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      setCurrentUser(user);

      if (!user) {
        setRole(null);
        setLoading(false);
        return;
      }

      if (signupInFlightRef.current) {
        // signup() creates the users/{uid} doc and sets role explicitly
        setLoading(false);
        return;
      }

      try {
        const resolvedRole = await fetchUserRole(user, true);
        if (active) setRole(resolvedRole);
      } catch (err) {
        const code =
          typeof err === "object" && err !== null && "code" in err
            ? String((err as { code?: string }).code)
            : "unknown";
        console.error("Failed to fetch user role:", code);
        if (active) setRole("student");
      } finally {
        if (active) setLoading(false);
      }
    });

    return () => {
      active = false;
      unsub();
    };
  }, []);

  /**
   * Public registration strictly assigns the least-privileged "student" role.
   * Counsellor/admin roles must be granted via Firebase Admin SDK or Console.
   */
  const signup = async (email: string, password: string) => {
    signupInFlightRef.current = true;
    try {
      const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await setDoc(doc(db, "users", credential.user.uid), {
        uid: credential.user.uid,
        email: credential.user.email ?? email.trim(),
        role: "student",
        createdAt: serverTimestamp(),
      });
      await sendEmailVerification(credential.user).catch(() => {
        // Non-fatal if verification email is temporarily throttled
      });
      setRole("student");
      return credential;
    } finally {
      signupInFlightRef.current = false;
    }
  };

  const signupCounsellorRequest = async (
    email: string,
    password: string,
    details: { fullName: string; licenseId: string }
  ) => {
    const credential = await signup(email, password);
    await setDoc(doc(db, "counsellor_requests", credential.user.uid), {
      uid: credential.user.uid,
      email: credential.user.email ?? email.trim(),
      fullName: details.fullName.trim(),
      licenseId: details.licenseId.trim(),
      status: "pending",
      createdAt: serverTimestamp(),
    });
    return credential;
  };

  const login = async (email: string, password: string) => {
    const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
    const resolvedRole = await fetchUserRole(credential.user);
    setRole(resolvedRole);
    return { credential, role: resolvedRole };
  };

  const logout = async () => {
    await signOut(auth);
    setRole(null);
  };

  const resetPassword = (email: string) => sendPasswordResetEmail(auth, email.trim());

  const resendVerification = async () => {
    if (auth.currentUser && !auth.currentUser.emailVerified) {
      await sendEmailVerification(auth.currentUser);
    }
  };

  const getIdToken = async () =>
    auth.currentUser ? await auth.currentUser.getIdToken() : null;

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        role,
        loading,
        emailVerified: Boolean(currentUser?.emailVerified),
        signup,
        signupCounsellorRequest,
        login,
        logout,
        resetPassword,
        resendVerification,
        getIdToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
