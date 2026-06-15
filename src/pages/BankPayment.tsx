import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { addDoc, collection, doc, onSnapshot, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { toast } from "sonner";
import { triggerAdminPush } from "@/lib/worker";
import { Copy, Upload, CheckCircle, AlertTriangle, Loader2, ShieldCheck, Zap, Building2, UserCheck } from "lucide-react";

const PLAN_USD: Record<string, number> = { Pro: 2, Premium: 6, Elite: 20 };

const BankPayment: React.FC = () => {
  const { userData } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const planKey = params.get("plan") || "Pro";
  const usd = PLAN_USD[planKey] || 2;

  const [enabled, setEnabled] = useState(true);
  const [holder, setHolder] = useState("Loading...");
  const [iban, setIban] = useState("Loading...");
  const [swift, setSwift] = useState("Loading...");

  const [senderName, setSenderName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, "settings", "bank"), (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        setEnabled(d.enabled !== false);
        setHolder(d.holderName || "Not configured");
        setIban(d.iban || "Not configured");
        setSwift(d.swift || "Not configured");
      } else { 
        setEnabled(false); 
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
    if (!senderName.trim()) return toast.error("Sender name required");
    if (!file) return toast.error("Upload payment screenshot");
    if (!userData) return toast.error("Login required");

    setSubmitting(true);
    setUploading(true);
    try {
      // 1. Upload to Cloudinary
      const imageUrl = await uploadToCloudinary(file);
      setUploading(false);

      // 2. Submit to Firestore with 'receiptUrl' to match Rules
      await addDoc(collection(db, "bank_orders"), {
        uid: userData.numericUid || "",
        firebaseUid: userData.uid,
        name: userData.displayName || "",
        email: userData.email || "",
        plan: planKey,
        amount: usd,
        currency: "USD",
        senderName: senderName.trim(),
        holderName: holder,
        iban,
        swift,
        receiptUrl: imageUrl, // FIX: Changed from screenshotUrl to receiptUrl
        status: "pending",     // Required by rules
        createdAt: serverTimestamp(), // Required by rules
      });

      setSuccess(true);
      triggerAdminPush();

      // 3. Admin Notification
      setTimeout(async () => {
        try {
          await addDoc(collection(db, "admin_messages"), {
            user_uid: userData.numericUid || "",
            message: `Dear ${userData.displayName || "User"},\n\nYour bank transfer request has been submitted.\nWe'll verify and activate your plan within 6–24 hours.\n\n— SecretGPV Official`,
            is_seen: false, 
            verify_enabled: false, 
            credits: 0, 
            timestamp: serverTimestamp(),
          });
        } catch (adminErr) {
          console.error("Admin msg error:", adminErr);
        }
      }, 2000);

      setTimeout(() => navigate("/dashboard"), 3500);
    } catch (e: any) {
      console.error("Submission Error:", e);
      toast.error(e.message || "Permission denied. Check if Firestore rules are published.");
    } finally {
      setSubmitting(false);
      setUploading(false);
    }
  };

  if (!enabled) {
    return (
      <div className="min-h-screen bg-[#0f172a] text-white flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <Building2 className="w-14 h-14 text-yellow-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Bank Transfer Unavailable</h1>
          <p className="text-white/50 text-sm mb-6">This payment method is currently disabled. Please choose another option.</p>
          <button onClick={() => navigate("/pricing")} className="px-6 py-3 rounded-xl font-semibold text-white" style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)" }}>Back to Plans</button>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="fixed inset-0 z-[9999] bg-black/95 flex items-center justify-center px-6">
        <div className="text-center max-w-md animate-fade-in">
          <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-5">
            <CheckCircle className="w-12 h-12 text-green-500" />
          </div>
          <h1 className="text-2xl font-bold mb-3">Payment Request Submitted ✅</h1>
          <p className="text-white/60 text-sm leading-relaxed">Our team will verify your payment.<br />Plan activates within <span className="text-green-400 font-semibold">6–24 hours</span>.</p>
        </div>
      </div>
    );
  }

  const Field = ({ label, value }: { label: string; value: string }) => (
    <div className="p-4 rounded-2xl bg-black/30 border border-white/10">
      <p className="text-[10px] uppercase tracking-wide text-white/40 mb-1">{label}</p>
      <div className="flex items-center gap-2">
        <p className="flex-1 font-mono text-sm break-all">{value}</p>
        <button onClick={() => copy(value, label)} className="p-2 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 transition flex-shrink-0">
          <Copy className="w-4 h-4 text-blue-400" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0a0f1c] text-white px-4 py-6 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full bg-blue-500/10 blur-[140px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 w-[500px] h-[500px] rounded-full bg-purple-500/10 blur-[140px]" />

      <div className="relative max-w-lg mx-auto">
        <Link to="/pricing" className="text-white/50 hover:text-white text-sm">← Back to Plans</Link>

        <div className="mt-4 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-xs font-semibold text-blue-300">
            <Building2 className="w-3 h-3" /> International Bank Transfer
          </div>
          <h1 className="text-2xl font-bold mt-3">Bank Payment</h1>
          <p className="text-white/50 text-sm">{planKey} Plan • <span className="text-blue-400 font-bold">${usd} USD</span></p>
        </div>

        <div className="mt-5 p-4 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-start gap-2">
          <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-red-200/90">Send the exact amount in USD equivalent. Include your name in the transfer reference.</p>
        </div>

        <div className="mt-5 space-y-3">
          <Field label="Holder Name" value={holder} />
          <Field label="IBAN" value={iban} />
          <Field label="SWIFT Code" value={swift} />
        </div>

        <div className="mt-4">
          <label className="text-sm font-medium mb-1.5 block">Your Sender Name</label>
          <input value={senderName} onChange={(e) => setSenderName(e.target.value)} placeholder="Name on the bank transfer" className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-blue-500/50" />
        </div>

        <div className="mt-4">
          <label className="text-sm font-medium mb-1.5 block">Payment Screenshot</label>
          <div
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); onFile(e.dataTransfer.files?.[0] || null); }}
            className="cursor-pointer border-2 border-dashed border-white/20 hover:border-blue-500/50 rounded-2xl p-6 text-center transition bg-white/[0.02]"
          >
            {preview ? (
              <div className="space-y-2">
                <img src={preview} alt="Preview" className="max-h-48 mx-auto rounded-xl" />
                <p className="text-xs text-blue-400">Click to change</p>
              </div>
            ) : (
              <>
                <Upload className="w-10 h-10 text-white/30 mx-auto mb-2" />
                <p className="text-sm font-medium">Upload Payment Screenshot</p>
                <p className="text-xs text-white/40 mt-1">Clear receipt only</p>
              </>
            )}
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0] || null)} />
          </div>
        </div>

        <div className="mt-4 p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-xs text-yellow-200/90 space-y-1">
          <p>🚫 Fake screenshots → permanent account block.</p>
          <p>📸 No blur, no edits, no emojis allowed.</p>
        </div>

        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="w-full mt-5 py-3.5 rounded-2xl font-bold text-white transition hover:scale-[1.01] active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 shadow-[0_10px_40px_rgba(59,130,246,0.35)]"
          style={{ background: "linear-gradient(135deg, #3b82f6, #2563eb)" }}
        >
          {submitting ? (<><Loader2 className="w-4 h-4 animate-spin" /> {uploading ? "Uploading..." : "Submitting..."}</>) : "Submit Payment Request"}
        </button>

        <div className="grid grid-cols-4 gap-2 mt-5 text-[10px] text-white/50">
          {[
            { i: <ShieldCheck className="w-4 h-4 text-emerald-400" />, t: "Secure" },
            { i: <Building2 className="w-4 h-4 text-blue-400" />, t: "Trusted" },
            { i: <Zap className="w-4 h-4 text-yellow-400" />, t: "Fast" },
            { i: <UserCheck className="w-4 h-4 text-purple-400" />, t: "Manual" },
          ].map((x, i) => (
            <div key={i} className="flex flex-col items-center gap-1 p-2 rounded-xl bg-white/5">{x.i}<span>{x.t}</span></div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default BankPayment;
