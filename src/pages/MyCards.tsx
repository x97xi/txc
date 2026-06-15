import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import RedeemCard from "@/components/RedeemCard";
import { redeemCard, type RedeemCardDoc, type PlanName } from "@/lib/cards";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { ArrowLeft, CreditCard, KeyRound, Wallet, Lock, AlertTriangle, Plus } from "lucide-react";

const planAccent: Record<PlanName, string> = {
  Free: "from-zinc-500/30 to-zinc-700/20",
  Pro: "from-cyan-500/30 to-cyan-700/20",
  Premium: "from-fuchsia-500/30 to-violet-700/20",
  Elite: "from-amber-400/30 to-orange-600/20",
};

class CardErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
  constructor(props: any) { super(props); this.state = { hasError: false }; }
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(err: any) { console.warn("[MyCards] card render failed", err); }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex items-center gap-2 p-4 rounded-2xl bg-red-500/10 border border-red-400/20 text-sm text-red-200 w-full justify-center">
          <AlertTriangle className="w-4 h-4 text-red-400" /> This card couldn't be displayed.
        </div>
      );
    }
    return this.props.children;
  }
}

const MyCards: React.FC = () => {
  const { user, userData } = useAuth();
  const navigate = useNavigate();
  const [cards, setCards] = useState<RedeemCardDoc[]>([]);
  const [externalCode, setExternalCode] = useState("");
  const [externalPin, setExternalPin] = useState("");
  const [externalPlan, setExternalPlan] = useState<PlanName>("Pro");
  const [needsPin, setNeedsPin] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);

  const profileName = useMemo(
    () => userData?.displayName || user?.displayName || "Member",
    [userData, user],
  );

  useEffect(() => {
    if (!user) return;
    let owned: RedeemCardDoc[] = [];
    let redeemed: RedeemCardDoc[] = [];

    const merge = () => {
      const map = new Map<string, RedeemCardDoc>();
      
      // Combine records strictly ensuring document identity is verified
      [...redeemed, ...owned].forEach((c) => {
        if (!c) return;
        
        // FIX: Prioritize custom document ID injection to prevent fallback collisions
        const key = (c as any).id || c.cardId || c.code;
        if (!key) return;

        const existing = map.get(key);
        
        // Quality check score logic
        const getScore = (x: any) => {
          let score = 0;
          if (x.code || x.cardId) score += 2;
          if (x.pin || x.cardPin) score += 2;
          if (!x.redeemed) score += 1;
          return score;
        };

        if (!existing || getScore(c) > getScore(existing)) {
          map.set(key, c);
        }
      });
      
      setCards(Array.from(map.values()).sort((a, b) => (b.generatedAt || 0) - (a.generatedAt || 0)));
    };
    
    const handleErr = (label: string) => (err: any) => console.warn(`[MyCards] ${label}`, err?.message || err);

    // FIX: Extracting document ID explicitly during snapshot mapped retrieval
    const unsubOwned = onSnapshot(
      query(collection(db, "redeem_cards"), where("ownerUid", "==", user.uid)),
      (snap) => { 
        owned = snap.docs.map((d) => ({ id: d.id, ...d.data() } as any)); 
        merge(); 
      },
      handleErr("owned"),
    );

    const unsubRedeemed = onSnapshot(
      query(collection(db, "redeem_cards"), where("redeemedBy", "==", user.uid)),
      (snap) => { 
        redeemed = snap.docs.map((d) => ({ id: d.id, ...d.data() } as any)); 
        merge(); 
      },
      handleErr("redeemed"),
    );

    return () => { unsubOwned(); unsubRedeemed(); };
  }, [user]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const doRedeem = async (code: string, pin?: string, plan?: PlanName) => {
    if (!user) return;
    if (cooldown > 0) return toast.error(`Wait ${cooldown}s before trying again.`);
    setBusy(true);
    try {
      const r = await redeemCard({
        code: code.trim().toUpperCase(),
        pin: pin?.trim(),
        uid: user.uid,
        selectedPlan: plan || externalPlan,
      });
      toast.success(`Activated ${r.plan} plan 🎉`);
      setNeedsPin(false); setExternalCode(""); setExternalPin("");
    } catch (e: any) {
      if (e.payload?.needsPin) { setNeedsPin(true); toast.message("Enter the 6-digit PIN to redeem this card."); }
      else if (e.payload?.cooldownSec) { setCooldown(e.payload.cooldownSec); toast.error(e.message); }
      else toast.error(e.message || "Redemption failed");
    } finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen bg-[#05060d] text-white px-4 sm:px-6 py-8 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-32 -left-32 w-[420px] h-[420px] rounded-full bg-violet-500/15 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 w-[420px] h-[420px] rounded-full bg-emerald-500/10 blur-[120px]" />

      <div className="relative max-w-2xl mx-auto">
        <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm text-white/60 hover:text-white transition">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>

        <div className="mt-6 mb-8">
          <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.3em] text-emerald-400 mb-2">
            <CreditCard className="w-3.5 h-3.5" /> My Cards
          </div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Redeem Cards</h1>
          <p className="text-white/55 mt-2 text-sm">Activate a plan, or redeem a card you received from someone else.</p>
        </div>

        {/* External code redeem */}
        <div className="rounded-3xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-5 mb-8">
          <div className="flex items-center gap-2 text-sm font-semibold mb-3">
            <KeyRound className="w-4 h-4 text-emerald-400" /> Redeem a code
          </div>
          <div className="grid sm:grid-cols-[1fr,140px,150px] gap-2">
            <input
              value={externalCode}
              onChange={(e) => setExternalCode(e.target.value.toUpperCase())}
              placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"
              className="bg-black/40 border border-white/10 rounded-xl px-4 py-3 font-mono tracking-widest text-sm focus:outline-none focus:border-emerald-400/50"
            />
            <select
              value={externalPlan}
              onChange={(e) => setExternalPlan(e.target.value as PlanName)}
              className="bg-black/40 border border-white/10 rounded-xl px-3 py-3 text-sm"
            >
              {(["Pro", "Premium", "Elite"] as PlanName[]).map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <button
              disabled={busy || cooldown > 0 || !externalCode}
              onClick={() => doRedeem(externalCode, needsPin ? externalPin : undefined)}
              className="rounded-xl px-4 py-3 font-bold text-sm bg-emerald-500 text-black hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {cooldown > 0 ? `Wait ${cooldown}s` : busy ? "..." : "Activate"}
            </button>
          </div>
          {needsPin && (
            <input
              value={externalPin}
              onChange={(e) => setExternalPin((e.target.value || "").replace(/\D/g, "").slice(0, 6))}
              placeholder="6-digit PIN"
              className="mt-3 bg-black/40 border border-yellow-400/30 rounded-xl px-4 py-3 font-mono tracking-widest text-sm w-full sm:w-48 focus:outline-none focus:border-yellow-400"
            />
          )}
        </div>

        {/* Vault container with stacked cards */}
        {cards.length === 0 ? (
          <div className="text-center py-16 px-6 rounded-3xl border border-white/10 bg-white/[0.03] backdrop-blur-xl">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-emerald-500/10 border border-emerald-400/20 flex items-center justify-center">
              <Wallet className="w-7 h-7 text-emerald-300/80" />
            </div>
            <h3 className="text-lg font-bold text-white mb-1">No Cards Found</h3>
            <p className="text-sm text-white/55 mb-6">You haven't created or received any redeem cards yet.</p>
            <Link
              to="/card-order"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-black font-bold text-sm hover:brightness-110 active:scale-[0.97] transition shadow-lg shadow-emerald-500/20"
            >
              <Plus className="w-4 h-4" /> Create Your First Card
            </Link>
          </div>
        ) : (
          <div className="relative rounded-[2rem] border border-white/10 bg-gradient-to-b from-white/[0.06] to-white/[0.02] backdrop-blur-2xl shadow-[0_30px_80px_-20px_rgba(0,0,0,0.7)] overflow-hidden">
            <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-white/10">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center">
                  <Wallet className="w-4 h-4 text-emerald-300" />
                </div>
                <div>
                  <p className="text-sm font-bold">Card Vault</p>
                  <p className="text-[10px] text-white/45 uppercase tracking-wider">
                    {cards.length} card{cards.length === 1 ? "" : "s"}
                  </p>
                </div>
              </div>
              <Lock className="w-4 h-4 text-emerald-300/60" />
            </div>

            <div className="max-h-[70vh] overflow-y-auto overscroll-contain px-3 sm:px-5 py-5 space-y-5 scroll-smooth"
              style={{ scrollbarWidth: "thin" }}>
              {cards.map((card, idx) => {
                if (!card) return null;

                return (
                  <motion.div
                    key={(card as any).id || card.cardId || card.code || idx}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: Math.min(idx * 0.05, 0.4) }}
                    className={`relative rounded-3xl border border-white/10 bg-gradient-to-br ${planAccent[card.plan || "Pro"] || "from-white/5 to-white/0"} p-4 sm:p-5 backdrop-blur-xl shadow-[0_10px_30px_-12px_rgba(0,0,0,0.6)]`}
                  >
                    <div className="flex flex-col items-center">
                      <CardErrorBoundary>
                        <RedeemCard
                          card={card}
                          username={profileName}
                          onActivate={card.ownerUid === user?.uid && !card.redeemed ? async (c) => { await doRedeem(c, undefined, card.plan); } : undefined}
                        />
                      </CardErrorBoundary>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-8 text-center">
          <button
            onClick={() => navigate("/dashboard")}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-white/80 hover:bg-white/10 transition"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
};

export default MyCards;
