import React, { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { CheckCircle2, ShieldCheck, Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";

const Restore: React.FC = () => {
  const { user, userData } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const restore = async () => {
    if (!user) return;
    setBusy(true);
    try {
      await updateDoc(doc(db, "users", user.uid), {
        restorePending: false,
        restoredAt: serverTimestamp(),
      });
      toast.success("Welcome back!");
      navigate("/dashboard", { replace: true });
    } catch (e: any) {
      toast.error(e?.message || "Failed to restore");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070b16] text-white flex items-center justify-center px-4 overflow-hidden relative">
      <div className="pointer-events-none absolute -top-40 -left-40 w-[460px] h-[460px] rounded-full bg-emerald-500/25 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 w-[460px] h-[460px] rounded-full bg-cyan-500/15 blur-[120px]" />

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="relative max-w-md w-full rounded-3xl border border-emerald-500/20 bg-white/[0.04] backdrop-blur-2xl p-8 sm:p-10 shadow-[0_30px_80px_-20px_rgba(16,185,129,0.25)] text-center"
      >
        <div className="flex justify-center mb-6">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.15, type: "spring", stiffness: 200, damping: 14 }}
            className="relative"
          >
            <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-emerald-500/30 to-emerald-900/30 border border-emerald-400/30 flex items-center justify-center">
              <CheckCircle2 className="w-12 h-12 text-emerald-400" strokeWidth={2.2} />
            </div>
            <motion.div
              animate={{ scale: [1, 1.4, 1], opacity: [0.6, 0, 0.6] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="absolute inset-0 rounded-3xl border-2 border-emerald-400/50"
            />
            <Sparkles className="absolute -top-2 -right-2 w-5 h-5 text-emerald-300" />
          </motion.div>
        </div>

        <h1 className="text-3xl font-extrabold mb-2 bg-gradient-to-r from-emerald-300 to-emerald-500 bg-clip-text text-transparent">
          Account Restored
        </h1>
        <p className="text-sm text-white/60 mb-6">
          Welcome back, {userData?.displayName || "friend"}. Your access has been re-enabled.
        </p>

        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-3 mb-6 text-left">
          <ShieldCheck className="w-5 h-5 text-emerald-300 flex-shrink-0" />
          <p className="text-xs text-white/70 leading-relaxed">
            Tap Restore to finish reactivating your account and return to the dashboard.
          </p>
        </div>

        <button
          onClick={restore}
          disabled={busy}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-bold text-sm tracking-wide shadow-lg shadow-emerald-500/30 active:scale-[0.98] transition disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
          {busy ? "Restoring..." : "Restore Account"}
        </button>
      </motion.div>
    </div>
  );
};

export default Restore;
