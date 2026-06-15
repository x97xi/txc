import React, { useState } from "react";
import { collection, doc, getDocs, query, where, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { toast } from "sonner";
import { Search, Ban, ShieldCheck, Loader2, User as UserIcon, Mail, IdCard } from "lucide-react";

interface FoundUser {
  uid: string;
  email: string;
  displayName: string;
  numericUid: string;
  blocked: boolean;
  planName?: string;
}

const UserBlock: React.FC = () => {
  const [numId, setNumId] = useState("");
  const [reason, setReason] = useState("");
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState(false);
  const [found, setFound] = useState<FoundUser | null>(null);
  const [notFound, setNotFound] = useState(false);

  const search = async () => {
    const id = numId.trim();
    if (!id) {
      toast.error("Enter a user ID");
      return;
    }
    setSearching(true);
    setFound(null);
    setNotFound(false);
    try {
      const snap = await getDocs(query(collection(db, "users"), where("numericUid", "==", id)));
      if (snap.empty) {
        setNotFound(true);
        return;
      }
      const d = snap.docs[0];
      const data = d.data() as any;
      setFound({
        uid: d.id,
        email: data.email || "",
        displayName: data.displayName || "",
        numericUid: data.numericUid || "",
        blocked: !!data.blocked,
        planName: data.planName,
      });
    } catch (e: any) {
      toast.error(e?.message || "Search failed");
    } finally {
      setSearching(false);
    }
  };

  const toggleBlock = async () => {
    if (!found) return;
    setBusy(true);
    try {
      const newBlocked = !found.blocked;
      const payload: any = {
        blocked: newBlocked,
      };
      if (newBlocked) {
        payload.blockedAt = serverTimestamp();
        if (reason.trim()) payload.blockReason = reason.trim();
      } else {
        payload.restorePending = true;
        payload.unblockedAt = serverTimestamp();
      }
      await updateDoc(doc(db, "users", found.uid), payload);
      toast.success(newBlocked ? "User blocked" : "User unblocked (restore pending)");
      setFound({ ...found, blocked: newBlocked });
    } catch (e: any) {
      toast.error(e?.message || "Operation failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h3 className="font-semibold mb-4 flex items-center gap-2">
        <Ban className="w-5 h-5 text-red-400" /> User Block
      </h3>

      <div className="p-4 rounded-2xl bg-white/5 border border-white/10 mb-4">
        <label className="block text-[10px] uppercase tracking-wider text-white/50 mb-2">
          Numeric User ID
        </label>
        <div className="flex gap-2">
          <input
            value={numId}
            onChange={(e) => setNumId(e.target.value.replace(/\D/g, "").slice(0, 8))}
            onKeyDown={(e) => e.key === "Enter" && search()}
            placeholder="e.g. 12345678"
            inputMode="numeric"
            className="flex-1 bg-black/30 border border-white/10 rounded-xl px-4 py-3 font-mono tracking-widest text-white outline-none focus:border-emerald-400/40"
          />
          <button
            onClick={search}
            disabled={searching || !numId}
            className="px-5 py-3 rounded-xl bg-emerald-500 text-black font-bold text-sm hover:brightness-110 disabled:opacity-40 flex items-center gap-2"
          >
            {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            Search
          </button>
        </div>
      </div>

      {notFound && (
        <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-center text-sm text-red-300">
          No user found with that ID.
        </div>
      )}

      {found && (
        <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <UserIcon className="w-4 h-4 text-white/50" />
              <p className="font-semibold">{found.displayName || "Unknown"}</p>
            </div>
            <span className={`text-[10px] px-2 py-1 rounded-full font-semibold uppercase tracking-wider ${
              found.blocked
                ? "bg-red-500/20 text-red-300 border border-red-400/30"
                : "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
            }`}>
              {found.blocked ? "Blocked" : "Active"}
            </span>
          </div>
          <div className="text-xs text-white/60 flex items-center gap-2">
            <Mail className="w-3.5 h-3.5" /> {found.email || "—"}
          </div>
          <div className="text-xs text-white/60 flex items-center gap-2 font-mono">
            <IdCard className="w-3.5 h-3.5" /> {found.numericUid}
          </div>
          {found.planName && (
            <div className="text-xs text-white/60">Plan: <span className="text-white">{found.planName}</span></div>
          )}

          {!found.blocked && (
            <div>
              <label className="block text-[10px] uppercase tracking-wider text-white/50 mb-1.5 mt-2">
                Block reason (optional)
              </label>
              <input
                value={reason}
                onChange={(e) => setReason(e.target.value.slice(0, 200))}
                placeholder="For fake screenshot sending..."
                className="w-full bg-black/30 border border-white/10 rounded-xl px-3 py-2 text-sm text-white outline-none focus:border-red-400/40"
              />
            </div>
          )}

          <button
            onClick={toggleBlock}
            disabled={busy}
            className={`w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition ${
              found.blocked
                ? "bg-emerald-500 text-black hover:brightness-110"
                : "bg-red-500 text-white hover:brightness-110"
            } disabled:opacity-50`}
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> :
              found.blocked ? <ShieldCheck className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
            {found.blocked ? "Unblock User" : "Block User"}
          </button>
        </div>
      )}
    </div>
  );
};

export default UserBlock;
