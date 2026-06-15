import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { addDoc, collection, doc, onSnapshot, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { toast } from "sonner";
import { triggerAdminPush } from "@/lib/worker";
import { Copy, Upload, CheckCircle, AlertTriangle, Loader2, ShieldCheck, Zap, Globe2, UserCheck } from "lucide-react";

const PLAN_USD: Record<string, number> = { Pro: 2, Premium: 6, Elite: 20 };

const CryptoPayment: React.FC = () => {
  const { userData } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const planKey = params.get("plan") || "Pro";
  const usd = PLAN_USD[planKey] || 2;

  const [coinName, setCoinName] = useState("USDT (TRC20)");
  const [wallet, setWallet] = useState("Loading...");
  const [network, setNetwork] = useState("TRC20");
  const [qrUrl, setQrUrl] = useState("");

  const [txid, setTxid] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, "settings", "crypto"), (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        setCoinName(d.coinName || "USDT (TRC20)");
        setWallet(d.walletAddress || "Not configured");
        setNetwork(d.network || "TRC20");
        setQrUrl(d.qrUrl || "");
      } else {
        setWallet("Not configured");
      }
    });
    return () => unsub();
  }, []);

  const copy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied!`);
  };

  const onFile = (f: File | null) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) return toast.error("Please upload an image");
    if (f.size > 5 * 1024 * 1024) return toast.error("Image must be under 5MB");
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleSubmit = async () => {
    if (!txid.trim()) return toast.error("Transaction ID required");
    if (!file) return toast.error("Upload payment screenshot");
    if (!userData) return toast.error("Login required");

    setSubmitting(true);
    setUploading(true);
    try {
      const screenshotUrl = await uploadToCloudinary(file);
      setUploading(false);

      // Logic fixed to match Firestore Rules
      await addDoc(collection(db, "crypto_orders"), {
        uid: userData.numericUid || "",
        firebaseUid: userData.uid, // Required by rules
        name: userData.displayName || "",
        email: userData.email || "",
        plan: planKey,
        amount: usd,
        currency: "USD",
        coin: coinName,
        network,
        walletAddress: wallet,
        txHash: txid.trim(), // Added for Rules compatibility
        txid: txid.trim(),   // Kept for your old admin panel
        screenshotUrl,
        status: "pending",   // Required by rules
        createdAt: serverTimestamp(), // Required by rules
      });

      setSuccess(true);
      triggerAdminPush();
      
      // Admin message logic
      setTimeout(async () => {
        try {
          await addDoc(collection(db, "admin_messages"), {
            user_uid: userData.numericUid || "",
            message: `Dear ${userData.displayName || "User"},\n\nYour crypto payment request has been submitted.\nWe'll verify and activate your plan within 6–24 hours.\n\n— SecretGPV Official`,
            is_seen: false, 
            verify_enabled: false, 
            credits: 0, 
            timestamp: serverTimestamp(),
          });
        } catch (e) { console.error(e); }
      }, 2000);

      setTimeout(() => navigate("/dashboard"), 3500);
    } catch (e: any) {
      console.error("Submission Error:", e);
      toast.error(e.message || "Insufficient permissions or network error");
    } finally {
      setSubmitting(false);
      setUploading(false);
    }
  };

  if (success) {
    return (
      <div className="fixed inset-0 z-[9999] bg-black/95 flex items-center justify-center px-6">
        <div className="text-center max-w-md animate-fade-in">
          <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-5">
            <CheckCircle className="w-12 h-12 text-green-500" />
          </div>
          <h1 className="text-2xl font-bold mb-3">Payment Request Submitted ✅</h1>
          <p className="text-white/60 text-sm leading-relaxed">
            Our team will verify your payment.<br />
            Plan activates within <span className="text-green-400 font-semibold">6–24 hours</span>.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0f1c] text-white px-4 py-6 relative overflow-hidden">
      {/* Background blobs (Original) */}
      <div className="pointer-events-none absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full bg-emerald-500/10 blur-[140px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 w-[500px] h-[500px] rounded-full bg-cyan-500/10 blur-[140px]" />

      <div className="relative max-w-lg mx-auto">
        <Link to="/pricing" className="text-white/50 hover:text-white text-sm">← Back to Plans</Link>

        <div className="mt-4 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-xs font-semibold text-emerald-300">
            <Globe2 className="w-3 h-3" /> International Crypto Payment
          </div>
          <h1 className="text-2xl font-bold mt-3">Pay with {coinName}</h1>
          <p className="text-white/50 text-sm">{planKey} Plan • <span className="text-emerald-400 font-bold">${usd} USD</span></p>
        </div>

        {/* Warning (Original) */}
        <div className="mt-5 p-4 rounded-2xl bg-red-500/10 border border-red-500/30">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div className="text-xs space-y-1 text-red-200/90">
              <p className="font-bold">⚠️ Send payment ONLY to this address</p>
              <p>Only <span className="font-bold">{network}</span> is supported.</p>
              <p>Wrong network may cause permanent loss.</p>
            </div>
          </div>
        </div>

        {/* QR Section (Original) */}
        <div className="mt-5 p-6 rounded-3xl bg-white/5 border border-white/10 backdrop-blur-xl text-center">
          {qrUrl ? (
            <img src={qrUrl} alt="Wallet QR" className="w-56 h-56 mx-auto rounded-2xl bg-white p-3 shadow-[0_0_60px_rgba(16,185,129,0.25)]" />
          ) : (
            <div className="w-56 h-56 mx-auto rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white/30 text-sm">
              QR not configured
            </div>
          )}
          <p className="text-[11px] text-white/40 mt-3">Scan to pay • {network} Network</p>
        </div>

        {/* Address (Original) */}
        <div className="mt-4 p-4 rounded-2xl bg-black/40 border border-white/10">
          <p className="text-[10px] uppercase tracking-wide text-white/40 mb-2">Wallet Address</p>
          <div className="flex items-center gap-2">
            <code className="flex-1 text-xs sm:text-sm font-mono break-all text-emerald-300">{wallet}</code>
            <button onClick={() => copy(wallet, "Address")} className="p-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 transition flex-shrink-0">
              <Copy className="w-4 h-4 text-emerald-400" />
            </button>
          </div>
        </div>

        {/* Input Fields (Original) */}
        <div className="mt-4">
          <label className="text-sm font-medium mb-1.5 block">Transaction ID (TXID)</label>
          <input
            value={txid}
            onChange={(e) => setTxid(e.target.value)}
            placeholder="Paste your blockchain transaction hash"
            className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm font-mono outline-none focus:border-emerald-500/50 transition-all"
          />
        </div>

        <div className="mt-4">
          <label className="text-sm font-medium mb-1.5 block">Payment Screenshot</label>
          <div
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); onFile(e.dataTransfer.files?.[0] || null); }}
            className="cursor-pointer border-2 border-dashed border-white/20 hover:border-emerald-500/50 rounded-2xl p-6 text-center transition bg-white/[0.02]"
          >
            {preview ? (
              <div className="space-y-2">
                <img src={preview} alt="Preview" className="max-h-48 mx-auto rounded-xl" />
                <p className="text-xs text-emerald-400">Click to change</p>
              </div>
            ) : (
              <>
                <Upload className="w-10 h-10 text-white/30 mx-auto mb-2" />
                <p className="text-sm font-medium">Upload Payment Screenshot</p>
                <p className="text-xs text-white/40 mt-1">Clear, no blur, no edits</p>
              </>
            )}
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0] || null)} />
          </div>
        </div>

        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="w-full mt-5 py-3.5 rounded-2xl font-bold text-white transition hover:scale-[1.01] active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 shadow-[0_10px_40px_rgba(16,185,129,0.35)]"
          style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}
        >
          {submitting ? (<><Loader2 className="w-4 h-4 animate-spin" /> {uploading ? "Uploading..." : "Submitting..."}</>) : "Submit Payment Request"}
        </button>

        {/* Feature Icons (Original) */}
        <div className="grid grid-cols-4 gap-2 mt-5 text-[10px] text-white/50">
          {[
            { i: <ShieldCheck className="w-4 h-4 text-emerald-400" />, t: "Secure" },
            { i: <Globe2 className="w-4 h-4 text-cyan-400" />, t: "Trusted" },
            { i: <Zap className="w-4 h-4 text-yellow-400" />, t: "Fast" },
            { i: <UserCheck className="w-4 h-4 text-purple-400" />, t: "Manual" },
          ].map((x, i) => (
            <div key={i} className="flex flex-col items-center gap-1 p-2 rounded-xl bg-white/5">
              {x.i}<span>{x.t}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CryptoPayment;
        
