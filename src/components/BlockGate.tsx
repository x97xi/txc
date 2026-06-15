import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { doc, onSnapshot, setDoc, serverTimestamp } from "firebase/firestore";
import { useAuth } from "@/contexts/AuthContext";
import { db } from "@/lib/firebase";
import { Ban, ShieldAlert, Send, Loader2, Clock, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

interface AppealDoc {
  status?: "pending" | "approved" | "rejected";
  appeal?: string;
  createdAt?: any;
}

const BlockGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, userData } = useAuth();
  const blocked = !!(userData as any)?.blocked;
  const [appeal, setAppeal] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [appealDoc, setAppealDoc] = useState<AppealDoc | null>(null);
  const [loadingAppeal, setLoadingAppeal] = useState(true);

  useEffect(() => {
    if (!blocked || !user) {
      setAppealDoc(null);
      setLoadingAppeal(false);
      return;
    }
    setLoadingAppeal(true);
    const unsub = onSnapshot(
      doc(db, "block_appeals", user.uid),
      (snap) => {
        setAppealDoc(snap.exists() ? (snap.data() as AppealDoc) : null);
        setLoadingAppeal(false);
      },
      () => setLoadingAppeal(false),
    );
    return () => unsub();
  }, [blocked, user?.uid]);

  if (!blocked) return <>{children}</>;

  const reason = (userData as any)?.blockReason || "Policy violation";
  const pending = appealDoc?.status === "pending";

  const submit = async () => {
    if (!user || !userData) return;
    const trimmed = appeal.trim();
    if (trimmed.length < 10) {
      toast.error("Please write at least 10 characters explaining your appeal.");
      return;
    }
    setSubmitting(true);
    try {
      await setDoc(doc(db, "block_appeals", user.uid), {
        uid: user.uid,
        numericUid: (userData as any).numericUid || "",
        name: userData.displayName || "",
        email: userData.email || "",
        reason,
        appeal: trimmed,
        status: "pending",
        createdAt: serverTimestamp(),
      });
      toast.success("Appeal submitted — we'll review it shortly.");
      setAppeal("");
    } catch (e: any) {
      toast.error(e?.message || "Failed to submit appeal");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[99998] bg-[#070b16] text-white flex items-center justify-center px-4 py-6 overflow-y-auto">
      <div className="pointer-events-none absolute -top-32 -left-32 w-[420px] h-[420px] rounded-full bg-red-500/25 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 w-[420px] h-[420px] rounded-full bg-red-700/15 blur-[120px]" />

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="relative max-w-md w-full rounded-3xl border border-red-500/25 bg-white/[0.04] backdrop-blur-2xl p-7 sm:p-8 shadow-[0_30px_80px_-20px_rgba(220,38,38,0.35)]"
      >
        <div className="flex justify-center mb-5">
          <div className="relative">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-red-600/30 to-red-900/30 border border-red-500/30 flex items-center justify-center">
              <Ban className="w-10 h-10 text-red-400" />
            </div>
            <div className="absolute -inset-1 rounded-2xl border border-red-400/40 animate-ping" />
          </div>
        </div>

        <h1 className="text-2xl font-extrabold mb-2 text-red-400 text-center">Account Blocked</h1>
        <p className="text-xs text-white/40 text-center mb-5">
          Your access to SecretGPV has been suspended.
        </p>

        <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 mb-5">
          <div className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-red-300 mb-1">
            <ShieldAlert className="w-3.5 h-3.5" /> Reason
          </div>
          <p className="text-sm text-white/85">{reason}</p>
        </div>

        {loadingAppeal ? (
          <div className="flex justify-center py-6">
            <Loader2 className="w-5 h-5 animate-spin text-white/40" />
          </div>
        ) : pending ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-center"
          >
            <Clock className="w-9 h-9 text-amber-300 mx-auto mb-2" />
            <h3 className="text-base font-bold text-amber-200 mb-1">Reviewing Application</h3>
            <p className="text-[11px] text-white/60 leading-relaxed">
              Your appeal has been received. Our team will review it and update your account status soon.
            </p>
          </motion.div>
        ) : appealDoc?.status === "rejected" ? (
          <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-center mb-4">
            <p className="text-xs text-red-300 font-semibold mb-2">Previous appeal was reviewed and not approved.</p>
            <p className="text-[11px] text-white/50">You may submit a new appeal below.</p>
          </div>
        ) : null}

        {!pending && (
          <>
            <label className="block text-[11px] uppercase tracking-wider text-white/50 mb-2 mt-1">
              Appeal Description
            </label>
            <textarea
              value={appeal}
              onChange={(e) => setAppeal(e.target.value.slice(0, 1000))}
              placeholder="Explain why your account should be reinstated..."
              rows={5}
              className="w-full bg-black/30 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-emerald-400/40 resize-none"
            />
            <div className="flex items-center justify-between mt-1 mb-3">
              <span className="text-[10px] text-white/30">{appeal.length}/1000</span>
            </div>

            <button
              onClick={submit}
              disabled={submitting || appeal.trim().length < 10}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-semibold text-sm shadow-lg shadow-emerald-500/25 active:scale-[0.98] transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              {submitting ? "Sending..." : "Send Appeal"}
            </button>
          </>
        )}

        {appealDoc?.status === "approved" && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <p className="text-[11px] text-emerald-200">Appeal approved — refreshing access...</p>
          </div>
        )}

        <p className="text-[10px] text-white/30 text-center mt-5">
          If this is a mistake, your appeal will be reviewed manually.
        </p>
      </motion.div>
    </div>
  );
};

export default BlockGate;
