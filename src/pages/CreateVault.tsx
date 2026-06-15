import React, { useState, useCallback, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { uploadToR2 } from "@/lib/worker";
import { doc, setDoc, updateDoc, increment, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import OrbitalLoader from "@/components/OrbitalLoader";
import QRCodeCard from "@/components/QRCodeCard";
import { toast } from "sonner";
import { Upload, X, Copy, Eye, Check, AlertTriangle, Loader2, Lock, Sparkles, ChevronLeft } from "lucide-react";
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
      let w = img.width,
        h = img.height;
      if (w > maxWidth) {
        h = (h * maxWidth) / w;
        w = maxWidth;
      }
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob(
        (blob) => {
          if (blob && blob.size < file.size) {
            resolve(new File([blob], file.name, { type: "image/jpeg" }));
          } else {
            resolve(file);
          }
        },
        "image/jpeg",
        quality
      );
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

  // --- STATES ---
  const [images, setImages] = useState<ImageUploadState[]>([]);
  const [showAllPreviews, setShowAllPreviews] = useState(false);
  const [pin, setPin] = useState("");
  const [viewLimit, setViewLimit] = useState(5);
  const [neverViewLimit, setNeverViewLimit] = useState(false);
  const [selfDestruct, setSelfDestruct] = useState(false);
  const [downloadAllowed, setDownloadAllowed] = useState(true);

  React.useEffect(() => {
    import("@/lib/pinSecurity").then(({ getSecurity }) => {
      if (!userData?.uid) return;
      getSecurity(userData.uid).then(s => { if (s && s.downloadAllowed === false) setDownloadAllowed(false); }).catch(() => {});
    });
  }, [userData?.uid]);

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
        updateDoc(doc(db, "users", userData.uid), { reservedCredits: increment(-reservedRef.current) }).catch(() => {});
      }
    };
  }, [userData.uid]);

  const uploadSingleImage = async (img: ImageUploadState, idx: number, vaultId: string): Promise<ImageUploadState> => {
    const key = `vaults/${vaultId}/${Date.now()}-${Math.random().toString(36).slice(2)}-${img.file.name}`;
    let compressed: File;
    try {
      compressed = await compressImage(img.file);
    } catch {
      compressed = img.file;
    }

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
      toast.error(`Limit reached. You have ${maxSelectable} credits left.`);
      return;
    }

    reserveCredits(limitedSelection.length);

    const newImages: ImageUploadState[] = limitedSelection.map((f) => ({
      file: f,
      status: "uploading" as const,
      key: "",
      retries: 0,
      preview: URL.createObjectURL(f),
    }));

    const startIndex = images.length;
    setImages((prev) => [...prev, ...newImages]);

    const vaultId = sessionStorage.getItem("_pendingVaultId") || crypto.randomUUID().slice(0, 12);
    sessionStorage.setItem("_pendingVaultId", vaultId);

    newImages.forEach((img, i) => {
      const globalIdx = startIndex + i;
      uploadSingleImage(img, globalIdx, vaultId).then((result) => {
        setImages((prev) => prev.map((p, j) => (j === globalIdx ? result : p)));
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
    if (!pin || !/^\d{4,8}$/.test(pin)) return toast.error("PIN must be 4-8 digits");
    if (!allUploaded) return toast.error("Wait for images to finish uploading");

    setCreating(true);
    try {
      const vaultId = sessionStorage.getItem("_pendingVaultId") || crypto.randomUUID().slice(0, 12);
      const shortCode = generateShortCode();
      const fileKeys = images.filter((i) => i.status === "success").map((i) => i.key);

      const effectiveViewLimit = isFree ? 5 : isElite && neverViewLimit ? Number.MAX_SAFE_INTEGER : viewLimit;

      const getExpiryMs = () => {
        switch (expiryUnit) {
          case "minutes": return expiryValue * 60000;
          case "hours": return expiryValue * 3600000;
          case "days": return expiryValue * 86400000;
        }
      };
      const expiry = isFree ? new Date(Date.now() + 86400000) : neverExpire ? null : new Date(Date.now() + getExpiryMs());

      await setDoc(doc(db, "vaults", vaultId), {
        ownerId: userData.uid,
        pin: String(pin),
        fileKeys,
        viewLimit: effectiveViewLimit,
        unlimitedViews: isElite && neverViewLimit,
        viewCount: 0,
        selfDestruct,
        downloadAllowed,
        reminderText: reminderText.trim() || "Scan this to unlock your private vault photos",
        status: "active",
        shortCode,
        expiry,
        createdAt: serverTimestamp(),
      });

      const releaseAmt = reservedRef.current;
      reservedRef.current = 0;
      await updateDoc(doc(db, "users", userData.uid), {
        credits: increment(-requiredCredits),
        reservedCredits: increment(-releaseAmt),
        vaultsCreated: increment(1),
      });

      sessionStorage.removeItem("_pendingVaultId");
      setCreatedReminderText(reminderText);
      setCreatedShortCode(shortCode);
      setCreatedVaultId(vaultId);
      toast.success("Vault created successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to create vault");
    } finally {
      setCreating(false);
    }
  };

  if (creating) return <OrbitalLoader text="Creating vault..." />;

  // --- UPDATED RESULT VIEW ---
  if (createdVaultId) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex flex-col items-center justify-center px-4">
        <h2 className="text-2xl font-bold text-white mb-2">Vault Created! 🎉</h2>
        <p className="text-white/50 text-sm mb-6">Share the QR code to give access</p>
        
        <QRCodeCard 
          vaultId={createdVaultId} 
          reminderText={createdReminderText} 
          shortCode={createdShortCode} 
          isElite={isElite} 
        />

        <button
          onClick={() => navigate("/dashboard")}
          className="mt-8 px-10 py-3.5 rounded-xl bg-white/10 text-white font-semibold hover:bg-white/20 transition-all border border-white/5"
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f172a] text-white px-4 py-8 pb-32">
      <div className="max-w-lg mx-auto">
        <button
          onClick={() => navigate("/dashboard")}
          className="text-white/50 hover:text-white text-sm mb-6 flex items-center gap-1"
        >
          <ChevronLeft className="w-4 h-4" /> Back to Dashboard
        </button>

        <h1 className="text-2xl font-bold mb-3">Create New Vault</h1>

        {isFree && (
          <div className="mb-6 p-3 rounded-xl bg-gradient-to-r from-green-500/10 to-emerald-500/10 border border-green-500/20 flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-green-400 mt-0.5 shrink-0" />
            <p className="text-xs text-green-300/90 leading-relaxed">
              Custom View Limit, Expiry, and Full Vault Edit Mode available in{" "}
              <button onClick={() => navigate("/pricing")} className="underline font-semibold hover:text-green-200">
                Upgrade
              </button>
            </p>
          </div>
        )}

        {/* --- UPLOAD COMPONENT --- */}
        <div className="mb-6">
          <label className="block text-sm font-medium mb-2">Photos</label>
          <label
            className={`flex flex-col items-center gap-2 p-8 rounded-2xl border-2 border-dashed transition  
        ${
          availableCredits <= 0
            ? "border-red-500/20 bg-red-500/5 cursor-not-allowed opacity-50"
            : "border-white/20 hover:border-green-500/50 cursor-pointer"
        }`}
          >
            <Upload className={`w-8 h-8 ${availableCredits <= 0 ? "text-red-400" : "text-white/40"}`} />
            <span className="text-sm text-white/50 text-center">
              {availableCredits <= 0 ? "No credits left" : "Click to upload photos"}
              <br />
              <span className="text-[10px] opacity-40">Max 2,000 photos per vault</span>
            </span>
            <input
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              disabled={availableCredits <= 0}
              onChange={(e) => handleFilesSelect(Array.from(e.target.files || []))}
            />
          </label>

          {images.length > 0 && (
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] text-white/40">{images.length} photos selected</span>
                {images.some((i) => i.status === "uploading") && <Loader2 className="w-3 h-3 animate-spin text-green-400" />}
              </div>

              {showAllPreviews ? (
                <div>
                  <button
                    onClick={() => setShowAllPreviews(false)}
                    className="flex items-center gap-1 text-xs text-green-400 mb-3 hover:underline"
                  >
                    <ChevronLeft className="w-3 h-3" /> Back to preview
                  </button>
                  <div className="grid grid-cols-4 gap-2">
                    {images.map((img, i) => (
                      <div key={i} className="relative aspect-square rounded-lg overflow-hidden bg-white/5">
                        <img src={img.preview} alt="" className="w-full h-full object-cover" />
                        <button
                          onClick={() => removeImage(i)}
                          className="absolute top-1 left-1 bg-black/50 rounded-full p-0.5"
                        >
                          <X className="w-3 h-3 text-white" />
                        </button>
                        {img.status === "uploading" && (
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                            <Loader2 className="w-4 h-4 animate-spin" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-2">
                  {images.slice(0, 3).map((img, i) => (
                    <div key={i} className="relative aspect-square rounded-lg overflow-hidden bg-white/5">
                      <img src={img.preview} alt="" className="w-full h-full object-cover" />
                      <button
                        onClick={() => removeImage(i)}
                        className="absolute top-1 left-1 bg-black/50 rounded-full p-0.5"
                      >
                        <X className="w-3 h-3 text-white" />
                      </button>
                    </div>
                  ))}
                  {images.length > 3 && (
                    <div
                      onClick={() => setShowAllPreviews(true)}
                      className="relative aspect-square rounded-lg overflow-hidden cursor-pointer group"
                    >
                      <img src={images[3].preview} alt="" className="w-full h-full object-cover blur-[2px]" />
                      <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center group-hover:bg-black/60 transition">
                        <span className="text-white font-bold">+{images.length - 3}</span>
                        <span className="text-[10px] text-white/50 text-center leading-tight">
                          More
                          <br />
                          Photos
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* --- VAULT SETTINGS --- */}
        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">Vault PIN (4-8 digits)</label>
          <input
            type="password"
            inputMode="numeric"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))}
            placeholder="Enter 4-8 digit PIN"
            className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white outline-none tracking-widest"
          />
        </div>

        {isElite && (
          <div className="flex items-center gap-3 mb-4 bg-gradient-to-r from-yellow-500/10 to-amber-500/10 p-4 rounded-xl border border-yellow-500/20">
            <input
              type="checkbox"
              checked={neverViewLimit}
              onChange={(e) => setNeverViewLimit(e.target.checked)}
              className="accent-yellow-500 w-4 h-4"
            />
            <label className="text-sm text-yellow-200/90 flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-yellow-400" /> Never View Limit
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-yellow-500/20 text-yellow-400 font-bold">ELITE</span>
            </label>
          </div>
        )}

        {!(isElite && neverViewLimit) && (
          <div className={`mb-4 ${isFree ? "opacity-60" : ""}`} onClick={isFree ? () => setUpgradeOpen(true) : undefined}>
            <label className="text-sm font-medium mb-2 flex items-center gap-2">
              View Limit: {isFree ? 5 : viewLimit.toLocaleString()}
              {isFree && <Lock className="w-3 h-3 text-green-400" />}
            </label>
            <div className="flex gap-2 items-center">
              <input
                type="range"
                min={1}
                max={isFree ? 5 : 30000}
                value={isFree ? 5 : viewLimit}
                onChange={(e) => !isFree && setViewLimit(Number(e.target.value))}
                disabled={isFree}
                className="flex-1 accent-green-500"
              />
              <input
                type="number"
                value={isFree ? 5 : viewLimit}
                disabled={isFree}
                onChange={(e) => {
                  if (!isFree) {
                    const val = parseInt(e.target.value);
                    setViewLimit(isNaN(val) ? 0 : val);
                  }
                }}
                className="w-20 bg-white/5 border border-white/10 rounded-xl px-2 py-1.5 text-white text-sm outline-none"
              />
            </div>
          </div>
        )}

        <div
          className={`flex items-center gap-3 mb-4 bg-white/5 p-4 rounded-xl ${isFree ? "opacity-60" : ""}`}
          onClick={isFree ? () => setUpgradeOpen(true) : undefined}
        >
          <input
            type="checkbox"
            checked={isFree ? false : neverExpire}
            onChange={(e) => !isFree && setNeverExpire(e.target.checked)}
            disabled={isFree}
            className="accent-green-500 w-4 h-4"
          />
          <label className="text-sm text-white/70">Never expire {isFree && <Lock className="w-3 h-3 text-green-400" />}</label>
        </div>

        {(isFree || !neverExpire) && (
          <div className={`mb-4 ${isFree ? "opacity-60" : ""}`} onClick={isFree ? () => setUpgradeOpen(true) : undefined}>
            <label className="text-sm font-medium mb-2">Expiry: {isFree ? "24 hours" : `${expiryValue} ${expiryUnit}`}</label>
            <div className="flex gap-2">
              <input
                type="range"
                min={1}
                max={isFree ? 24 : 168}
                value={isFree ? 24 : expiryValue}
                onChange={(e) => !isFree && setExpiryValue(Number(e.target.value))}
                disabled={isFree}
                className="flex-1 accent-green-500"
              />
              <select
                value={isFree ? "hours" : expiryUnit}
                onChange={(e) => setExpiryUnit(e.target.value as any)}
                disabled={isFree}
                className="bg-white/5 border border-white/10 rounded-xl px-2 text-sm text-white outline-none"
              >
                <option value="minutes">Min</option>
                <option value="hours">Hrs</option>
                <option value="days">Days</option>
              </select>
            </div>
          </div>
        )}

        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">QR Reminder Text</label>
          <input
            type="text"
            value={reminderText}
            onChange={(e) => setReminderText(e.target.value)}
            placeholder="Custom QR text"
            className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white outline-none text-sm"
            maxLength={100}
          />
        </div>

        <div className="flex items-center gap-3 mb-4 bg-white/5 p-4 rounded-xl">
          <input
            type="checkbox"
            checked={selfDestruct}
            onChange={(e) => setSelfDestruct(e.target.checked)}
            className="accent-green-500 w-4 h-4"
          />
          <label className="text-sm text-white/70">Self-destruct after limit</label>
        </div>

        <div className="flex items-center gap-3 mb-8 bg-white/5 p-4 rounded-xl">
          <input
            type="checkbox"
            checked={downloadAllowed}
            onChange={(e) => setDownloadAllowed(e.target.checked)}
            className="accent-green-500 w-4 h-4"
          />
          <label className="text-sm text-white/70">Allow photo downloads</label>
        </div>

        {/* --- BOTTOM ACTION BAR --- */}
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-[#0f172a]/80 backdrop-blur-md border-t border-white/5">
          <div className="max-w-lg mx-auto">
            {availableCredits === 0 ? (
              <button
                onClick={() => navigate("/pricing")}
                className="w-full py-4 rounded-xl bg-red-500/20 text-red-400 font-bold border border-red-500/30"
              >
                No credits left - Upgrade Plan
              </button>
            ) : (
              <button
                onClick={handleCreate}
                disabled={!allUploaded || images.length === 0 || creating}
                className="w-full py-4 rounded-xl font-bold text-white transition hover:scale-[1.01] disabled:opacity-50"
                style={{
                  background: "linear-gradient(135deg, #22c55e, #16a34a)",
                  boxShadow: "0 10px 30px rgba(22,163,74,0.3)",
                }}
              >
                {creating ? "Creating..." : `Create Vault (${requiredCredits} Credits)`}
              </button>
            )}
            <p className="text-center text-[10px] text-white/30 mt-3">
              Available: {availableCredits} / {totalCredits} Credits
              {liveReserved > 0 && <span className="text-yellow-500/50"> • {liveReserved} reserved</span>}
            </p>
          </div>
        </div>
      </div>
      <UpgradeRequiredModal open={upgradeOpen} onClose={() => setUpgradeOpen(false)} />
    </div>
  );
};

export default CreateVault;
