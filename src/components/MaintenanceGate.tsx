import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { draftStore } from "@/lib/draftStore";
import { Lock, Loader2, ShieldCheck, Sparkles } from "lucide-react";

/**
 * Global maintenance / "Working Mode" gate.
 *
 * - Subscribes in real-time to `settings/maintenance` in Firestore.
 * - When `enabled: true`, locks the entire app behind a premium full-screen
 *   overlay. ALL routes are blocked (no bypass via direct URL).
 * - Persists the user's last route + any in-progress vault draft via
 *   localStorage so refresh / browser-close cannot lose progress.
 * - When disabled, automatically restores the user to the saved path AND
 *   releases any reservedCredits they had locked.
 *
 * Admins can still navigate normally (so they can toggle the flag back off).
 */
const MaintenanceGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [maintenance, setMaintenance] = useState<boolean | null>(null);
  const { userData } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [hasRestored, setHasRestored] = useState(false);

  // Real-time listener for the maintenance flag
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, "settings", "maintenance"),
      (snap) => {
        const enabled = !!snap.data()?.enabled;
        setMaintenance(enabled);
      },
      () => setMaintenance(false)
    );
    return () => unsub();
  }, []);

  // Track last visited path so we can return user there after maintenance ends
  useEffect(() => {
    if (maintenance === false) {
      draftStore.saveLastPath(location.pathname + location.search);
    }
  }, [location.pathname, location.search, maintenance]);

  // When maintenance turns OFF: release any reserved credits + restore path
  useEffect(() => {
    if (maintenance !== false || hasRestored) return;
    setHasRestored(true);

    // Release reserved credits (safety net)
    if (userData?.uid && (userData as any).reservedCredits > 0) {
      updateDoc(doc(db, "users", userData.uid), { reservedCredits: 0 }).catch(() => {});
    }

    // Restore last path (only if user is on root after a forced refresh)
    const last = draftStore.getLastPath();
    if (last && last !== location.pathname && location.pathname === "/") {
      navigate(last, { replace: true });
    }
  }, [maintenance, userData, hasRestored, location.pathname, navigate]);

  // Loading state
  if (maintenance === null) return <>{children}</>;

  // Admins bypass the gate (so they can toggle it off)
  if (maintenance && userData?.isAdmin) return <>{children}</>;

  if (maintenance) {
    return (
      <div className="fixed inset-0 z-[99999] overflow-hidden bg-[#070b16] text-white flex items-center justify-center px-4">
        {/* Ambient gradient blobs */}
        <div className="pointer-events-none absolute -top-32 -left-32 w-[420px] h-[420px] rounded-full bg-red-500/20 blur-[120px]" />
        <div className="pointer-events-none absolute -bottom-32 -right-32 w-[420px] h-[420px] rounded-full bg-emerald-500/20 blur-[120px]" />
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-blue-500/10 blur-[140px]" />

        <div className="relative max-w-md w-full rounded-3xl border border-white/10 bg-white/5 backdrop-blur-2xl p-8 sm:p-10 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)] text-center animate-fade-in">
          <div className="flex justify-center mb-5">
            <div className="relative">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-red-500/20 to-emerald-500/20 border border-white/10 flex items-center justify-center">
                <Lock className="w-9 h-9 text-white/90" />
              </div>
              <div className="absolute -inset-1 rounded-2xl border border-emerald-400/30 animate-ping" />
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 text-xs font-bold tracking-[0.3em] text-emerald-300/80 mb-3">
            <span className="text-red-400">🩸</span> SECRETGPV <span className="text-red-400">🩸</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold mb-3 leading-tight">
            🔒 SecretGPV is Temporarily Unavailable
          </h1>
          <p className="text-sm text-white/60 leading-relaxed mb-6">
            We are currently improving our security and adding new features.
            Please wait a little while. We'll be back soon with a better experience.
          </p>

          <div className="flex items-center justify-center gap-2 text-xs text-emerald-300/80 mb-5">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Live status — auto-resumes when ready</span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-[10px] text-white/40">
            <div className="flex flex-col items-center gap-1 p-2 rounded-xl bg-white/5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Progress saved</span>
            </div>
            <div className="flex flex-col items-center gap-1 p-2 rounded-xl bg-white/5">
              <Sparkles className="w-3.5 h-3.5 text-yellow-400" />
              <span>Upgrading</span>
            </div>
            <div className="flex flex-col items-center gap-1 p-2 rounded-xl bg-white/5">
              <Lock className="w-3.5 h-3.5 text-blue-400" />
              <span>Encrypted</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

export default MaintenanceGate;
