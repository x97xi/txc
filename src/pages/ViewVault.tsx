import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { decodeVaultId } from "@/utils/vaultEncoding"; // <-- Added import here
import { verifyVault } from "@/lib/worker";
import { useAuth } from "@/contexts/AuthContext";
import OrbitalLoader from "@/components/OrbitalLoader";
import { toast } from "sonner";
import { Download, Archive, Loader2, Check, Home, LayoutDashboard, ShieldOff, PauseCircle } from "lucide-react";
import logoSrc from "@/assets/logo.png";
import { motion, AnimatePresence } from "framer-motion";
import JSZip from "jszip";

// PhotoSwipe Imports
import PhotoSwipeLightbox from 'photoswipe/lightbox';
import 'photoswipe/style.css';

interface VaultData {
  images: string[];
  downloadAllowed?: boolean;
}

const ViewVault: React.FC = () => {
  // Added the decoding logic here as requested
  const { vaultId: rawId } = useParams<{ vaultId: string }>();
  const vaultId = rawId ? (decodeVaultId(rawId) || rawId) : rawId;
  
  const { user } = useAuth();
  const navigate = useNavigate();

  const [pin, setPin] = useState("");
  const [vaultData, setVaultData] = useState<VaultData | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [zipping, setZipping] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [tempStopped, setTempStopped] = useState(false);
  // Inline PIN error UX: red border + shake + "Invalid PIN" text, auto-clears in 1s
  const [pinError, setPinError] = useState(false);

  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());
  const pinInputRef = useRef<HTMLInputElement>(null);

  const goDashboard = () => navigate(user ? "/dashboard" : "/auth");

  useEffect(() => {
    let lightbox: PhotoSwipeLightbox | null = null;

    if (unlocked && vaultData && !isSelectMode) {
      lightbox = new PhotoSwipeLightbox({
        gallery: '#vault-gallery',
        children: '.pswp-item',
        pswpModule: () => import('photoswipe'),
        paddingFn: () => ({ top: 120, bottom: 40, left: 20, right: 20 }),
        initialZoomLevel: 'fit',
        secondaryZoomLevel: 1.5,
        maxZoomLevel: 3,
      });

      lightbox.on('uiRegister', function() {
        // Download Button — ONLY if owner allows downloads
        if (vaultData.downloadAllowed) {
          lightbox?.pswp?.ui.registerElement({
            name: 'download-btn',
            order: 8,
            isButton: true,
            tagName: 'button',
            className: 'icon-btn save',
            html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
            onClick: async (event, el, pswp) => {
              const imageUrl = pswp.currSlide.data.src;
              if (!imageUrl) return;
              try {
                const response = await fetch(imageUrl);
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `SecretGPV_${Date.now()}.jpg`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
                toast.success("Saved to device");
              } catch (err) {
                window.open(imageUrl, '_blank');
              }
            }
          });
        }
        // Zoom Button
        lightbox?.pswp?.ui.registerElement({
          name: 'zoom-btn',
          order: 9,
          isButton: true,
          tagName: 'button',
          className: 'icon-btn search',
          html: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>',
          onClick: (event, el, pswp) => {
            pswp.zoomTo(pswp.currSlide.zoomLevels.secondary, { x: pswp.viewportSize.x / 2, y: pswp.viewportSize.y / 2 }, 333);
          }
        });
      });

      lightbox.init();
    }

    return () => {
      if (lightbox) {
        lightbox.destroy();
        lightbox = null;
      }
    };
  }, [unlocked, vaultData, isSelectMode]);

  const handleVerify = async () => {
    if (!pin || !vaultId) {
      // Inline error instead of toast for empty PIN
      setPinError(true);
      setTimeout(() => { setPinError(false); setPin(""); }, 1000);
      return;
    }
    setVerifying(true);
    try {
      const res = await verifyVault(vaultId, pin);
      if (res.blocked) {
        setTempStopped(true);
        return;
      }
      setVaultData({ images: res.images || [], downloadAllowed: res.downloadAllowed !== false });
      setUnlocked(true);
    } catch (err: any) {
      const msg = String(err?.message || "");
      if (msg.includes("VAULT_NOT_FOUND") || msg.includes("not found") || msg.includes("Expired") || msg.includes("Self Destruct") || msg.includes("deleted")) {
        setNotFound(true);
      } else if (msg.toLowerCase().includes("temporar") || msg.toLowerCase().includes("blocked") || msg.toLowerCase().includes("paused") || msg.toLowerCase().includes("stop")) {
        setTempStopped(true);
      } else if (msg.toLowerCase().includes("pin") || msg.toLowerCase().includes("invalid") || msg.toLowerCase().includes("incorrect") || msg.toLowerCase().includes("wrong")) {
        // Premium inline error: red border + shake + "Invalid PIN" — auto-clears in 1s
        setPinError(true);
        setTimeout(() => { setPinError(false); setPin(""); }, 1000);
      } else {
        toast.error(msg || "Verification failed");
      }
    } finally { setVerifying(false); }
  };

  const downloadAsZip = async (indicesToDownload?: number[]) => {
    if (!vaultData) return;
    if (!vaultData.downloadAllowed) { toast.error("Downloads disabled by vault owner"); return; }
    setZipping(true);
    const zip = new JSZip();
    const toastId = toast.loading("Creating secure ZIP...");
    try {
      const targetIndices = indicesToDownload || vaultData.images.map((_, i) => i);
      const downloadPromises = targetIndices.map(async (idx, i) => {
        const response = await fetch(vaultData.images[idx], { mode: "cors" });
        const blob = await response.blob();
        zip.file(`SecretGPV_${i + 1}.jpg`, blob);
      });
      await Promise.all(downloadPromises);
      const content = await zip.generateAsync({ type: "blob" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(content);
      link.download = `Vault_${vaultId?.slice(0, 4)}.zip`;
      link.click();
      toast.success("ZIP Downloaded!", { id: toastId });
      setIsSelectMode(false);
      setSelectedIndices(new Set());
    } catch { toast.error("Failed to create ZIP", { id: toastId }); }
    finally { setZipping(false); }
  };

  if (verifying) return <OrbitalLoader text="Authenticating..." />;

  // ============ VAULT NOT FOUND ============
  if (notFound) {
    return (
      <div className="min-h-screen bg-[#050816] flex flex-col items-center justify-center px-6 relative overflow-hidden">
        <div className="absolute inset-[-30%] bg-[radial-gradient(circle_at_30%_30%,#ef4444_0%,transparent_30%),radial-gradient(circle_at_70%_70%,#7b61ff_0%,transparent_30%)] blur-[80px] opacity-15" />
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.4, ease: "easeOut" }} className="relative z-10 w-full max-w-sm rounded-[2.5rem] bg-white/[0.03] border border-white/10 backdrop-blur-3xl p-8 text-center shadow-2xl">
          <img src={logoSrc} className="w-16 h-16 mx-auto mb-6 drop-shadow-2xl opacity-90" />
          <div className="w-14 h-14 mx-auto rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center mb-4">
            <ShieldOff className="w-7 h-7 text-red-400" />
          </div>
          <h1 className="text-2xl font-black text-white mb-2 tracking-tight">Vault Not Found</h1>
          <p className="text-sm text-white/50 leading-relaxed mb-8">
            This vault may have expired, been deleted, or reached its view limit.
          </p>
          <div className="flex gap-2.5">
            <button onClick={() => navigate("/")} className="flex-1 py-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.97] transition">
              <Home className="w-4 h-4" /> Home
            </button>
            <button onClick={goDashboard} className="flex-1 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.97] transition shadow-lg shadow-emerald-500/20">
              <LayoutDashboard className="w-4 h-4" /> Dashboard
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  // ============ VAULT TEMPORARILY STOPPED ============
  if (tempStopped) {
    return (
      <div className="min-h-screen bg-[#050816] flex flex-col items-center justify-center px-6 relative overflow-hidden">
        <div className="absolute inset-[-30%] bg-[radial-gradient(circle_at_30%_30%,#f59e0b_0%,transparent_30%),radial-gradient(circle_at_70%_70%,#7b61ff_0%,transparent_30%)] blur-[80px] opacity-15" />
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 w-full max-w-sm rounded-[2.5rem] bg-white/[0.03] border border-amber-500/20 backdrop-blur-3xl p-8 text-center shadow-2xl"
        >
          <img src={logoSrc} className="w-16 h-16 mx-auto mb-6 drop-shadow-2xl opacity-90" />
          <motion.div
            initial={{ scale: 0.6 }} animate={{ scale: 1 }}
            transition={{ delay: 0.15, type: "spring", stiffness: 200 }}
            className="w-14 h-14 mx-auto rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mb-4"
          >
            <PauseCircle className="w-7 h-7 text-amber-400" />
          </motion.div>
          <h1 className="text-2xl font-black text-white mb-2 tracking-tight">Vault Temporarily Stopped</h1>
          <p className="text-sm text-white/50 leading-relaxed mb-8">
            The owner has paused this vault. Please check back later or contact them.
          </p>
          <div className="flex gap-2.5">
            <button onClick={() => navigate("/")} className="flex-1 py-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.97] transition">
              <Home className="w-4 h-4" /> Home
            </button>
            <button onClick={goDashboard} className="flex-1 py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.97] transition shadow-lg shadow-amber-500/20">
              <LayoutDashboard className="w-4 h-4" /> Dashboard
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  if (unlocked && vaultData) {
    return (
      <div className="min-h-screen bg-[#020617] text-white">
        <style>{`
          .pswp__top-bar {
            background: rgba(15, 15, 30, 0.7) !important;
            backdrop-filter: blur(25px) saturate(200%) !important;
            -webkit-backdrop-filter: blur(25px) saturate(200%) !important;
            width: 440px !important;
            height: 70px !important;
            top: 30px !important;
            left: 50% !important;
            transform: translateX(-50%) !important;
            padding: 0 20px !important;
            border-radius: 28px !important;
            border: 1px solid rgba(255, 255, 255, 0.12) !important;
            box-shadow: 0 20px 40px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.1) !important;
            display: flex !important;
            align-items: center !important;
            justify-content: space-between !important;
            z-index: 1000 !important;
          }

          @media (max-width: 640px) {
            .pswp__top-bar {
              width: 92% !important;
              height: 62px !important;
              top: 15px !important;
              padding: 0 12px !important;
              border-radius: 20px !important;
            }
          }

          .icon-btn {
            background: rgba(255, 255, 255, 0.05) !important;
            border: 1px solid rgba(255, 255, 255, 0.08) !important;
            border-radius: 16px !important;
            width: 46px !important;
            height: 46px !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            color: white !important;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
            cursor: pointer !important;
          }

          @media (max-width: 640px) {
            .icon-btn { width: 40px !important; height: 40px !important; border-radius: 12px !important; }
          }

          .icon-btn:hover { background: rgba(255, 255, 255, 0.15) !important; transform: translateY(-2px); }
          .icon-btn svg { width: 22px; height: 22px; }

          .pswp__button--close {
            background: rgba(255, 255, 255, 0.05) !important;
            border-radius: 16px !important;
            width: 46px !important;
            height: 46px !important;
            opacity: 1 !important;
            order: 10 !important;
          }
          .pswp__button--close:hover { background: #ef4444 !important; border-color: #f87171 !important; }

          .pswp__counter {
            font-size: 15px !important;
            font-weight: 800 !important;
            color: white !important;
            opacity: 0.9 !important;
            min-width: 60px !important;
            text-align: center !important;
          }

          /* Aspect Ratio Fix */
          .pswp__img {
            border-radius: 12px !important;
            box-shadow: 0 25px 60px rgba(0,0,0,0.6) !important;
            object-fit: contain !important; 
          }

          .pswp__button--arrow--prev, .pswp__button--arrow--next { display: none !important; }
          .pswp__bg { background: #050816 !important; }
        `}</style>

        <div className="max-w-5xl mx-auto px-4 py-8 relative z-10">
          <div className="flex justify-between items-center mb-8 sticky top-0 z-40 bg-[#020617]/90 backdrop-blur-md py-4 border-b border-white/5">
            <div className="flex items-center gap-1.5">
              <button onClick={() => navigate("/")} title="Home" className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 flex items-center justify-center transition active:scale-95">
                <Home size={14} className="text-white/70" />
              </button>
              <button onClick={goDashboard} title="Dashboard" className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 flex items-center justify-center transition active:scale-95">
                <LayoutDashboard size={14} className="text-white/70" />
              </button>
            </div>
            <div className="flex gap-2 items-center">
              {vaultData.downloadAllowed ? (
                <>
                  <button disabled={zipping} onClick={() => downloadAsZip()} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-[9px] font-black transition-all">
                    {zipping ? <Loader2 className="animate-spin" size={12}/> : <Download size={12}/>} ZIP ALL
                  </button>
                  <button onClick={() => { setIsSelectMode(!isSelectMode); setSelectedIndices(new Set()); }} className={`px-4 py-2 rounded-xl text-[9px] font-black border transition-all ${isSelectMode ? 'bg-emerald-500 border-emerald-400' : 'bg-white/5 border-white/10'}`}>
                    {isSelectMode ? 'CANCEL' : 'SELECT'}
                  </button>
                </>
              ) : (
                <span className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-[9px] font-black text-yellow-300 tracking-wider">
                  <ShieldOff size={11} /> DOWNLOADS DISABLED
                </span>
              )}
            </div>
          </div>

          <div id="vault-gallery" className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 pb-20">
            {vaultData.images.map((src, i) => (
              <div key={i} className="relative overflow-hidden rounded-[1.5rem] bg-white/5 border border-white/5 aspect-square shadow-inner">
                {isSelectMode ? (
                  <div className="w-full h-full cursor-pointer relative z-10" onClick={() => {
                    const next = new Set(selectedIndices);
                    next.has(i) ? next.delete(i) : next.add(i);
                    setSelectedIndices(next);
                  }}>
                    <div className={`absolute top-3 left-3 z-20 w-6 h-6 rounded-full border-2 flex items-center justify-center ${selectedIndices.has(i) ? 'bg-emerald-500 border-emerald-400' : 'bg-black/40 border-white/20'}`}>
                      {selectedIndices.has(i) && <Check size={12} strokeWidth={4} />}
                    </div>
                    <img src={src} className={`w-full h-full object-cover ${selectedIndices.has(i) ? 'opacity-40' : 'opacity-100'}`} crossOrigin="anonymous" />
                  </div>
                ) : (
                  <a 
                    href={src} 
                    className="pswp-item block w-full h-full group" 
                    data-pswp-width="0" 
                    data-pswp-height="0" 
                    target="_blank" 
                    rel="noreferrer"
                  >
                    <img 
                      src={src} 
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-in-out" 
                      crossOrigin="anonymous" 
                      loading="lazy" 
                      draggable={vaultData.downloadAllowed}
                      onContextMenu={(e) => { if (!vaultData.downloadAllowed) e.preventDefault(); }}
                      style={!vaultData.downloadAllowed ? { WebkitTouchCallout: 'none', WebkitUserSelect: 'none', userSelect: 'none' } as React.CSSProperties : undefined}
                      onLoad={(e) => {
                        const img = e.currentTarget;
                        const link = img.parentElement;
                        if (link) {
                          link.setAttribute('data-pswp-width', img.naturalWidth.toString());
                          link.setAttribute('data-pswp-height', img.naturalHeight.toString());
                        }
                      }}
                    />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050816] flex flex-col items-center justify-center px-6 relative overflow-hidden">
      <div className="absolute inset-[-40%] bg-[radial-gradient(circle_at_20%_20%,#ff0080_0%,transparent_25%),radial-gradient(circle_at_80%_30%,#7b61ff_0%,transparent_25%),radial-gradient(circle_at_50%_80%,#00d4ff_0%,transparent_30%)] blur-[70px] opacity-20 animate-[spin_20s_linear_infinite]" />
      
      <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="w-full max-w-sm p-10 rounded-[3rem] bg-white/[0.02] border border-white/10 backdrop-blur-3xl text-center shadow-2xl relative z-10">
        <img src={logoSrc} className="w-20 h-20 mx-auto mb-10 drop-shadow-2xl" />
        <h2 className="text-3xl font-black mb-1 text-white tracking-tight uppercase">Security</h2>
        <p className="text-[9px] opacity-30 mb-10 tracking-[0.4em] font-bold uppercase">Locked Session</p>
        <div className={pinError ? "animate-[pinShake_0.4s_cubic-bezier(0.36,0.07,0.19,0.97)]" : ""}>
          <input
            ref={pinInputRef} type="password" inputMode="numeric" value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
            onKeyDown={(e) => { if (e.key === "Enter") handleVerify(); }}
            className={`w-full bg-black/40 border-2 rounded-2xl py-5 text-center text-3xl tracking-[0.5em] font-black outline-none transition-all duration-200 ${
              pinError
                ? "border-red-500 text-red-400 shadow-[0_0_30px_rgba(239,68,68,0.4)]"
                : "border-white/10 focus:border-emerald-500/50 text-emerald-500"
            }`}
            placeholder="••••" autoFocus
          />
          <div className="h-5 mt-2 mb-3 flex items-center justify-center">
            {pinError && (
              <p className="text-xs font-semibold text-red-400 tracking-wide animate-in fade-in duration-200">
                Invalid PIN
              </p>
            )}
          </div>
        </div>
        <style>{`@keyframes pinShake{10%,90%{transform:translateX(-2px)}20%,80%{transform:translateX(4px)}30%,50%,70%{transform:translateX(-8px)}40%,60%{transform:translateX(8px)}}`}</style>
        <button onClick={handleVerify} className="w-full py-5 rounded-2xl font-black text-[10px] tracking-[0.2em] uppercase text-black bg-emerald-500 shadow-xl shadow-emerald-500/20 active:scale-95 transition-all">Unlock Archive</button>
        <div className="flex gap-2.5 mt-5">
          <button onClick={() => navigate("/")} className="flex-1 py-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-[0.97] transition">
            <Home className="w-3.5 h-3.5" /> Home
          </button>
          <button onClick={goDashboard} className="flex-1 py-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-[0.97] transition">
            <LayoutDashboard className="w-3.5 h-3.5" /> Dashboard
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default ViewVault;
