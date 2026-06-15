import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { addDoc, collection, doc, getDoc, onSnapshot, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { toast } from "sonner";
import { Copy, Upload, CheckCircle, AlertCircle, Loader2, X, Globe, Bitcoin, Building2 } from "lucide-react";
import easypaisaLogo from "@/assets/easypaisa-logo.jpg";
import { triggerAdminPush } from "@/lib/worker";

const USD_TO_PKR = 280;

const PLAN_INFO: Record<string, { name: string; usd: number }> = {
  Pro: { name: "Pro", usd: 2 },
  Premium: { name: "Premium", usd: 6 },
  Elite: { name: "Elite", usd: 20 },
};

function calcPkr(plan: string) {
  const info = PLAN_INFO[plan];
  if (!info) return { original: 0, final: 0, discounted: false };
  const original = info.usd * USD_TO_PKR;
  if (plan === "Pro") return { original, final: 500, discounted: true };
  return { original, final: original, discounted: false };
}

const BuyPlan: React.FC = () => {
  const { userData } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const planKey = params.get("plan") || "Pro";
  const planInfo = PLAN_INFO[planKey] || PLAN_INFO.Pro;
  const price = calcPkr(planKey);

  const [region, setRegion] = useState<"none" | "pk" | "crypto" | "bank">("none");
  const [receiverName, setReceiverName] = useState("Loading...");
  const [receiverNumber, setReceiverNumber] = useState("Loading...");

  const [easypaisaName, setEasypaisaName] = useState("");
  const [easypaisaNumber, setEasypaisaNumber] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, "settings", "payment"), (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        setReceiverName(d.receiverName || "Not configured");
        setReceiverNumber(d.receiverNumber || "Not configured");
      } else {
        setReceiverName("Not configured");
        setReceiverNumber("Not configured");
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
    if (!easypaisaName.trim() || !easypaisaNumber.trim()) return toast.error("Fill all fields");
    if (!file) return toast.error("Please upload payment screenshot");
    if (!userData) return toast.error("Login required");

    // ULTRA-FAST OPTIMISTIC SUBMIT:
    // 1. Show success UI in <50ms — user is unblocked immediately.
    // 2. Run Cloudinary upload + Firestore writes + admin push in the
    //    background. If anything fails, surface a toast (rare path).
    setSubmitting(true);
    setSuccess(true);

    (async () => {
      try {
        // Fire push trigger IMMEDIATELY (no upload dependency) — admin
        // gets the notification while the screenshot is still uploading.
        const isCardIntent = params.get("intent") === "card";
        triggerAdminPush({
          type: isCardIntent ? "card_order" : "plan_order",
          title: isCardIntent ? "New Card Order" : "New Plan Order",
          message: `${userData.displayName || "User"} ordered ${planKey} (${price.final} PKR)`,
        });

        const screenshotUrl = await uploadToCloudinary(file);

        await addDoc(collection(db, "plan_orders"), {
          uid: userData.numericUid || "",
          firebaseUid: userData.uid,
          name: userData.displayName || "",
          email: userData.email || "",
          plan: planKey,
          amount: price.final,
          paymentMethod: "easypaisa",
          easypaisaName: easypaisaName.trim(),
          easypaisaNumber: easypaisaNumber.trim(),
          screenshotUrl,
          status: "pending",
          createdAt: serverTimestamp(),
        });

        // Confirmation inbox message — fire-and-forget, no await blocking nav.
        addDoc(collection(db, "admin_messages"), {
          user_uid: userData.numericUid || "",
          message: `Dear ${userData.displayName || "User"},\n\nYour application has been successfully submitted.\nOur team will verify your payment and activate your plan within 6–24 hours.\n\n— SecretGPV Official`,
          is_seen: false,
          verify_enabled: false,
          credits: 0,
          timestamp: serverTimestamp(),
        }).catch(() => {});
      } catch (e: any) {
        // Roll back optimistic UI only on hard failure
        setSuccess(false);
        toast.error(e?.message || "Submission failed — please try again");
      } finally {
        setSubmitting(false);
      }
    })();

    // Navigate after a short success view — independent of background work.
    setTimeout(() => navigate("/dashboard"), 2500);
  };

  // Success modal
  if (success) {
    return (
      <div className="fixed inset-0 z-[9999] bg-black/95 flex items-center justify-center px-6">
        <div className="text-center animate-fade-in max-w-md">
          <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-5">
            <CheckCircle className="w-12 h-12 text-green-500" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-3">Application Successfully Submitted ✅</h1>
          <p className="text-white/60 text-sm leading-relaxed">
            Our team will verify your payment.<br />
            Your plan will be activated within <span className="text-green-400 font-semibold">6–24 hours</span>.
          </p>
        </div>
      </div>
    );
  }

  // Region selection modal
  if (region === "none") {
    return (
      <div className="fixed inset-0 z-[9999] bg-black/90 flex items-center justify-center px-4 backdrop-blur-sm">
        <div className="bg-[#0f172a] border border-white/10 rounded-3xl p-6 max-w-md w-full relative">
          <button onClick={() => navigate("/pricing")} className="absolute top-4 right-4 text-white/40 hover:text-white">
            <X className="w-5 h-5" />
          </button>
          <Globe className="w-10 h-10 text-green-500 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-white text-center mb-2">Select Your Region</h2>
          <p className="text-white/50 text-sm text-center mb-6">Choose your region to see the right payment method</p>
          <div className="space-y-3">
            <button
              onClick={() => setRegion("pk")}
              className="w-full p-4 rounded-2xl bg-green-500/10 border border-green-500/30 hover:bg-green-500/20 transition flex items-center gap-3"
            >
              <span className="text-2xl">🇵🇰</span>
              <div className="text-left flex-1">
                <p className="font-semibold text-white">EasyPaisa</p>
                <p className="text-xs text-white/50">For Pakistani users</p>
              </div>
            </button>
            <button
              onClick={() => navigate(`/crypto-payment?plan=${planKey}`)}
              className="w-full p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 transition flex items-center gap-3"
            >
              <Bitcoin className="w-7 h-7 text-emerald-400" />
              <div className="text-left flex-1">
                <p className="font-semibold text-white">Crypto (USDT TRC20)</p>
                <p className="text-xs text-white/50">International • Instant</p>
              </div>
            </button>
            <button
              onClick={() => navigate(`/bank-payment?plan=${planKey}`)}
              className="w-full p-4 rounded-2xl bg-blue-500/10 border border-blue-500/30 hover:bg-blue-500/20 transition flex items-center gap-3"
            >
              <Building2 className="w-7 h-7 text-blue-400" />
              <div className="text-left flex-1">
                <p className="font-semibold text-white">Bank Transfer</p>
                <p className="text-xs text-white/50">International wire</p>
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Pakistani EasyPaisa flow

  // Pakistani flow
  return (
    <div className="min-h-screen bg-[#0f172a] text-white px-4 py-6">
      <div className="max-w-lg mx-auto">
        <Link to="/pricing" className="text-white/50 hover:text-white text-sm">← Back to Plans</Link>

        <div className="mt-4 p-3 rounded-xl bg-blue-500/10 border border-blue-500/30 text-center">
          <p className="text-sm text-blue-200">This payment method is only for Pakistani users 🇵🇰</p>
        </div>

        {/* EasyPaisa Section */}
        <div className="mt-5 p-5 rounded-2xl bg-white/5 border border-white/10">
          <div className="flex items-center gap-3 mb-4">
            <img src={easypaisaLogo} alt="EasyPaisa" className="w-12 h-12 rounded-xl object-contain bg-white p-1" />
            <div>
              <h3 className="font-bold text-lg">EasyPaisa</h3>
              <p className="text-xs text-white/50">Send payment to receiver below</p>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between p-3 rounded-xl bg-black/30 border border-white/5">
              <div className="min-w-0">
                <p className="text-[10px] text-white/40 uppercase tracking-wide">Receiver Name</p>
                <p className="font-semibold truncate">{receiverName}</p>
              </div>
              <button onClick={() => copy(receiverName, "Name")} className="p-2 rounded-lg bg-green-500/20 hover:bg-green-500/30 transition flex-shrink-0">
                <Copy className="w-4 h-4 text-green-400" />
              </button>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-black/30 border border-white/5">
              <div className="min-w-0">
                <p className="text-[10px] text-white/40 uppercase tracking-wide">EasyPaisa Number</p>
                <p className="font-mono font-semibold truncate">{receiverNumber}</p>
              </div>
              <button onClick={() => copy(receiverNumber, "Number")} className="p-2 rounded-lg bg-green-500/20 hover:bg-green-500/30 transition flex-shrink-0">
                <Copy className="w-4 h-4 text-green-400" />
              </button>
            </div>
          </div>
        </div>

        {/* Pricing */}
        <div className="mt-4 p-5 rounded-2xl bg-gradient-to-br from-green-500/10 to-emerald-500/5 border border-green-500/20">
          <p className="text-xs text-white/50 mb-1">{planInfo.name} Plan • 30 days</p>
          <div className="flex items-baseline gap-2">
            {price.discounted && (
              <span className="text-white/40 line-through text-lg">/{price.original}/</span>
            )}
            <span className="text-3xl font-bold text-green-400">{price.final} PKR</span>
          </div>
          {planKey === "Pro" && (
            <p className="text-sm text-yellow-300 mt-2">Pro Plan just 500 PKR for Pakistani users 🎉</p>
          )}
        </div>

        {/* Form */}
        <div className="mt-4 space-y-3">
          <div>
            <label className="block text-sm font-medium mb-1.5">Your Full Name (EasyPaisa)</label>
            <input
              value={easypaisaName}
              onChange={(e) => setEasypaisaName(e.target.value)}
              placeholder="Sender name on your EasyPaisa account"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white outline-none text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">Your EasyPaisa Number</label>
            <input
              value={easypaisaNumber}
              onChange={(e) => setEasypaisaNumber(e.target.value)}
              placeholder="03XX-XXXXXXX"
              className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white outline-none text-sm font-mono"
            />
          </div>
        </div>

        {/* Screenshot upload */}
        <div className="mt-4">
          <label className="block text-sm font-medium mb-1.5">Payment Screenshot</label>
          <div
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              onFile(e.dataTransfer.files?.[0] || null);
            }}
            className="cursor-pointer border-2 border-dashed border-white/20 hover:border-green-500/50 rounded-2xl p-6 text-center transition bg-white/[0.02]"
          >
            {preview ? (
              <div className="space-y-2">
                <img src={preview} alt="Preview" className="max-h-48 mx-auto rounded-xl" />
                <p className="text-xs text-green-400">Click to change</p>
              </div>
            ) : (
              <>
                <Upload className="w-10 h-10 text-white/30 mx-auto mb-2" />
                <p className="text-sm font-medium">Send Payment Screenshot</p>
                <p className="text-xs text-white/40 mt-1">Drag & drop or click to browse</p>
              </>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => onFile(e.target.files?.[0] || null)}
            />
          </div>
        </div>

        <div className="mt-4 p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/20 flex gap-2">
          <AlertCircle className="w-4 h-4 text-yellow-400 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-yellow-200">After verification, your plan will activate within 6–24 hours.</p>
        </div>

        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="w-full mt-5 py-3.5 rounded-2xl font-bold text-white transition hover:scale-[1.01] disabled:opacity-50 flex items-center justify-center gap-2"
          style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)", boxShadow: "0 10px 30px rgba(22,163,74,0.3)" }}
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              {uploading ? "Uploading screenshot..." : "Submitting..."}
            </>
          ) : (
            "Send Now"
          )}
        </button>
      </div>
    </div>
  );
};

export default BuyPlan;
