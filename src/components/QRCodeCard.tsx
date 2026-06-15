import { encodeVaultId } from "@/utils/vaultEncoding";
import React, { useEffect, useRef, useState } from "react";
import QRCodeStyling from "qr-code-styling";
import * as htmlToImage from "html-to-image"; // Updated from html2canvas
import confetti from "canvas-confetti";
import { Eye, Send, Copy } from "lucide-react";
import logoSrc from "@/assets/logo.png";
import { useAuth } from "@/contexts/AuthContext";
import { loadCustomQr, mergeQrConfig, parseQrDesignCode } from "@/lib/customQr";

interface QRCodeCardProps {
  vaultId: string;
  reminderText?: string;
  type?: "vault" | "message";
  shortCode?: string;
  isElite?: boolean;
}

const QRCodeCard: React.FC<QRCodeCardProps> = ({ vaultId, reminderText, type = "vault", shortCode, isElite = false }) => {
  const qrRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);
  const [qrReady, setQrReady] = useState(false);
  const { userData } = useAuth();

  const reminder = reminderText || (type === "message"
    ? "This message will disappear after you read it 🔒"
    : "Scan this to unlock your private vault photos");

  const qrUrl = type === "message"
    ? `https://secretgpv.vercel.app/m/${vaultId}`
    : `https://secretgpv.vercel.app/v/${encodeVaultId(vaultId)}`;

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      if (!qrRef.current) return;

      // 1. Try custom QR design (CQR) for this user — highest priority.
      let customCfg: Record<string, any> | null = null;
      let customLogo: string | null = null;
      try {
        const cqr = await loadCustomQr(userData?.uid);
        if (cqr) {
          const parsed = parseQrDesignCode(cqr.qrDesignCode);
          if (parsed.ok && parsed.config) {
            customCfg = parsed.config;
            customLogo = cqr.logoUrl || null;
          }
        }
      } catch { /* fall back to plan tier */ }

      if (cancelled || !qrRef.current) return;
      qrRef.current.innerHTML = "";

      let qr: QRCodeStyling;
      if (customCfg) {
        // CQR takes precedence. Logo: only inject if admin provided one (no placeholder).
        const merged = mergeQrConfig(
          { width: 300, height: 300, type: "canvas" },
          customCfg,
          qrUrl,
          customLogo,
        );
        qr = new QRCodeStyling(merged as any);
      } else {
        // Plan-tier fallback (existing behavior).
        qr = new QRCodeStyling({
          width: 300,
          height: 300,
          type: "canvas",
          data: qrUrl,
          image: logoSrc,
          dotsOptions: {
            type: "dots",
            gradient: {
              type: "radial",
              colorStops: isElite
                ? [
                    { offset: 0, color: "#fde68a" },
                    { offset: 0.5, color: "#f59e0b" },
                    { offset: 1, color: "#b45309" },
                  ]
                : [
                    { offset: 0, color: "#2563eb" },
                    { offset: 0.5, color: "#9333ea" },
                    { offset: 1, color: "#22c55e" },
                  ],
            },
          },
          cornersSquareOptions: { type: "extra-rounded", color: isElite ? "#b45309" : "#16a34a" },
          cornersDotOptions: { type: "dot", color: isElite ? "#d97706" : "#16a34a" },
          backgroundOptions: { color: isElite ? "#fffbeb" : "#ffffff" },
          imageOptions: { crossOrigin: "anonymous", margin: 10, imageSize: 0.3 },
        });
      }

      qr.append(qrRef.current);
      setQrReady(true);

      const end = Date.now() + 1000;
      const confettiColors = isElite
        ? ["#fde68a", "#f59e0b", "#b45309", "#facc15"]
        : ["#22c55e", "#2563eb", "#9333ea"];
      (function frame() {
        confetti({ particleCount: 4, angle: 60, spread: 55, origin: { x: 0, y: 0.5 }, colors: confettiColors });
        confetti({ particleCount: 4, angle: 120, spread: 55, origin: { x: 1, y: 0.5 }, colors: confettiColors });
        if (Date.now() < end) requestAnimationFrame(frame);
      })();
    }, 100);

    return () => { cancelled = true; clearTimeout(timer); };
  }, [vaultId, qrUrl, isElite, userData?.uid]);

  // Updated download function using html-to-image
  const downloadQR = async () => {
    if (!exportRef.current) return;
    try {
      // pixelRatio 3x scale deta hai high quality download ke liye
      const dataUrl = await htmlToImage.toPng(exportRef.current, {
        backgroundColor: isElite ? "#fffbeb" : "#ffffff",
        pixelRatio: 3, 
        style: {
          transform: "scale(1)", // layout consistency ke liye
        }
      });
      
      const link = document.createElement("a");
      link.download = `SecretGPV-${vaultId}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Export failed using html-to-image:", err);
    }
  };

  const handleShare = async () => {
    const text = "Someone sent you a secret... 🔒";
    if (navigator.share) {
      try { await navigator.share({ title: "SecretGPV", text, url: qrUrl }); } catch {}
    } else {
      navigator.clipboard.writeText(`${text}\n${qrUrl}`);
    }
  };

  return (
    <div className="flex items-center justify-center py-8 animate-fade-in relative min-h-[600px]">
      <style>{`
        .glow-bg { position:absolute; width:320px; height:320px; border-radius:50%; filter:blur(90px); opacity:.22; pointer-events:none; z-index:0; }
        .glow1 { background:${isElite ? "#f59e0b" : "#22c55e"}; top:0; left:0; }
        .glow2 { background:${isElite ? "#fbbf24" : "#3b82f6"}; bottom:0; right:0; }
        
        .download-btn-premium {
          position:relative; overflow:hidden; border:none; cursor:pointer; width:280px; padding:18px 20px;
          border-radius:22px; font-size:18px; font-weight:600; color:${isElite ? "#1f1300" : "white"};
          background: ${isElite ? "linear-gradient(135deg,#fde68a,#f59e0b,#b45309)" : "linear-gradient(135deg,#22c55e,#16a34a,#15803d)"};
          box-shadow: 0 14px 35px ${isElite ? "rgba(245,158,11,.45)" : "rgba(34,197,94,.35)"}, inset 0 1px 1px rgba(255,255,255,.35);
          transition:.35s ease;
        }
        .download-btn-premium::before {
          content:""; position:absolute; top:0; left:-120%; width:80%; height:100%;
          background:linear-gradient(90deg,transparent,rgba(255,255,255,.35),transparent);
          transform:skewX(-20deg); transition:.8s;
        }
        .download-btn-premium:hover::before { left:130%; }
        .download-btn-premium:hover { transform:translateY(-4px) scale(1.02); }

        .icon-btn-premium {
          width:64px; height:64px; display:flex; justify-content:center; align-items:center; border-radius:22px;
          background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.08);
          backdrop-filter:blur(12px); cursor:pointer; transition:.35s ease;
          box-shadow: inset 0 1px 0 rgba(255,255,255,.05), 0 8px 20px rgba(0,0,0,.3);
        }
        .icon-btn-premium:hover { transform:translateY(-6px) scale(1.08); background:rgba(255,255,255,.12); }
      `}</style>

      <div className="glow-bg glow1"></div>
      <div className="glow-bg glow2"></div>

      <div
        className="relative z-10 p-8 rounded-[35px] text-center"
        style={{
          background: isElite ? "linear-gradient(135deg, rgba(245,158,11,0.08), rgba(180,83,9,0.05))" : "rgba(255,255,255,0.05)",
          backdropFilter: "blur(24px)",
          border: isElite ? "1px solid rgba(245,158,11,0.35)" : "1px solid rgba(255,255,255,0.08)",
          boxShadow: isElite
            ? "0 10px 40px rgba(180,83,9,.45), inset 0 0 0 1px rgba(253,224,71,.15)"
            : "0 10px 40px rgba(0,0,0,.45)",
        }}
      >
        {!qrReady && (
          <div className="absolute inset-0 flex items-center justify-center z-20 bg-black/20 rounded-[35px]">
             <div className={`w-10 h-10 border-4 ${isElite ? "border-amber-400" : "border-green-500"} border-t-transparent rounded-full animate-spin`} />
          </div>
        )}

        <div
          id="qrExportBox"
          ref={exportRef}
          style={{
            background: isElite ? "#fffbeb" : "#ffffff",
            padding: "40px 32px",
            borderRadius: "24px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            border: isElite ? "2px solid #f59e0b" : "none",
            width: "360px", // Box layout fix karne ke liye explicitly size de di
            boxSizing: "border-box"
          }}
        >
          {isElite && (
            <div style={{ marginBottom: "16px", display: "block" }}>
              <span style={{ background: "linear-gradient(135deg,#fde68a,#f59e0b,#b45309)", color: "#1f1300", padding: "6px 16px", borderRadius: "20px", fontSize: "11px", fontWeight: 800, letterSpacing: "1px" }}>★ ELITE</span>
            </div>
          )}
          {type === "message" && (
            <div style={{ marginBottom: "16px", display: "block" }}>
              <span style={{ background: isElite ? "#b45309" : "#22c55e", color: "#fff", padding: "4px 12px", borderRadius: "8px", fontSize: "10px", fontWeight: "bold", textTransform: "uppercase" }}>SECRET MESSAGE</span>
            </div>
          )}

          <div ref={qrRef} className="mb-4 inline-block bg-white rounded-[20px]" style={{ padding: "8px" }} />

          <div className="mb-4 px-2">
            <p style={{ fontSize: "14px", color: isElite ? "#7c2d12" : "#555", fontStyle: "italic", maxWidth: "280px", margin: "0 auto", lineHeight: 1.4 }}>
              "{reminder}"
            </p>
          </div>

          <div className="flex justify-center items-center text-[10px] font-bold tracking-[2px] uppercase mb-4">
            <span style={{ color: "#a3a3a3", marginRight: "6px" }}>POWERED BY</span>
            <span style={{ color: isElite ? "#b45309" : "#22c55e" }}>SECRETGPV</span>
          </div>

          {shortCode && (
            <div style={{ marginTop: "4px", display: "block" }}>
              <span style={{
                background: isElite ? "linear-gradient(135deg, #f59e0b, #b45309)" : "linear-gradient(135deg, #2563eb, #9333ea)",
                color: "#fff", padding: "6px 16px", borderRadius: "12px", fontSize: "14px", fontWeight: "bold", fontFamily: "monospace"
              }}>
                {shortCode}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-col items-center gap-6 mt-8">
          <button className="download-btn-premium" onClick={downloadQR}>
            Download
          </button>

          <div className="flex gap-4">
            <div className="icon-btn-premium" style={{ color: "#22c55e" }} onClick={() => window.location.href = qrUrl}>
              <Eye size={28} />
            </div>
            <div className="icon-btn-premium" style={{ color: "#60a5fa" }} onClick={handleShare}>
              <Send size={28} />
            </div>
            <div className="icon-btn-premium" style={{ color: "#e2e8f0" }} onClick={() => { navigator.clipboard.writeText(qrUrl); alert("Copied!"); }}>
              <Copy size={26} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QRCodeCard;
          
