import React, { useEffect, useState } from "react";
import { Shield, LifeBuoy, LogOut, Loader2, Check, AlertTriangle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { usePin } from "@/contexts/PinContext";
import { verifyPin, resetPinWithRecovery, ensureRecoveryCodes, recordFailedAttempt, clearFailedAttempts, getSecurity } from "@/lib/pinSecurity";
import { Keypad } from "@/components/PinModal";
import { toast } from "sonner";
import logoSrc from "@/assets/logo.png";

const PIN_LEN = 6;

const AppLockGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, userData, logout } = useAuth();
  const { pinEnabled, locked, unlock, loading } = usePin();
  const [step, setStep] = useState<"pin" | "forgot-code" | "forgot-newpin" | "forgot-confirm" | "fresh-codes">("pin");
  const [pin, setPin] = useState("");
  const [recCode, setRecCode] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(false);
  const [err, setErr] = useState("");
  const [cooldownUntil, setCooldownUntil] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [freshCodes, setFreshCodes] = useState<string[] | null>(null);

  // Cooldown ticker
  useEffect(() => {
    if (!cooldownUntil) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [cooldownUntil]);

  // Load existing cooldown when locked screen shows
  useEffect(() => {
    if (!locked || !user) return;
    getSecurity(user.uid).then(s => {
      if (s?.lockedUntil) {
        const t = new Date(s.lockedUntil as any).getTime();
        if (t > Date.now()) setCooldownUntil(t);
      }
    }).catch(() => {});
  }, [locked, user]);

  // Auto-PIN-verify on full entry
  useEffect(() => {
    if (step === "pin" && pin.length === PIN_LEN && !busy) handleVerify(pin);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin]);
  useEffect(() => { if (step === "forgot-code" && recCode.length === 6) setTimeout(() => setStep("forgot-newpin"), 200); }, [recCode, step]);
  useEffect(() => { if (step === "forgot-newpin" && newPin.length === PIN_LEN) setTimeout(() => setStep("forgot-confirm"), 200); }, [newPin, step]);
  useEffect(() => {
    if (step === "forgot-confirm" && confirmPin.length === PIN_LEN && !busy) handleForgot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [confirmPin]);

  // While the pin state is loading, keep rendering children to avoid an
  // unmount/remount flicker on initial load. The pin overlay (below) will
  // still appear over the content once we know the user is locked.
  if (loading) return <>{children}</>;
  if (!pinEnabled || !locked) return <>{children}</>;

  const cooldownLeft = cooldownUntil ? Math.max(0, Math.ceil((cooldownUntil - now) / 1000)) : 0;
  const inCooldown = cooldownLeft > 0;

  const flashError = (msg: string) => {
    setErr(msg); setShake(true);
    setTimeout(() => { setShake(false); setErr(""); }, 600);
  };

  async function handleVerify(val: string) {
    if (!user || inCooldown) return;
    setBusy(true);
    const ok = await verifyPin(user.uid, val);
    if (ok) {
      await clearFailedAttempts(user.uid).catch(() => {});
      setBusy(false);
      // Auto-migrate legacy users → generate codes silently in background
      ensureRecoveryCodes(user.uid).then(codes => {
        if (codes) {
          setFreshCodes(codes);
          setStep("fresh-codes");
          // unlock will happen when they finish the codes screen
          return;
        }
        unlock();
        setPin("");
      }).catch(() => { unlock(); setPin(""); });
    } else {
      const { lockedUntil } = await recordFailedAttempt(user.uid).catch(() => ({ lockedUntil: null as number | null }));
      if (lockedUntil) setCooldownUntil(lockedUntil);
      setBusy(false);
      flashError("Wrong PIN");
      setPin("");
    }
  }

  async function handleForgot() {
    if (!user) return;
    if (newPin !== confirmPin) { flashError("PINs do not match"); setConfirmPin(""); return; }
    setBusy(true);
    const res = await resetPinWithRecovery(user.uid, recCode, newPin);
    setBusy(false);
    if (!res.ok) {
      flashError("Invalid Recovery Code");
      setStep("forgot-code"); setRecCode(""); setNewPin(""); setConfirmPin("");
      return;
    }
    toast.success("PIN reset");
    if (res.freshCodes) { setFreshCodes(res.freshCodes); setStep("fresh-codes"); return; }
    unlock();
  }

  return (
    <div className="fixed inset-0 z-[10000] bg-gradient-to-b from-[#0b1220] via-[#0f172a] to-[#020617] flex flex-col items-center justify-center p-5 overflow-y-auto">
      <div className="absolute inset-0 opacity-30 pointer-events-none" style={{ background: "radial-gradient(circle at 30% 20%, rgba(34,197,94,0.12), transparent 50%), radial-gradient(circle at 70% 80%, rgba(59,130,246,0.10), transparent 50%)" }} />
      <div className="relative w-full max-w-sm flex flex-col items-center my-auto">
        {step === "pin" && (
          <>
            <p className="text-white/45 text-[11px] mb-4 tracking-widest uppercase">{userData?.displayName || userData?.email || "Locked"}</p>
            {inCooldown ? (
              <div className="w-full p-6 rounded-3xl bg-red-500/5 border border-red-500/20 backdrop-blur text-center">
                <AlertTriangle className="w-8 h-8 text-red-400 mx-auto mb-2" />
                <p className="text-white text-sm font-semibold">Too many attempts</p>
                <p className="text-white/60 text-xs mt-2">Try again in <span className="text-red-300 font-bold">{cooldownLeft}s</span></p>
              </div>
            ) : (
              <Keypad value={pin} onChange={setPin} title="Enter PIN" subtitle="Unlock SecretGPV" error={err} shake={shake} />
            )}
            {!inCooldown && (
              <button onClick={() => { setRecCode(""); setNewPin(""); setConfirmPin(""); setStep("forgot-code"); }} className="text-xs text-white/50 hover:text-emerald-300 flex items-center gap-1.5 mt-6 transition">
                <LifeBuoy className="w-3.5 h-3.5" /> Forgot PIN?
              </button>
            )}
          </>
        )}

        {step === "forgot-code" && (
          <Keypad value={recCode} onChange={setRecCode} length={6} title="Recovery Code" subtitle="6-digit code from your saved list" error={err} shake={shake} onCancel={() => setStep("pin")} />
        )}
        {step === "forgot-newpin" && (
          <Keypad value={newPin} onChange={setNewPin} title="New PIN" subtitle="6 digits" error={err} shake={shake} onCancel={() => { setNewPin(""); setStep("forgot-code"); }} />
        )}
        {step === "forgot-confirm" && (
          <Keypad value={confirmPin} onChange={setConfirmPin} title="Confirm New PIN" error={err} shake={shake} onCancel={() => { setConfirmPin(""); setStep("forgot-newpin"); }} />
        )}

        {step === "fresh-codes" && freshCodes && (
          <FreshCodes codes={freshCodes} email={userData?.email} name={userData?.displayName} onDone={() => { setFreshCodes(null); unlock(); }} />
        )}

        {step === "pin" && (
          <button onClick={logout} className="mt-8 text-[11px] text-white/30 hover:text-white/70 flex items-center gap-1.5 transition">
            <LogOut className="w-3 h-3" /> Sign out
          </button>
        )}
        {busy && <Loader2 className="w-4 h-4 animate-spin text-emerald-400 mt-4" />}
      </div>
    </div>
  );
};

const FreshCodes: React.FC<{ codes: string[]; email?: string; name?: string; onDone: () => void }> = ({ codes, email, name, onDone }) => {
  const [showFinish, setShowFinish] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setShowFinish(true), 6000);
    return () => clearTimeout(t);
  }, []);

  const dl = async () => {
    const { downloadRecoveryPdf } = await import("@/lib/pinSecurity");
    downloadRecoveryPdf({ codes, userEmail: email, displayName: name });
    setDownloaded(true);
  };
  const copy = () => { navigator.clipboard.writeText(codes.join("\n")); toast.success("Copied"); };

  return (
    <div className="w-full text-center">
      <img src={logoSrc} alt="" className="w-12 h-12 rounded-2xl mx-auto mb-3 shadow-xl" />
      <div className="w-12 h-12 mx-auto rounded-full bg-emerald-500/10 border border-emerald-400/30 flex items-center justify-center mb-3">
        <Shield className="w-6 h-6 text-emerald-300" />
      </div>
      <h3 className="text-white text-base font-semibold mb-1">Save your new recovery codes</h3>
      <p className="text-[11px] text-white/50 mb-4">Each works ONE time. We won't show them again.</p>
      <div className="grid grid-cols-1 gap-2 mb-3">
        {codes.map((c, i) => (
          <div key={i} className="px-4 py-3 rounded-xl bg-white/5 border border-emerald-500/20 backdrop-blur tracking-[0.4em] text-emerald-200 text-lg font-mono font-bold">{c}</div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2 mb-4">
        <button onClick={copy} className="py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-[11px] font-semibold active:scale-95 transition">Copy</button>
        <button onClick={dl} className="py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-[11px] font-semibold active:scale-95 transition">Download PDF</button>
      </div>
      {showFinish ? (
        <button onClick={onDone} className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-semibold text-sm active:scale-[0.98] transition shadow-lg shadow-emerald-500/30 animate-in fade-in slide-in-from-bottom-2 duration-500 flex items-center justify-center gap-2">
          <Check className="w-4 h-4" /> Continue to Dashboard
        </button>
      ) : (
        <p className="text-[10px] text-white/30">Save them before continuing…</p>
      )}
    </div>
  );
};

export default AppLockGate;
