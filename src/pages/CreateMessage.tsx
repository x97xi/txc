import React, { useState, useCallback, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { uploadToR2 } from "@/lib/worker";
import { doc, setDoc, updateDoc, increment, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import OrbitalLoader from "@/components/OrbitalLoader";
import QRCodeCard from "@/components/QRCodeCard";
import { toast } from "sonner";
import { Upload, X, Copy, Eye, Check, AlertTriangle, Loader2, Lock, Sparkles, ChevronLeft, Share2, Download } from "lucide-react";
import UpgradeRequiredModal from "@/components/UpgradeRequiredModal";
import { useFreePlan, useElitePlan } from "@/hooks/useFreePlan";
import { draftStore } from "@/lib/draftStore";

function generateShortCode(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "";
  for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return `SG-${code}`;
}

interface ImageUploadState {
  file: File;
  status: "uploading" | "success" | "failed";
  key: string;
  retries: number;
  preview: string;
}

async function compressImage(file: File, maxWidth = 1920, quality = 0.8): Promise<File> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement("canvas");
      let w = img.width, h = img.height;
      if (w > maxWidth) { h = (h * maxWidth) / w; w = maxWidth; }
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob((blob) => {
        if (blob && blob.size < file.size) {
          resolve(new File([blob], file.name, { type: "image/jpeg" }));
        } else {
          resolve(file);
        }
      }, "image/jpeg", quality);
    };
    img.onerror = () => resolve(file);
    img.src = url;
  });
}

const MAX_RETRIES = 3;

