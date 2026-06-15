import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { redeemCard, type PlanName } from "@/lib/cards";
import { toast } from "sonner";
import { ArrowLeft, KeyRound, Lock, Sparkles, Loader2, CheckCircle2, XCircle, Clock, ShieldAlert } from "lucide-react";

/**
 * Modern premium glassmorphism redeem activation page.
 * Replaces the old "Upgrade → Plan → Payment" flow.
 *
 * Flow: Upgrade → Pricing → Redeem (this page).
 * Optional ?plan=Pro|Premium|Elite is pre-selected.
 */

type Status = "idle" | "loading" | "needsPin" | "success" | "error";

const PLANS: PlanName[] = ["Pro", "Premium", "Elite"];

const Redeem: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const initialPlan = (params.get("plan") as PlanName) || "Pro";

  const [plan, setPlan] = useState<PlanName>(PLANS.includes(initialPlan) ? initialPlan : "Pro");
  const [code, setCode] = useState("");
  const [pin, setPin] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const onChangeCode = (raw: string) => {
    const v = raw.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 30);
    setCode(v);
  };

  const submit = async (withPin?: string) => {
    if (!user) return toast.error("Please sign in first");
    if (!code.trim()) return toast.error("Enter your redeem code");
    if (cooldown > 0) return;

    setStatus("loading");
    setErrorMsg("");
    try {
      await redeemCard({
        code: code.trim().toUpperCase(),
        pin: (withPin ?? pin)?.trim() || undefined,
        uid: user.uid,
        selectedPlan: plan,
      });
      setStatus("success");
      setTimeout(() => navigate("/dashboard"), 2200);
    } catch (e: any) {
      const payload = e?.payload || {};
      if (payload.needsPin) {
        setStatus("needsPin");
        setErrorMsg("This card is owned by another user — enter the 6-digit PIN to redeem.");
        return;
      }
      if (payload.cooldownSec) {
        setCooldown(payload.cooldownSec);
      }
      setStatus("error");
      setErrorMsg(e?.message || "Activation failed");
    }
  };

  // ---------- SUCCESS state ----------
  if (status === "success") {
    return (
      <div className="min-h-screen bg-[#05060d] text-white flex items-center justify-center px-6">
        <div className="text-center animate-fade-in max-w-md">
          <div className="w-24 h-24 rounded-full bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="w-14 h-14 text-emerald-400" />
          </div>
          <h1 className="text-3xl font-bold mb-2">Plan Activated</h1>
          <p className="text-white/60">Your <span className="text-emerald-400 font-semibold">{plan}</span> plan is live for 30 days 🎉</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#05060d] text-white px-4 py-6 relative overflow-hidden">
      {/* Premium gradient blobs */}
      <div className="pointer-events-none absolute -top-32 -left-32 w-[460px] h-[460px] rounded-full bg-emerald-500/15 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 w-[460px] h-[460px] rounded-full bg-violet-500/15 blur-[120px]" />

      <div className="relative max-w-lg mx-auto">
        <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm text-white/60 hover:text-white transition">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>

        <div className="mt-6 mb-6 text-center">
          <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.3em] text-emerald-400 mb-3">
            <Sparkles className="w-3.5 h-3.5" /> Redeem Activation
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Activate your plan</h1>
          <p className="text-sm text-white/55 mt-2">Enter your SecretGPV Redeem Card code to unlock premium access.</p>
        </div>

        {/* Glass card */}
        <div className="rounded-3xl border border-white/10 bg-white/[0.04] backdrop-blur-2xl p-5 sm:p-6 shadow-2xl">
          {/* Plan tabs */}
          <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-black/40 border border-white/10 mb-5">
            {PLANS.map((p) => (
              <button
                key={p}
                onClick={() => setPlan(p)}
                className={`py-2 rounded-xl text-xs font-bold uppercase tracking-widest transition ${
                  plan === p
                    ? p === "Elite"
                      ? "bg-gradient-to-br from-amber-300 to-yellow-600 text-black"
                      : p === "Premium"
                      ? "bg-gradient-to-br from-purple-500 to-fuchsia-600 text-white"
                      : "bg-gradient-to-br from-cyan-400 to-teal-600 text-white"
                    : "text-white/50 hover:text-white"
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          {/* Code input */}
          <label className="block text-[11px] uppercase tracking-widest text-white/50 mb-2">Redeem Code</label>
          <div className="relative">
            <KeyRound className="w-4 h-4 text-white/40 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              value={code}
              onChange={(e) => onChangeCode(e.target.value)}
              onPaste={(e) => {
                const t = e.clipboardData.getData("text").toUpperCase().replace(/[^A-Z0-9-]/g, "");
                if (t) { e.preventDefault(); setCode(t.slice(0, 30)); }
              }}
              placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"
              autoFocus
              spellCheck={false}
              className="w-full bg-black/40 border border-white/10 rounded-2xl pl-11 pr-4 py-4 font-mono tracking-[0.25em] text-base focus:outline-none focus:border-emerald-400/60 focus:bg-black/60 transition"
            />
          </div>

          {/* PIN input — only when needed */}
          {status === "needsPin" && (
            <div className="mt-4 animate-fade-in">
              <label className="block text-[11px] uppercase tracking-widest text-yellow-400 mb-2">PIN Required</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-white/40 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="6-digit PIN"
                  inputMode="numeric"
                  autoFocus
                  className="w-full bg-black/40 border border-yellow-400/30 rounded-2xl pl-11 pr-4 py-4 font-mono tracking-[0.4em] text-base focus:outline-none focus:border-yellow-400 transition"
                />
              </div>
            </div>
          )}

          {/* Error message */}
          {status === "error" && errorMsg && (
            <div className="mt-4 p-3 rounded-xl bg-red-500/10 border border-red-400/30 flex items-start gap-2 animate-fade-in">
              {cooldown > 0 ? <Clock className="w-4 h-4 text-red-300 flex-shrink-0 mt-0.5" /> : <XCircle className="w-4 h-4 text-red-300 flex-shrink-0 mt-0.5" />}
              <p className="text-sm text-red-200">{cooldown > 0 ? `Cooldown active — try again in ${cooldown}s.` : errorMsg}</p>
            </div>
          )}
          {status === "needsPin" && (
            <div className="mt-3 p-3 rounded-xl bg-yellow-500/10 border border-yellow-400/30 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-yellow-300 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-yellow-200">{errorMsg}</p>
            </div>
          )}

          {/* Activate button */}
          <button
            onClick={() => submit()}
            disabled={status === "loading" || !code.trim() || cooldown > 0}
            className="mt-5 w-full py-4 rounded-2xl font-bold text-white text-base transition hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            style={{ background: "linear-gradient(135deg, #10b981, #059669)", boxShadow: "0 15px 40px rgba(16,185,129,0.35)" }}
          >
            {status === "loading" ? (
              <><Loader2 className="w-5 h-5 animate-spin" /> Verifying…</>
            ) : cooldown > 0 ? (
              <>Wait {cooldown}s</>
            ) : (
              <><Sparkles className="w-5 h-5" /> Activate {plan}</>
            )}
          </button>

          {/* Helper links */}
          <div className="mt-4 flex items-center justify-between text-xs">
            <Link to="/card-order" className="text-white/50 hover:text-emerald-400 transition">Don't have a card? Order one →</Link>
            <Link to="/my-cards" className="text-white/50 hover:text-white transition">My Cards</Link>
          </div>
        </div>

        <p className="mt-6 text-center text-[11px] text-white/35">
          Codes are verified securely on our servers. Never share your PIN.
        </p>
      </div>
    </div>
  );
};

export default Redeem;
