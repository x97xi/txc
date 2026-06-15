import React, { useEffect, useRef, useState } from "react";
import { X, Shield, AlertTriangle, Loader2, Trash2, RefreshCw, LifeBuoy, ToggleLeft, ToggleRight, KeyRound, Download, Copy, Delete as Backspace, Check } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { usePin } from "@/contexts/PinContext";
import {
  setupPin, changePin, removePin, resetPinWithRecovery,
  setDownloadAllowed, downloadRecoveryPdf, downloadRecoveryTxt, markRecoveryDownloaded,
} from "@/lib/pinSecurity";
import { toast } from "sonner";
import logoSrc from "@/assets/logo.png";

type Mode =
  | "menu"
  | "setup-1" | "setup-2" | "recovery"
  | "change-1" | "change-2" | "change-3"
  | "forgot-1" | "forgot-2" | "forgot-3"
  | "remove";

const PIN_LEN = 6;

const Dot: React.FC<{ filled: boolean; error?: boolean }> = ({ filled, error }) => (
  <div className={`w-3 h-3 rounded-full transition-all duration-150 ${
    error ? "bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.6)]"
    : filled ? "bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.6)]"
    : "border border-emerald-400/40 bg-transparent"
  }`} />
);

export const Keypad: React.FC<{
  value: string;
  onChange: (v: string) => void;
  length?: number;
  title?: string;
  subtitle?: string;
  error?: string;
  shake?: boolean;
  onCancel?: () => void;
}> = ({ value, onChange, length = PIN_LEN, title, subtitle, error, shake, onCancel }) => {
  const press = (n: string) => {
    if (value.length < length) onChange(value + n);
  };
  const backspace = () => onChange(value.slice(0, -1));

  return (
    <div className={`flex flex-col items-center w-full ${shake ? "animate-[shake_0.4s]" : ""}`}>
      <img src={logoSrc} alt="" className="w-12 h-12 rounded-2xl mb-3 shadow-xl" />
      {title && <h3 className="text-white text-base font-semibold tracking-tight">{title}</h3>}
      {subtitle && <p className="text-white/45 text-[11px] mt-1 mb-5 tracking-wide">{subtitle}</p>}
      {!subtitle && <div className="mb-5" />}

      <div className="flex gap-2.5 mb-7">
        {Array.from({ length }).map((_, i) => (
          <Dot key={i} filled={i < value.length} error={!!error} />
        ))}
      </div>

      {error && <p className="text-[11px] text-red-400 mb-3 -mt-3">{error}</p>}

      <div className="grid grid-cols-3 gap-3 w-full max-w-[280px]">
        {[1,2,3,4,5,6,7,8,9].map(n => (
          <button key={n} type="button" onClick={() => press(String(n))}
            className="aspect-square rounded-full bg-white/5 hover:bg-white/10 active:bg-emerald-500/30 active:scale-90 border border-white/10 backdrop-blur text-white text-2xl font-light transition-all duration-100 select-none">
            {n}
          </button>
        ))}
        <button type="button" onClick={onCancel}
          className="aspect-square rounded-full text-white/40 hover:text-white text-[10px] font-semibold uppercase tracking-wider active:scale-90 transition select-none">
          {onCancel ? "Cancel" : ""}
        </button>
        <button type="button" onClick={() => press("0")}
          className="aspect-square rounded-full bg-white/5 hover:bg-white/10 active:bg-emerald-500/30 active:scale-90 border border-white/10 backdrop-blur text-white text-2xl font-light transition-all duration-100 select-none">
          0
        </button>
        <button type="button" onClick={backspace}
          className="aspect-square rounded-full text-white/60 hover:text-white active:scale-90 flex items-center justify-center transition select-none">
          <Backspace className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

const Screen: React.FC<{ children: React.ReactNode; key?: string }> = ({ children }) => (
  <div className="animate-in fade-in slide-in-from-right-4 duration-300 flex-1 flex flex-col">
    {children}
  </div>
);

const PinModal: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const { user, userData } = useAuth();
  const { pinEnabled, downloadAllowed, unlock } = usePin();
  const [mode, setMode] = useState<Mode>("menu");
  const [pin1, setPin1] = useState("");
  const [pin2, setPin2] = useState("");
  const [oldPin, setOldPin] = useState("");
  const [recoveryInput, setRecoveryInput] = useState("");
  const [shownCodes, setShownCodes] = useState<string[] | null>(null);
  const [downloaded, setDownloaded] = useState(false);
  const [showFinish, setShowFinish] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [shake, setShake] = useState(false);

  useEffect(() => {
    if (open) {
      setMode("menu"); setPin1(""); setPin2(""); setOldPin("");
      setRecoveryInput(""); setShownCodes(null); setDownloaded(false);
      setShowFinish(false); setErr(""); setShake(false);
    }
  }, [open]);

  // Auto-progression on full PIN entry
  useEffect(() => {
    if (mode === "setup-1" && pin1.length === PIN_LEN) setTimeout(() => setMode("setup-2"), 200);
  }, [pin1, mode]);
  useEffect(() => {
    if (mode === "setup-2" && pin2.length === PIN_LEN) doSetupConfirm();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin2, mode]);
  useEffect(() => {
    if (mode === "change-1" && oldPin.length === PIN_LEN) setTimeout(() => setMode("change-2"), 200);
  }, [oldPin, mode]);
  useEffect(() => {
    if (mode === "change-2" && pin1.length === PIN_LEN) setTimeout(() => setMode("change-3"), 200);
  }, [pin1, mode]);
  useEffect(() => {
    if (mode === "change-3" && pin2.length === PIN_LEN) doChange();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin2, mode]);
  useEffect(() => {
    if (mode === "forgot-1" && recoveryInput.length === 6) setTimeout(() => setMode("forgot-2"), 200);
  }, [recoveryInput, mode]);
  useEffect(() => {
    if (mode === "forgot-2" && pin1.length === PIN_LEN) setTimeout(() => setMode("forgot-3"), 200);
  }, [pin1, mode]);
  useEffect(() => {
    if (mode === "forgot-3" && pin2.length === PIN_LEN) doForgot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin2, mode]);
  useEffect(() => {
    if (mode === "remove" && oldPin.length === PIN_LEN) doRemove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [oldPin, mode]);

  // Reveal Finish button after delay on recovery screen
  useEffect(() => {
    if (mode === "recovery") {
      setShowFinish(false);
      const t = setTimeout(() => setShowFinish(true), 6000);
      return () => clearTimeout(t);
    }
  }, [mode]);

  if (!open || !user) return null;
  const close = () => { if (!busy) onClose(); };

  const flashError = (msg: string) => {
    setErr(msg); setShake(true);
    setTimeout(() => { setShake(false); setErr(""); }, 600);
  };

  async function doSetupConfirm() {
    if (pin2 !== pin1) { flashError("PINs do not match"); setPin2(""); return; }
    setBusy(true);
    try {
      // CRITICAL: pre-unlock BEFORE the Firestore write so the PinContext snapshot
      // (which fires immediately when pinHash appears) sees the session as unlocked
      // and does not cover the recovery-codes screen on first-time setup.
      unlock();
      const { codes } = await setupPin(user!.uid, pin1);
      unlock(); // re-assert after async, just in case
      setShownCodes(codes);
      setMode("recovery");
      toast.success("PIN activated");
    } catch (e: any) { flashError(e.message || "Failed"); }
    finally { setBusy(false); }
  }

  async function doChange() {
    if (pin2 !== pin1) { flashError("New PINs do not match"); setPin2(""); return; }
    setBusy(true);
    const ok = await changePin(user!.uid, oldPin, pin1);
    setBusy(false);
    if (!ok) { flashError("Old PIN incorrect"); setMode("change-1"); setOldPin(""); setPin1(""); setPin2(""); return; }
    toast.success("PIN updated");
    onClose();
  }

  async function doForgot() {
    if (pin2 !== pin1) { flashError("New PINs do not match"); setPin2(""); return; }
    setBusy(true);
    const res = await resetPinWithRecovery(user!.uid, recoveryInput, pin1);
    setBusy(false);
    if (!res.ok) { flashError("Invalid Recovery Code"); setMode("forgot-1"); setRecoveryInput(""); setPin1(""); setPin2(""); return; }
    if (res.freshCodes) {
      setShownCodes(res.freshCodes); setMode("recovery"); toast.success("PIN reset — new codes generated");
    } else {
      toast.success("PIN reset successful"); onClose();
    }
  }

  async function doRemove() {
    setBusy(true);
    const ok = await removePin(user!.uid, oldPin);
    setBusy(false);
    if (!ok) { flashError("PIN incorrect"); setOldPin(""); return; }
    toast.success("PIN removed");
    onClose();
  }

  const toggleDownload = async () => {
    setBusy(true);
    try { await setDownloadAllowed(user!.uid, !downloadAllowed); toast.success(`Downloads ${!downloadAllowed ? "enabled" : "disabled"}`); }
    finally { setBusy(false); }
  };

  const copyCodes = () => {
    if (!shownCodes) return;
    navigator.clipboard.writeText(shownCodes.join("\n"));
    toast.success("Codes copied");
  };
  const dlPdf = async () => {
    if (!shownCodes) return;
    downloadRecoveryPdf({ codes: shownCodes, userEmail: userData?.email, displayName: userData?.displayName });
    setDownloaded(true);
    try { await markRecoveryDownloaded(user!.uid); } catch {}
  };
  const dlTxt = () => {
    if (!shownCodes) return;
    downloadRecoveryTxt({ codes: shownCodes, userEmail: userData?.email, displayName: userData?.displayName });
    setDownloaded(true);
  };

  const headerTitle = ({
    menu: pinEnabled ? "Manage PIN" : "Set Up PIN",
    "setup-1": "Create PIN",
    "setup-2": "Confirm PIN",
    recovery: "Recovery Codes",
    "change-1": "Old PIN",
    "change-2": "New PIN",
    "change-3": "Confirm New PIN",
    "forgot-1": "Recovery Code",
    "forgot-2": "New PIN",
    "forgot-3": "Confirm New PIN",
    remove: "Remove PIN",
  } as Record<Mode, string>)[mode];

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div onClick={close} className="absolute inset-0 bg-black/80 backdrop-blur-2xl animate-in fade-in duration-200" />
      <div className="relative w-full max-w-sm rounded-[2rem] border border-emerald-500/10 bg-gradient-to-b from-[#111827] to-[#020617] shadow-2xl overflow-hidden animate-in zoom-in-95 fade-in duration-300 flex flex-col" style={{ minHeight: 540 }}>
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-white/5">
          <div className="w-8" />
          <h2 className="text-white text-sm font-semibold tracking-wide">{headerTitle}</h2>
          <button onClick={close} className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/60 transition">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 flex flex-col p-6">
          {mode === "menu" && (
            <Screen>
              <div className="space-y-2 flex-1">
                {!pinEnabled && (
                  <button onClick={() => { setPin1(""); setMode("setup-1"); }} className="w-full flex items-center gap-3 p-4 rounded-2xl bg-emerald-500/5 hover:bg-emerald-500/10 border border-emerald-500/20 transition active:scale-[0.98]">
                    <KeyRound className="w-5 h-5 text-emerald-300" />
                    <div className="text-left flex-1">
                      <p className="text-sm font-semibold text-white">Set up 6-digit PIN</p>
                      <p className="text-[11px] text-white/50">Lock your dashboard with a vault PIN</p>
                    </div>
                  </button>
                )}
                {pinEnabled && (
                  <>
                    <button onClick={() => { setOldPin(""); setPin1(""); setPin2(""); setMode("change-1"); }} className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition active:scale-[0.98]">
                      <RefreshCw className="w-5 h-5 text-blue-300" />
                      <div className="text-left flex-1"><p className="text-sm font-semibold text-white">Change PIN</p></div>
                    </button>
                    <button onClick={() => { setRecoveryInput(""); setPin1(""); setPin2(""); setMode("forgot-1"); }} className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition active:scale-[0.98]">
                      <LifeBuoy className="w-5 h-5 text-amber-300" />
                      <div className="text-left flex-1"><p className="text-sm font-semibold text-white">Forgot PIN</p><p className="text-[11px] text-white/50">Reset using a recovery code</p></div>
                    </button>
                    <button onClick={toggleDownload} disabled={busy} className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition active:scale-[0.98]">
                      {downloadAllowed ? <ToggleRight className="w-5 h-5 text-emerald-300" /> : <ToggleLeft className="w-5 h-5 text-white/40" />}
                      <div className="text-left flex-1"><p className="text-sm font-semibold text-white">Vault Downloads</p><p className="text-[11px] text-white/50">{downloadAllowed ? "Allowed" : "Blocked"}</p></div>
                    </button>
                    <button onClick={() => { setOldPin(""); setMode("remove"); }} className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-red-500/5 hover:bg-red-500/10 border border-red-500/20 transition active:scale-[0.98]">
                      <Trash2 className="w-5 h-5 text-red-400" />
                      <div className="text-left flex-1"><p className="text-sm font-semibold text-red-300">Remove PIN</p></div>
                    </button>
                  </>
                )}
              </div>
            </Screen>
          )}

          {mode === "setup-1" && (
            <Screen><Keypad value={pin1} onChange={setPin1} title="Create your 6-digit PIN" subtitle="This locks your dashboard" error={err} shake={shake} onCancel={close} /></Screen>
          )}
          {mode === "setup-2" && (
            <Screen><Keypad value={pin2} onChange={setPin2} title="Confirm your PIN" subtitle="Enter the same 6 digits again" error={err} shake={shake} onCancel={() => { setPin2(""); setPin1(""); setMode("setup-1"); }} /></Screen>
          )}

          {mode === "recovery" && shownCodes && (
            <Screen>
              <div className="flex flex-col items-center text-center flex-1">
                <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-400/30 flex items-center justify-center mb-3">
                  <Shield className="w-6 h-6 text-emerald-300" />
                </div>
                <h3 className="text-white text-base font-semibold mb-1">Save your recovery codes</h3>
                <p className="text-[11px] text-white/50 mb-4 leading-relaxed max-w-[260px]">
                  Each code works <b className="text-amber-300">ONE time</b>. Use them to reset your PIN if you forget it.
                </p>
                <div className="w-full grid grid-cols-1 gap-2 mb-3">
                  {shownCodes.map((c, i) => (
                    <div key={i} className="px-4 py-3 rounded-xl bg-white/5 border border-emerald-500/20 backdrop-blur tracking-[0.4em] text-center text-emerald-200 text-lg font-mono font-bold">
                      {c}
                    </div>
                  ))}
                </div>
                <div className="w-full p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-2 mb-3">
                  <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
                  <p className="text-[10px] text-amber-200/90 leading-relaxed text-left">Save them now. They will not be shown again.</p>
                </div>
                <div className="grid grid-cols-3 gap-2 w-full mb-3">
                  <button onClick={copyCodes} className="py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-[11px] font-semibold flex items-center justify-center gap-1 active:scale-95 transition">
                    <Copy className="w-3.5 h-3.5" /> Copy
                  </button>
                  <button onClick={dlTxt} className="py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-[11px] font-semibold flex items-center justify-center gap-1 active:scale-95 transition">
                    <Download className="w-3.5 h-3.5" /> TXT
                  </button>
                  <button onClick={dlPdf} className="py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-[11px] font-semibold flex items-center justify-center gap-1 active:scale-95 transition">
                    <Download className="w-3.5 h-3.5" /> PDF
                  </button>
                </div>
                {showFinish ? (
                  <button onClick={onClose} className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-semibold text-sm active:scale-[0.98] transition shadow-lg shadow-emerald-500/30 animate-in fade-in slide-in-from-bottom-2 duration-500 flex items-center justify-center gap-2">
                    <Check className="w-4 h-4" /> I've saved them — Finish
                  </button>
                ) : (
                  <p className="text-[10px] text-white/30 mt-2">Take a screenshot or download before continuing…</p>
                )}
              </div>
            </Screen>
          )}

          {mode === "change-1" && (
            <Screen><Keypad value={oldPin} onChange={setOldPin} title="Enter current PIN" error={err} shake={shake} onCancel={close} /></Screen>
          )}
          {mode === "change-2" && (
            <Screen><Keypad value={pin1} onChange={setPin1} title="Enter new PIN" error={err} shake={shake} onCancel={() => { setPin1(""); setMode("change-1"); }} /></Screen>
          )}
          {mode === "change-3" && (
            <Screen><Keypad value={pin2} onChange={setPin2} title="Confirm new PIN" error={err} shake={shake} onCancel={() => { setPin2(""); setMode("change-2"); }} /></Screen>
          )}

          {mode === "forgot-1" && (
            <Screen><Keypad value={recoveryInput} onChange={setRecoveryInput} length={6} title="Enter Recovery Code" subtitle="6-digit code from your saved list" error={err} shake={shake} onCancel={close} /></Screen>
          )}
          {mode === "forgot-2" && (
            <Screen><Keypad value={pin1} onChange={setPin1} title="Enter new PIN" error={err} shake={shake} onCancel={() => { setPin1(""); setMode("forgot-1"); }} /></Screen>
          )}
          {mode === "forgot-3" && (
            <Screen><Keypad value={pin2} onChange={setPin2} title="Confirm new PIN" error={err} shake={shake} onCancel={() => { setPin2(""); setMode("forgot-2"); }} /></Screen>
          )}

          {mode === "remove" && (
            <Screen>
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 flex items-start gap-2 mb-4">
                <AlertTriangle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
                <p className="text-[11px] text-red-200/90">Removing your PIN disables the lock screen.</p>
              </div>
              <Keypad value={oldPin} onChange={setOldPin} title="Confirm your PIN to remove" error={err} shake={shake} onCancel={close} />
            </Screen>
          )}
        </div>

        {busy && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
          </div>
        )}
        <style>{`@keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-10px)}75%{transform:translateX(10px)}}`}</style>
      </div>
    </div>
  );
};

export default PinModal;
