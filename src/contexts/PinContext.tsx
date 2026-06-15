import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";
import { onSnapshot, doc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";

interface PinCtx {
  pinEnabled: boolean;
  locked: boolean;
  downloadAllowed: boolean;
  unlock: () => void;
  lock: () => void;
  resetIdle: () => void;
  loading: boolean;
}

const Ctx = createContext<PinCtx>({
  pinEnabled: false, locked: false, downloadAllowed: true,
  unlock: () => {}, lock: () => {}, resetIdle: () => {}, loading: true,
});

const IDLE_MS = 60_000; // 1 minute
const SESSION_KEY = "sgpv_pin_unlocked";

export const PinProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [pinEnabled, setPinEnabled] = useState(false);
  const [downloadAllowed, setDownloadAllowed] = useState(true);
  const [locked, setLocked] = useState(true);
  const [loading, setLoading] = useState(true);
  const idleRef = useRef<number | null>(null);

  // Subscribe to user_security
  useEffect(() => {
    if (!user?.uid) { setPinEnabled(false); setLocked(false); setLoading(false); return; }
    setLoading(true);
    const unsub = onSnapshot(doc(db, "user_security", user.uid), (snap) => {
      const data = snap.data();
      const hasPin = !!data?.pinHash;
      setPinEnabled(hasPin);
      setDownloadAllowed(data?.downloadAllowed !== false);
      if (!hasPin) {
        setLocked(false);
      } else {
        const sessionOk = sessionStorage.getItem(SESSION_KEY) === user.uid;
        setLocked(!sessionOk);
      }
      setLoading(false);
    }, () => setLoading(false));
    return () => unsub();
  }, [user?.uid]);

  const lock = useCallback(() => {
    sessionStorage.removeItem(SESSION_KEY);
    setLocked(true);
  }, []);

  const unlock = useCallback(() => {
    if (user?.uid) sessionStorage.setItem(SESSION_KEY, user.uid);
    setLocked(false);
  }, [user?.uid]);

  const resetIdle = useCallback(() => {
    if (!pinEnabled || locked) return;
    if (idleRef.current) window.clearTimeout(idleRef.current);
    idleRef.current = window.setTimeout(() => lock(), IDLE_MS);
  }, [pinEnabled, locked, lock]);

  // Idle activity listener
  useEffect(() => {
    if (!pinEnabled || locked) {
      if (idleRef.current) window.clearTimeout(idleRef.current);
      return;
    }
    const events: (keyof DocumentEventMap)[] = ["mousemove", "keydown", "click", "touchstart", "scroll"];
    const handler = () => resetIdle();
    events.forEach(e => document.addEventListener(e, handler, { passive: true }));
    resetIdle();
    return () => {
      events.forEach(e => document.removeEventListener(e, handler));
      if (idleRef.current) window.clearTimeout(idleRef.current);
    };
  }, [pinEnabled, locked, resetIdle]);

  return (
    <Ctx.Provider value={{ pinEnabled, locked, downloadAllowed, unlock, lock, resetIdle, loading }}>
      {children}
    </Ctx.Provider>
  );
};

export const usePin = () => useContext(Ctx);
