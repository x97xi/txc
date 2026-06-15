import React, { createContext, useContext, useEffect, useState } from "react";
import { User, signInWithPopup, signOut, onAuthStateChanged } from "firebase/auth";
import { doc, getDoc, setDoc, onSnapshot, serverTimestamp } from "firebase/firestore";
import { auth, db, googleProvider } from "@/lib/firebase";
import { getDeviceId } from "@/lib/fingerprint";
import { registerUser } from "@/lib/worker";
import { toast } from "sonner";

export interface UserData {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  credits: number;
  reservedCredits?: number;
  planName: string;
  inviteCode: string;
  termsAccepted: boolean;
  termsAcceptedAt: any;
  isAdmin: boolean;
  vaultsCreated: number;
  totalViews: number;
  referrals: number;
  createdAt: any;
  numericUid?: string;
  planExpiry?: any;
  planStart?: any;
  blocked?: boolean;
  blockReason?: string;
}

interface AuthContextType {
  user: User | null;
  userData: UserData | null;
  loading: boolean;
  signInWithGoogle: (termsAccepted: boolean) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const useAuth = () => useContext(AuthContext);

// ---------------- HELPERS ----------------
function generateInviteCode(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "SGPV-";
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

function generateNumericUid(): string {
  let uid = "";
  for (let i = 0; i < 8; i++) {
    uid += Math.floor(Math.random() * 10).toString();
  }
  return uid;
}

// ---------------- PROVIDER ----------------
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);

      if (!firebaseUser) {
        setUserData(null);
        setLoading(false);
        return;
      }

      const userRef = doc(db, "users", firebaseUser.uid);

      try {
        // 🔥 ENSURE USER EXISTS (CRITICAL FIX)
        const snap = await getDoc(userRef);

        if (!snap.exists()) {
          await setDoc(userRef, {
            uid: firebaseUser.uid,
            email: firebaseUser.email || "",
            displayName: firebaseUser.displayName || "",
            photoURL: firebaseUser.photoURL || "",
            credits: 5,
            reservedCredits: 0,
            planName: "Free Trial",
            inviteCode: generateInviteCode(),
            numericUid: generateNumericUid(),
            termsAccepted: true,
            termsAcceptedAt: serverTimestamp(),
            isAdmin: false,
            vaultsCreated: 0,
            totalViews: 0,
            referrals: 0,
            messagesCreated: 0,
            blocked: false,
            createdAt: serverTimestamp(),
          });
        }

        // 🔥 LIVE LISTENER
        const unsubSnap = onSnapshot(
          userRef,
          (docSnap) => {
            if (docSnap.exists()) {
              const data = docSnap.data();

              setUserData({
                uid: firebaseUser.uid,
                ...data,
              } as UserData);
            }

            setLoading(false);
          },
          () => setLoading(false)
        );

        return () => unsubSnap();
      } catch (err) {
        console.error("Auth listener error:", err);
        setLoading(false);
      }
    });

    return () => unsubAuth();
  }, []);

  // ---------------- LOGIN ----------------
  const signInWithGoogle = async (termsAccepted: boolean) => {
    const result = await signInWithPopup(auth, googleProvider);
    const u = result.user;

    const userRef = doc(db, "users", u.uid);
    const existing = await getDoc(userRef);

    if (!existing.exists()) {
      const searchParams = new URLSearchParams(window.location.search);
      const refCode = searchParams.get("ref") || "";

      let deviceId = "";
      try {
        deviceId = await getDeviceId();
      } catch {}

      let credits = 5;
      let planName = "Free Trial";

      try {
        const res = await registerUser({
          deviceId,
          uid: u.uid,
          inviteCode: refCode || undefined,
          userAgent: navigator.userAgent,
        });

        credits = res.credits ?? 5;
        planName = res.planName ?? "Free Trial";
      } catch {}

      await setDoc(userRef, {
        uid: u.uid,
        email: u.email || "",
        displayName: u.displayName || "",
        photoURL: u.photoURL || "",
        credits,
        planName,
        inviteCode: generateInviteCode(),
        numericUid: generateNumericUid(),
        termsAccepted,
        termsAcceptedAt: serverTimestamp(),
        isAdmin: false,
        vaultsCreated: 0,
        totalViews: 0,
        referrals: 0,
        messagesCreated: 0,
        blocked: false,
        createdAt: serverTimestamp(),
      });

      setTimeout(() => {
        toast.success("Welcome! You received 5 free credits 🎉");
      }, 1500);
    } else {
      if (termsAccepted) {
        await setDoc(
          userRef,
          {
            termsAccepted: true,
            termsAcceptedAt: serverTimestamp(),
          },
          { merge: true }
        );
      }
    }
  };

  // ---------------- LOGOUT ----------------
  const logout = async () => {
    await signOut(auth);
    setUser(null);
    setUserData(null);
  };

  return (
    <AuthContext.Provider value={{ user, userData, loading, signInWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
