import React, { useRef, useState } from "react";
import { Copy, Download, Share2, Check, Sparkles, Lock, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { toPng } from "html-to-image";
import type { PlanName, RedeemCardDoc } from "@/lib/cards";

interface Props {
  card: RedeemCardDoc;
  username: string;
  onActivate?: (code: string, pin?: string) => Promise<void> | void;
  hidePin?: boolean;
  showBack?: boolean;
  onBack?: () => void;
}

const fmt = (ms: number) => {
  if (!ms) return "No Expiry";
  return new Date(ms).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

const planTheme: Record<PlanName, { accent: string; tag: string }> = {
  Free:    { accent: "#9ca3af", tag: "Free Plan" },
  Pro:     { accent: "#22d3ee", tag: "Pro Plan" },
  Premium: { accent: "#a855f7", tag: "Premium Plan" },
  Elite:   { accent: "#ffd76a", tag: "Elite Plan" },
};

const CARD_W = 470;
const CARD_H = 285;

const RedeemCard: React.FC<Props> = ({ card, username, onActivate, hidePin, showBack, onBack }) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const hiddenCardRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedPin, setCopiedPin] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);

  const planName: PlanName = card?.plan || "Pro";
  const theme = planTheme[planName] || planTheme["Pro"];
  const displayName = (username || "Member").trim();
  
  // FIX: Absolute structural normalization matching explicit document context 
  const rawCode = card?.code || card?.cardId || (card as any)?.id || "";
  const displayCode = String(rawCode).toUpperCase().replace(/^(GPV-|ELT-)/i, "").trim();
  
  const rawPin = card?.pin || (card as any)?.cardPin || (card as any)?.pinCode || "";
  const displayPin = rawPin ? String(rawPin).trim() : "000000";
  
  const expiryTime = card?.expiresAt || Date.now();

  const [scale, setScale] = React.useState(1);
  const [isExporting, setIsExporting] = useState(false);

  const calcScale = () => {
    const parentW = wrapRef.current?.parentElement?.clientWidth ?? window.innerWidth;
    const max = Math.min(parentW - 16, CARD_W);
    setScale(Math.min(1, max / CARD_W));
  };

  React.useEffect(() => {
    calcScale();
    window.addEventListener("resize", calcScale);
    return () => window.removeEventListener("resize", calcScale);
  }, []);

  const handleCopyCode = async () => {
    if (!displayCode) return toast.error("Code not available");
    await navigator.clipboard.writeText(displayCode);
    setCopiedCode(true);
    toast.success("Redeem code copied");
    setTimeout(() => setCopiedCode(false), 1500);
  };

  const handleCopyPin = async () => {
    if (!displayPin) return toast.error("PIN not available");
    await navigator.clipboard.writeText(displayPin);
    setCopiedPin(true);
    toast.success("PIN copied");
    setTimeout(() => setCopiedPin(false), 1500);
  };

  const handleCopyAll = async () => {
    const text =
      `🎁 SecretGPV ${planName} Redeem Card\n` +
      `Holder: ${displayName}\n` +
      `Code: ${displayCode}\n` +
      `PIN:  ${displayPin}\n` +
      `Expires: ${fmt(expiryTime)}\n`;
    await navigator.clipboard.writeText(text);
    setCopiedAll(true);
    toast.success("Card details copied");
    setTimeout(() => setCopiedAll(false), 1500);
  };

  const generateDataUrl = async (): Promise<string> => {
    setIsExporting(true);
    await new Promise((resolve) => setTimeout(resolve, 100));
    try {
      return await toPng(hiddenCardRef.current!, {
        width: CARD_W,
        height: CARD_H,
        pixelRatio: 3,
        style: { transform: "scale(1)", left: "0", top: "0" },
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownload = async () => {
    setBusy(true);
    try {
      const dataUrl = await generateDataUrl();
      const link = document.createElement("a");
      link.download = `secretgpv-${planName.toLowerCase()}-card.png`;
      link.href = dataUrl;
      link.click();
      toast.success("Card downloaded successfully!");
    } catch (err) {
      toast.error("Download failed");
    } finally {
      setBusy(false);
    }
  };

  const handleShare = async () => {
    setBusy(true);
    try {
      const dataUrl = await generateDataUrl();
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], "secretgpv-card.png", { type: "image/png" });
      const shareText = `🎁 ${displayName} sent you a SecretGPV ${planName} Card!\n🔑 Redeem inside the app.`;

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "SecretGPV Redeem Card", text: shareText });
      } else if (navigator.share) {
        await navigator.share({ title: "SecretGPV Redeem Card", text: shareText });
      } else {
        await navigator.clipboard.writeText(`${shareText}\n\nCode: ${displayCode}`);
        toast.success("Card details copied — share anywhere");
      }
    } catch {
      toast.error("Share failed");
    } finally {
      setBusy(false);
    }
  };

  const handleActivate = async () => {
    if (!onActivate || !displayCode) return;
    setBusy(true);
    try { await onActivate(displayCode, hidePin ? undefined : displayPin); }
    finally { setBusy(false); }
  };

  // ELITE CARD DESIGN
  const eliteCard = (
    <div style={{
      width: CARD_W, height: CARD_H, borderRadius: 30, position: "relative", overflow: "hidden", padding: "28px 28px 24px 28px",
      display: "flex", flexDirection: "column", justifyContent: "space-between",
      background: "linear-gradient(145deg,#3b2a09 0%,#7c5a16 35%,#d8b45a 60%,#5c4210 100%)",
      border: "1px solid rgba(255,215,120,0.25)",
      boxShadow: "0 35px 90px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.12)",
      fontFamily: "'Inter', sans-serif", color: "#fff8e3",
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", zIndex: 2 }}>
        <div style={{ fontFamily: "'Orbitron', sans-serif", fontSize: "24px", fontWeight: 900, letterSpacing: 2 }}>
          Secret<span style={{ color: "#ffe08a" }}>GPV</span>
        </div>
        <div style={{ width: 54, height: 40, borderRadius: 12, background: "linear-gradient(145deg, rgba(255,245,200,0.9), rgba(255,210,90,0.6))" }} />
      </div>

      <div style={{ zIndex: 2, marginTop: "4px", marginBottom: "4px" }}>
        <div style={{ fontSize: "12px", letterSpacing: 5, textTransform: "uppercase", color: "#f3ddb0", marginBottom: 8, fontWeight: 600 }}>
          Elite Premium Access
        </div>
        <div style={{
          background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 18, padding: "14px 18px",
          display: "flex", justifyContent: "space-between", alignItems: "center"
        }}>
          <div style={{ fontFamily: "'Orbitron', sans-serif", fontSize: "13px", fontWeight: 700, letterSpacing: 1, color: "#fff6db", wordBreak: "break-all" }}>
            ELT-{displayCode}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", zIndex: 2 }}>
        <div style={{ display: "flex", gap: 28 }}>
          <div>
            <div style={{ color: "#f0d79f", fontSize: "10px", textTransform: "uppercase", marginBottom: 5 }}>Holder</div>
            <div style={{ fontSize: "15px", fontWeight: 700 }}>{displayName}</div>
          </div>
          <div>
            <div style={{ color: "#f0d79f", fontSize: "10px", textTransform: "uppercase", marginBottom: 5 }}>Expires</div>
            <div style={{ fontSize: "15px", fontWeight: 700 }}>{fmt(expiryTime)}</div>
          </div>
        </div>
        <div style={{ padding: "6px 16px", borderRadius: 30, background: "rgba(255,255,255,0.1)", color: "#ffe08a", fontSize: "11px", fontWeight: 800 }}>{theme.tag}</div>
      </div>
    </div>
  );

  // STANDARD CARD DESIGN (PRO / PREMIUM / FREE)
  const standardCard = (
    <div style={{
      width: CARD_W, height: CARD_H, borderRadius: 30, position: "relative", overflow: "hidden", padding: "28px 28px 24px 28px",
      display: "flex", flexDirection: "column", justifyContent: "space-between",
      background: planName === "Premium" ? "linear-gradient(145deg, #1a0d2e, #2d1454, #5b21b6 70%)" : planName === "Pro" ? "linear-gradient(145deg, #03101a, #0e2a3b, #0e7490 70%)" : "linear-gradient(145deg, #0f172a, #1e293b, #334155)",
      border: `1px solid ${theme.accent}33`,
      fontFamily: "'Inter', sans-serif", color: "#fff",
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", zIndex: 2 }}>
        <div style={{ fontFamily: "'Orbitron', sans-serif", fontSize: "24px", fontWeight: 900, letterSpacing: 2 }}>
          Secret<span style={{ color: theme.accent }}>GPV</span>
        </div>
        <div style={{ width: 54, height: 40, borderRadius: 12, background: `linear-gradient(145deg, ${theme.accent}80, ${theme.accent}30)` }} />
      </div>

      <div style={{ zIndex: 2, marginTop: "4px", marginBottom: "4px" }}>
        <div style={{ fontSize: "12px", letterSpacing: 5, textTransform: "uppercase", color: `${theme.accent}cc`, marginBottom: 8, fontWeight: 600 }}>
          {planName} Premium Access
        </div>
        <div style={{
          background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.10)", borderRadius: 18, padding: "14px 18px",
          display: "flex", justifyContent: "space-between", alignItems: "center"
        }}>
          <div style={{ fontFamily: "'Orbitron', sans-serif", fontSize: "13px", fontWeight: 700, letterSpacing: 1, color: "#fff", wordBreak: "break-all" }}>
            GPV-{displayCode}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", zIndex: 2 }}>
        <div style={{ display: "flex", gap: 28 }}>
          <div>
            <div style={{ color: `${theme.accent}aa`, fontSize: "10px", marginBottom: 5 }}>Holder</div>
            <div style={{ fontSize: "15px", fontWeight: 700 }}>{displayName}</div>
          </div>
          <div>
            <div style={{ color: `${theme.accent}aa`, fontSize: "10px", marginBottom: 5 }}>Expires</div>
            <div style={{ fontSize: "15px", fontWeight: 700 }}>{fmt(expiryTime)}</div>
          </div>
        </div>
        <div style={{ padding: "6px 16px", borderRadius: 30, background: "rgba(255,255,255,0.1)", color: theme.accent, fontSize: "11px", fontWeight: 800 }}>{theme.tag}</div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col items-center gap-5 w-full">
      {showBack && (
        <button onClick={onBack} className="self-start text-sm text-white/60 hover:text-white transition">
          ← Back to Dashboard
        </button>
      )}

      <div ref={wrapRef} style={{ width: CARD_W * scale, height: CARD_H * scale, overflow: "hidden" }} className="relative select-none pointer-events-none">
        <div style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: CARD_W, height: CARD_H }}>
          {planName === "Elite" ? eliteCard : standardCard}
        </div>
      </div>

      {isExporting && (
        <div style={{ position: "absolute", left: "-9999px", top: "-9999px", width: CARD_W, height: CARD_H }}>
          <div ref={hiddenCardRef} style={{ width: CARD_W, height: CARD_H }}>
            {planName === "Elite" ? eliteCard : standardCard}
          </div>
        </div>
      )}

      {!hidePin && (
        <div className="flex items-center gap-3 px-4 py-2 rounded-xl bg-white/5 border border-white/10">
          <Lock className="w-4 h-4 text-white/60" />
          <span className="text-xs text-white/50 uppercase tracking-widest">PIN</span>
          <span className="font-mono tracking-[0.3em] text-white text-base">{displayPin}</span>
          <button onClick={handleCopyPin} className="text-white/60 hover:text-white transition">
            {copiedPin ? <Check className="w-4 h-4 text-emerald-400" /> : <KeyRound className="w-4 h-4" />}
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-2 w-full">
        {onActivate && card && !card.redeemed && (
          <button
            onClick={handleActivate}
            disabled={busy}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-black transition hover:scale-[1.03]"
            style={{ background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent}cc)` }}
          >
            <Sparkles className="w-4 h-4" /> Activate
          </button>
        )}
        <ActionBtn onClick={handleCopyCode} icon={copiedCode ? Check : Copy} label={copiedCode ? "Copied" : "Copy code"} />
        {!hidePin && <ActionBtn onClick={handleCopyPin} icon={copiedPin ? Check : KeyRound} label={copiedPin ? "Copied" : "Copy PIN"} />}
        <ActionBtn onClick={handleCopyAll} icon={copiedAll ? Check : Copy} label={copiedAll ? "Copied" : "Copy details"} />
        <ActionBtn onClick={handleDownload} icon={Download} label="Download" disabled={busy} />
        <ActionBtn onClick={handleShare} icon={Share2} label="Share" disabled={busy} />
      </div>

      {card?.redeemed && (
        <div className="text-xs text-white/40">This card has already been redeemed.</div>
      )}
    </div>
  );
};

const ActionBtn: React.FC<{ onClick: () => void; icon: React.FC<any>; label: string; disabled?: boolean }> = ({
  onClick, icon: Icon, label, disabled,
}) => (
  <button
    onClick={onClick}
    disabled={disabled}
    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white/80 hover:text-white border border-white/15 transition"
  >
    <Icon className="w-4 h-4" /> {label}
  </button>
);

export default RedeemCard;
