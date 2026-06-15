import React, { useEffect, useMemo, useState } from "react";
import { collection, doc, onSnapshot, orderBy, query, updateDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { toast } from "sonner";
import { Inbox, Mail, IdCard, Copy, ShieldCheck, Loader2, MessageSquare, Calendar } from "lucide-react";
import DateRangeFilter, { applyDateFilter, defaultDateFilter, DateFilterState } from "./DateRangeFilter";

interface AppealEntry {
  id: string;
  uid: string;
  numericUid: string;
  name: string;
  email: string;
  reason: string;
  appeal: string;
  status: "pending" | "approved" | "rejected";
  createdAt: any;
}

const tsToDate = (ts: any): Date | null => {
  if (!ts) return null;
  if (ts.toDate) return ts.toDate();
  if (ts.seconds) return new Date(ts.seconds * 1000);
  return null;
};

const BlockedAppeals: React.FC = () => {
  const [appeals, setAppeals] = useState<AppealEntry[]>([]);
  const [filter, setFilter] = useState<DateFilterState>(defaultDateFilter);
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(
      query(collection(db, "block_appeals"), orderBy("createdAt", "desc")),
      (snap) => {
        setAppeals(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) })));
        setLoading(false);
      },
      (err) => {
        console.warn("[B.A] listener", err);
        setLoading(false);
      },
    );
    return () => unsub();
  }, []);

  const filtered = useMemo(() => {
    const dated = applyDateFilter(appeals, filter, (a) => tsToDate(a.createdAt));
    return statusFilter === "all" ? dated : dated.filter((a) => a.status === statusFilter);
  }, [appeals, filter, statusFilter]);

  const copy = (text: string, label: string) => {
    navigator.clipboard.writeText(text).then(() => toast.success(`${label} copied`));
  };

  const unblock = async (a: AppealEntry) => {
    setBusyId(a.id);
    try {
      await updateDoc(doc(db, "users", a.uid), {
        blocked: false,
        restorePending: true,
        unblockedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, "block_appeals", a.id), {
        status: "approved",
        reviewedAt: serverTimestamp(),
      });
      toast.success(`${a.name || "User"} unblocked`);
    } catch (e: any) {
      toast.error(e?.message || "Failed to unblock");
    } finally {
      setBusyId(null);
    }
  };

  const reject = async (a: AppealEntry) => {
    setBusyId(a.id);
    try {
      await updateDoc(doc(db, "block_appeals", a.id), {
        status: "rejected",
        reviewedAt: serverTimestamp(),
      });
      toast.success("Appeal rejected");
    } catch (e: any) {
      toast.error(e?.message || "Failed");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <h3 className="font-semibold mb-4 flex items-center gap-2">
        <Inbox className="w-5 h-5 text-red-400" /> Blocked Appeals ({filtered.length})
      </h3>

      <DateRangeFilter value={filter} onChange={setFilter} />

      <div className="flex gap-2 mb-4 flex-wrap">
        {(["all", "pending", "approved", "rejected"] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold capitalize transition ${
              statusFilter === s ? "bg-emerald-500 text-black" : "bg-white/5 text-white/60 hover:bg-white/10"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-10 text-white/40 text-sm">Loading appeals...</div>
      ) : filtered.length === 0 ? (
        <p className="text-white/40 text-sm py-10 text-center">No appeals found.</p>
      ) : (
        <div className="space-y-3">
          {filtered.map((a) => {
            const d = tsToDate(a.createdAt);
            return (
              <div key={a.id} className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md">
                <div className="flex items-start justify-between gap-3 mb-3 flex-wrap">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <p className="font-semibold text-white">{a.name || "Unknown"}</p>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase tracking-wider ${
                        a.status === "pending" ? "bg-amber-500/20 text-amber-300 border border-amber-400/30" :
                        a.status === "approved" ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30" :
                        "bg-red-500/20 text-red-300 border border-red-400/30"
                      }`}>{a.status}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-white/60 mb-1">
                      <Mail className="w-3 h-3" /> {a.email || "—"}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-white/60">
                      <IdCard className="w-3 h-3" />
                      <span className="font-mono">{a.numericUid || "—"}</span>
                      {a.numericUid && (
                        <button onClick={() => copy(a.numericUid, "UID")} className="p-1 rounded hover:bg-white/10 transition">
                          <Copy className="w-3 h-3 text-white/50" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="text-right text-[10px] text-white/40 flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {d ? d.toLocaleString() : "—"}
                  </div>
                </div>

                {a.reason && (
                  <div className="mb-2 p-2.5 rounded-xl bg-red-500/5 border border-red-500/15">
                    <p className="text-[10px] uppercase tracking-wider text-red-300/80 mb-0.5">Block reason</p>
                    <p className="text-xs text-white/80">{a.reason}</p>
                  </div>
                )}

                <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 mb-3">
                  <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-white/50 mb-1">
                    <MessageSquare className="w-3 h-3" /> Appeal
                  </div>
                  <p className="text-xs text-white/85 whitespace-pre-wrap leading-relaxed">{a.appeal}</p>
                </div>

                {a.status === "pending" && (
                  <div className="flex gap-2">
                    <button
                      disabled={busyId === a.id}
                      onClick={() => unblock(a)}
                      className="flex-1 py-2.5 rounded-xl bg-emerald-500 text-black text-xs font-bold flex items-center justify-center gap-1.5 hover:brightness-110 disabled:opacity-50 transition"
                    >
                      {busyId === a.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                      Unblock
                    </button>
                    <button
                      disabled={busyId === a.id}
                      onClick={() => reject(a)}
                      className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white/70 text-xs font-semibold hover:bg-white/10 disabled:opacity-50 transition"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default BlockedAppeals;