const CreateVault: React.FC = () => {
  const { userData } = useAuth();
  const isFree = useFreePlan();
  const isElite = useElitePlan();
  const navigate = useNavigate();
  
  const [images, setImages] = useState<ImageUploadState[]>([]);
  const [showAllPreviews, setShowAllPreviews] = useState(false);
  const [pin, setPin] = useState("");
  // Fixed Input State: Using string to allow empty field for typing
  const [viewLimit, setViewLimit] = useState<string>("5"); 
  const [neverViewLimit, setNeverViewLimit] = useState(false);
  const [selfDestruct, setSelfDestruct] = useState(false);
  const [downloadAllowed, setDownloadAllowed] = useState(true);
  const [neverExpire, setNeverExpire] = useState(false);
  const [expiryValue, setExpiryValue] = useState(24);
  const [expiryUnit, setExpiryUnit] = useState<"minutes" | "hours" | "days">("hours");
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [reminderText, setReminderText] = useState("Scan this to unlock your private vault photos");
  const [creating, setCreating] = useState(false);
  const [createdVaultId, setCreatedVaultId] = useState<string | null>(null);
  const [createdReminderText, setCreatedReminderText] = useState("");
  const [createdShortCode, setCreatedShortCode] = useState<string | undefined>(undefined);

  const reservedRef = useRef(0);

  if (!userData) return <OrbitalLoader />;

  const totalCredits = userData.credits || 0;
  const liveReserved = userData.reservedCredits || 0;
  const availableCredits = Math.max(0, totalCredits - liveReserved + reservedRef.current);

  const reserveCredits = async (n: number) => {
    if (n <= 0) return;
    reservedRef.current += n;
    try {
      await updateDoc(doc(db, "users", userData.uid), { reservedCredits: increment(n) });
    } catch {
      reservedRef.current -= n;
    }
  };

  const releaseCredits = async (n: number) => {
    if (n <= 0) return;
    const delta = Math.min(n, reservedRef.current);
    reservedRef.current -= delta;
    try {
      await updateDoc(doc(db, "users", userData.uid), { reservedCredits: increment(-delta) });
    } catch {}
  };

  useEffect(() => {
    return () => {
      if (reservedRef.current > 0) {
        updateDoc(doc(db, "users", userData.uid), { reservedCredits: increment(-reservedRef.current) }).catch(()=>{});
      }
    };
  }, [userData.uid]);

  const uploadSingleImage = async (img: ImageUploadState, idx: number, vaultId: string): Promise<ImageUploadState> => {
    const key = `vaults/${vaultId}/${Date.now()}-${Math.random().toString(36).slice(2)}-${img.file.name}`;
    let compressed: File;
    try { compressed = await compressImage(img.file); } catch { compressed = img.file; }

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      try {
        await uploadToR2(compressed, key);
        return { ...img, status: "success", key };
      } catch {
        if (attempt === MAX_RETRIES) return { ...img, status: "failed", key, retries: attempt };
      }
    }
    return { ...img, status: "failed", key, retries: MAX_RETRIES };
  };

  const handleFilesSelect = (selectedFiles: File[]) => {
    const limitedSelection = selectedFiles.slice(0, 2000);
    const maxSelectable = availableCredits;
    if (limitedSelection.length + images.length > maxSelectable) {
      toast.error(`Credit limit reached.`);
      return;
    }
    reserveCredits(limitedSelection.length);
    const newImages: ImageUploadState[] = limitedSelection.map((f) => ({
      file: f, status: "uploading" as const, key: "", retries: 0, preview: URL.createObjectURL(f),
    }));
    const startIndex = images.length;
    setImages((prev) => [...prev, ...newImages]);
    const vaultId = sessionStorage.getItem("_pendingVaultId") || crypto.randomUUID().slice(0, 12);
    sessionStorage.setItem("_pendingVaultId", vaultId);
    newImages.forEach((img, i) => {
      const globalIdx = startIndex + i;
      uploadSingleImage(img, globalIdx, vaultId).then((result) => {
        setImages((prev) => prev.map((p, j) => j === globalIdx ? result : p));
        if (result.status === "failed") releaseCredits(1);
      });
    });
  };

  const removeImage = (idx: number) => {
    setImages((prev) => {
      const removed = prev[idx];
      if (removed && removed.status !== "failed") releaseCredits(1);
      const updated = prev.filter((_, i) => i !== idx);
      if (updated.length <= 3) setShowAllPreviews(false);
      return updated;
    });
  };

  const allUploaded = images.length > 0 && images.every((i) => i.status === "success");
  const requiredCredits = images.filter((i) => i.status === "success").length;

  const handleCreate = async () => {
    const finalLimit = parseInt(viewLimit) || 1;
    if (!pin || !/^\d{4,8}$/.test(pin)) return toast.error("PIN must be 4-8 digits");
    if (!allUploaded) return toast.error("Wait for uploads");
    
    setCreating(true);
    try {
      const vaultId = sessionStorage.getItem("_pendingVaultId") || crypto.randomUUID().slice(0, 12);
      const shortCode = generateShortCode();
      const fileKeys = images.filter((i) => i.status === "success").map((i) => i.key);
      const effectiveViewLimit = isFree ? 5 : isElite && neverViewLimit ? 99999999 : finalLimit;
      const getExpiryMs = () => {
        switch (expiryUnit) {
          case "minutes": return expiryValue * 60000;
          case "hours": return expiryValue * 3600000;
          case "days": return expiryValue * 86400000;
        }
      };
      const expiry = isFree ? new Date(Date.now() + 86400000) : neverExpire ? null : new Date(Date.now() + getExpiryMs());

      await setDoc(doc(db, "vaults", vaultId), {
        ownerId: userData.uid, pin: String(pin), fileKeys, viewLimit: effectiveViewLimit,
        unlimitedViews: isElite && neverViewLimit, viewCount: 0, selfDestruct, downloadAllowed,
        reminderText: reminderText.trim() || "Scan this to unlock your private vault photos",
        status: "active", shortCode, expiry, createdAt: serverTimestamp(),
      });

      const releaseAmt = reservedRef.current;
      reservedRef.current = 0;
      await updateDoc(doc(db, "users", userData.uid), {
        credits: increment(-requiredCredits), reservedCredits: increment(-releaseAmt), vaultsCreated: increment(1),
      });

      sessionStorage.removeItem("_pendingVaultId");
      setCreatedReminderText(reminderText);
      setCreatedShortCode(shortCode);
      setCreatedVaultId(vaultId);
      toast.success("Vault created!");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setCreating(false);
    }
  };

  if (creating) return <OrbitalLoader text="Creating vault..." />;

  // --- PREMIUM RESULT VIEW ---
  if (createdVaultId) {
    const vaultUrl = `https://secretgpv.vercel.app/v/${createdVaultId}`;
    return (
      <div className="min-h-screen bg-[#0f172a] flex flex-col items-center justify-center px-4 pb-10">
        <div className="text-center mb-6">
           <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4 border border-green-500/30">
              <Check className="w-8 h-8 text-green-400" />
           </div>
           <h2 className="text-2xl font-bold text-white">Vault Ready!</h2>
           <p className="text-white/40 text-sm">QR Code and Link generated</p>
        </div>

        <QRCodeCard vaultId={createdVaultId} reminderText={createdReminderText} shortCode={createdShortCode} isElite={isElite} />

        {/* Premium Button Grid - No Scrolling Needed */}
        <div className="w-full max-w-sm mt-8 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <button className="flex items-center justify-center gap-2 py-3 rounded-xl bg-white/5 border border-white/10 text-white font-medium hover:bg-white/10 transition">
              <Download className="w-4 h-4" /> Download
            </button>
            <button className="flex items-center justify-center gap-2 py-3 rounded-xl bg-white/5 border border-white/10 text-white font-medium hover:bg-white/10 transition">
              <Share2 className="w-4 h-4" /> Share QR
            </button>
          </div>
          
          <div className="grid grid-cols-2 gap-3">
            <button onClick={() => navigate(`/v/${createdVaultId}`)} className="flex items-center justify-center gap-2 py-3.5 rounded-xl text-white font-bold transition shadow-lg shadow-green-500/20" style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)" }}>
              <Eye className="w-4 h-4" /> View Vault
            </button>
            <button onClick={() => { navigator.clipboard.writeText(vaultUrl); toast.success("Link Copied!"); }} className="flex items-center justify-center gap-2 py-3.5 rounded-xl bg-white/10 text-white font-bold border border-white/10">
              <Copy className="w-4 h-4" /> Copy URL
            </button>
          </div>

          <button onClick={() => navigate("/dashboard")} className="w-full py-3 text-white/40 hover:text-white transition text-sm">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f172a] text-white px-4 py-8 pb-32">
      <div className="max-w-lg mx-auto">
        <button onClick={() => navigate("/dashboard")} className="text-white/50 hover:text-white text-sm mb-6 flex items-center gap-1">
          <ChevronLeft className="w-4 h-4" /> Back
        </button>
        
        <h1 className="text-2xl font-bold mb-4">Create Vault</h1>

        {/* Upload Component */}
        <div className="mb-6">
          <label className={`flex flex-col items-center gap-2 p-8 rounded-2xl border-2 border-dashed transition
            ${availableCredits <= 0 ? "border-red-500/20 bg-red-500/5 opacity-50" : "border-white/20 bg-white/[0.02] hover:border-green-500/50 cursor-pointer"}`}>
            <Upload className={`w-8 h-8 ${availableCredits <= 0 ? "text-red-400" : "text-white/40"}`} />
            <span className="text-sm text-white/50 text-center">
              {availableCredits <= 0 ? "No credits left" : "Upload Photos (Max 2,000)"}
            </span>
            <input type="file" multiple accept="image/*" className="hidden" disabled={availableCredits <= 0}
                   onChange={(e) => handleFilesSelect(Array.from(e.target.files || []))} />
          </label>

          {images.length > 0 && (
            <div className="mt-4">
              {showAllPreviews ? (
                <div>
                  <button onClick={() => setShowAllPreviews(false)} className="text-xs text-green-400 mb-2 flex items-center gap-1">← Preview Mode</button>
                  <div className="grid grid-cols-4 gap-2">
                    {images.map((img, i) => (
                      <div key={i} className="relative aspect-square rounded-lg overflow-hidden bg-white/5">
                        <img src={img.preview} className="w-full h-full object-cover" />
                        <button onClick={() => removeImage(i)} className="absolute top-1 left-1 bg-black/50 rounded-full p-0.5"><X className="w-3 h-3" /></button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-2">
                  {images.slice(0, 3).map((img, i) => (
                    <div key={i} className="relative aspect-square rounded-lg overflow-hidden bg-white/5">
                      <img src={img.preview} className="w-full h-full object-cover" />
                      <button onClick={() => removeImage(i)} className="absolute top-1 left-1 bg-black/50 rounded-full p-0.5"><X className="w-3 h-3" /></button>
                    </div>
                  ))}
                  {images.length > 3 && (
                    <div onClick={() => setShowAllPreviews(true)} className="relative aspect-square rounded-lg overflow-hidden cursor-pointer group">
                      <img src={images[3].preview} className="w-full h-full object-cover blur-[2px]" />
                      <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center">
                        <span className="text-white font-bold">+{images.length - 3}</span>
                        <span className="text-[10px]">More</span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Input PIN */}
        <div className="mb-4">
          <label className="block text-sm font-medium mb-2 opacity-70">Vault PIN</label>
          <input type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
                 placeholder="4-8 digits" className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white outline-none tracking-[0.5em]" />
        </div>

        {/* View Limit - FIXED INPUT LOGIC */}
        <div className={`mb-4 p-4 rounded-xl bg-white/[0.02] border border-white/5 ${isFree ? "opacity-50" : ""}`}>
          <label className="text-sm font-medium mb-3 flex items-center justify-between">
            <span>View Limit</span>
            <span className="text-green-400">{isFree ? "5" : viewLimit || "0"}</span>
          </label>
          <div className="flex gap-3">
            <input type="range" min="1" max={isFree ? 5 : 30000} value={parseInt(viewLimit) || 1} 
                   onChange={(e) => !isFree && setViewLimit(e.target.value)} disabled={isFree} className="flex-1 accent-green-500" />
            <input
              type="text"
              inputMode="numeric"
              disabled={isFree}
              value={isFree ? "5" : viewLimit}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, "");
                // User can now remove "5" and type "1", "20", etc.
                if (val === "" || (parseInt(val) >= 0 && parseInt(val) <= 30000)) {
                  setViewLimit(val);
                }
              }}
              className="w-20 bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-center text-sm outline-none"
            />
          </div>
        </div>

        {/* Expiry & Toggles */}
        <div className="space-y-3 mb-6">
          <div className={`flex items-center gap-3 p-4 rounded-xl bg-white/5 ${isFree ? "opacity-50" : ""}`}>
            <input type="checkbox" checked={!isFree && neverExpire} onChange={(e) => !isFree && setNeverExpire(e.target.checked)} disabled={isFree} className="accent-green-500 w-4 h-4" />
            <label className="text-sm">Never expire {isFree && <Lock className="w-3 h-3 inline ml-1" />}</label>
          </div>
          <div className="flex items-center gap-3 p-4 rounded-xl bg-white/5">
            <input type="checkbox" checked={selfDestruct} onChange={(e) => setSelfDestruct(e.target.checked)} className="accent-green-500 w-4 h-4" />
            <label className="text-sm">Self-destruct after limit</label>
          </div>
        </div>

        {/* Create Button Footer */}
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-[#0f172a]/90 backdrop-blur-md border-t border-white/5">
          <div className="max-w-lg mx-auto">
            <button onClick={handleCreate} disabled={!allUploaded || images.length === 0 || creating}
                    className="w-full py-4 rounded-2xl font-bold text-white transition active:scale-95 disabled:opacity-50"
                    style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)" }}>
              {creating ? "Creating..." : `Create Vault (${requiredCredits} Credits)`}
            </button>
          </div>
        </div>
      </div>
      <UpgradeRequiredModal open={upgradeOpen} onClose={() => setUpgradeOpen(false)} />
    </div>
  );
};

export default CreateVault;
