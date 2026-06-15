import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { AlertCircle, CheckCircle, Loader2, Upload, X, QrCode, Image as ImageIcon } from "lucide-react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { toast } from "sonner";
import { triggerAdminPush } from "@/lib/worker";
import logoSrc from "@/assets/logo.png";

const CustomPlanOrder: React.FC = () => {
  const { userData } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [credits, setCredits] = useState("");
  const [email, setEmail] = useState("");
  const [description, setDescription] = useState("");
  const [qrDesignImageUrl, setQrDesignImageUrl] = useState("");
  const [logoImageUrl, setLogoImageUrl] = useState("");
  const [qrUploading, setQrUploading] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (userData) {
      setName(userData.displayName || "");
      setEmail(userData.email || "");
    }
  }, [userData]);

  // Renewal detection: user is/was on Custom plan → show chips above description.
  const isRenewal = useMemo(() => {
    if (!userData) return false;
    const plan = (userData.planName || "").toLowerCase();
    return plan === "custom";
  }, [userData]);

  const uploadImage = async (file: File, kind: "qr" | "logo") => {
    const setUploading = kind === "qr" ? setQrUploading : setLogoUploading;
    const setUrl = kind === "qr" ? setQrDesignImageUrl : setLogoImageUrl;
    if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
      toast.error("Only PNG / JPG / WebP allowed");
      return;
    }
    setUploading(true);
    try {
      const url = await uploadToCloudinary(file);
      setUrl(url);
      toast.success("Uploaded");
    } catch (e: any) {
      toast.error(e?.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleOrder = async () => {
    if (!name.trim() || !credits.trim() || !email.trim()) {
      toast.error("Please fill all required fields");
      return;
    }

    setSubmitting(true);
    try {
      // NOTE: Field names MUST match your Firestore Rules exactly
      await addDoc(collection(db, "custom_plan_applications"), {
        uid: userData?.numericUid || "N/A",
        firebaseUid: userData?.uid, // Required by rules: request.auth.uid
        fullName: name.trim(),
        companyName: company.trim() || "Individual",
        creditsRequired: Number(credits),
        gmail: email.trim(),
        description: description.trim(),
        qrDesignImageUrl: qrDesignImageUrl || null,
        logoImageUrl: logoImageUrl || null,
        status: "pending", // Required by rules: status == 'pending'
        createdAt: serverTimestamp(), // Required by rules: request.time
      });

      toast.success("Application submitted successfully!");
      triggerAdminPush();
      setSubmitted(true);

      // Auto-reply message for user
      setTimeout(async () => {
        try {
          await addDoc(collection(db, "admin_messages"), {
            user_uid: userData?.numericUid || "",
            message: `Dear ${name},\n\nYour Custom Plan application has been received. Our team will review it and contact you within 24 hours.\n\n— SecretGPV Team`,
            is_seen: false,
            verify_enabled: false,
            credits: 0,
            timestamp: serverTimestamp(),
          });
        } catch (e) { console.error("Msg error:", e); }
      }, 5000);

      setTimeout(() => navigate("/dashboard"), 3000);
    } catch (err: any) {
      console.error("Submission Error:", err);
      toast.error("Permission Denied: Please update your Firestore Rules first.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="fixed inset-0 z-[9999] bg-[#0f172a] flex items-center justify-center px-4">
        <div className="text-center animate-in fade-in zoom-in duration-300">
          <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-green-500/30">
            <CheckCircle className="w-12 h-12 text-green-500" />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">Application Submitted!</h1>
          <p className="text-white/50 text-sm">Redirecting to dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f172a] text-white px-4 py-8">
      <div className="max-w-lg mx-auto">
        <button onClick={() => navigate("/pricing")} className="text-white/50 hover:text-white text-sm mb-6 flex items-center gap-2 transition-colors">
          ← Back to Plans
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-white/5 rounded-xl border border-white/10">
            <img src={logoSrc} alt="Logo" className="w-8 h-8 object-contain" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Custom Plan</h1>
        </div>

        <div className="p-4 rounded-2xl bg-yellow-500/10 border border-yellow-500/20 mb-8 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
          <p className="text-xs leading-relaxed text-yellow-200/80">
            Fill out this form for high-volume credit requirements. Our team will verify your details and contact you via your registered Gmail.
          </p>
        </div>

        <div className="space-y-5 bg-white/5 p-6 rounded-[2rem] border border-white/10 backdrop-blur-md">
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-white/40 uppercase tracking-wider ml-1">Full Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Tahir..." className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 text-white outline-none text-sm focus:ring-2 ring-green-500/20 transition-all" />
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-white/40 uppercase tracking-wider ml-1">Company / Brand (Optional)</label>
            <input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="SecretGPV Ltd." className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 text-white outline-none text-sm focus:ring-2 ring-green-500/20 transition-all" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-white/40 uppercase tracking-wider ml-1">Credits Needed</label>
              <input type="number" value={credits} onChange={(e) => setCredits(e.target.value)} placeholder="5000" className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 text-white outline-none text-sm focus:ring-2 ring-green-500/20 transition-all" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-white/40 uppercase tracking-wider ml-1">Contact Gmail</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="dev@gmail.com" className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 text-white outline-none text-sm focus:ring-2 ring-green-500/20 transition-all" />
            </div>
          </div>

          {/* QR Design + Logo image uploads */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { kind: "qr" as const, label: "QR Design Screenshot", url: qrDesignImageUrl, uploading: qrUploading, setUrl: setQrDesignImageUrl, Icon: QrCode },
              { kind: "logo" as const, label: "Logo Image (optional)", url: logoImageUrl, uploading: logoUploading, setUrl: setLogoImageUrl, Icon: ImageIcon },
            ].map((f) => (
              <div key={f.kind} className="space-y-1.5">
                <label className="text-[11px] font-semibold text-white/40 uppercase tracking-wider ml-1">{f.label}</label>
                {f.url ? (
                  <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-white/5">
                    <img src={f.url} alt={f.label} className="w-full h-32 object-contain bg-white" />
                    <button type="button" onClick={() => f.setUrl("")} className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 text-white"><X className="w-3.5 h-3.5" /></button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center gap-2 h-32 rounded-2xl bg-white/5 border border-dashed border-white/15 cursor-pointer hover:bg-white/10 transition">
                    {f.uploading ? <Loader2 className="w-5 h-5 animate-spin text-white/60" /> : <><f.Icon className="w-5 h-5 text-white/40" /><span className="text-[11px] text-white/50">PNG / JPG / WebP</span></>}
                    <input type="file" accept="image/png,image/jpeg,image/jpg,image/webp" className="hidden" disabled={f.uploading} onChange={(e) => { const file = e.target.files?.[0]; if (file) uploadImage(file, f.kind); }} />
                  </label>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <label className="text-[11px] font-semibold text-white/40 uppercase tracking-wider ml-1">Requirements Description</label>
            {isRenewal && (
              <div className="flex flex-wrap gap-2 mb-1">
                <button type="button" onClick={() => setDescription("I want to continue using my previous custom QR code design.")} className="px-3 py-1.5 rounded-full text-[11px] font-medium bg-amber-500/15 border border-amber-400/30 text-amber-200 hover:bg-amber-500/25 transition">
                  Remain Old QR Code Design
                </button>
                <button type="button" onClick={() => setDescription("I want a completely new custom QR code design for my account.")} className="px-3 py-1.5 rounded-full text-[11px] font-medium bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 hover:bg-emerald-500/25 transition">
                  New QR Code Design
                </button>
              </div>
            )}
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Tell us how you plan to use these credits..." rows={4} className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3.5 text-white outline-none text-sm resize-none focus:ring-2 ring-green-500/20 transition-all" />
          </div>
        </div>

        <button
          onClick={handleOrder}
          disabled={!name || !credits || !email || submitting}
          className="w-full mt-8 py-4 rounded-2xl font-bold text-white transition-all active:scale-[0.97] disabled:opacity-30 flex items-center justify-center gap-2"
          style={{ 
            background: "linear-gradient(135deg, #22c55e, #16a34a)",
            boxShadow: "0 10px 30px rgba(22,163,74,0.25)"
          }}
        >
          {submitting ? <><Loader2 className="w-5 h-5 animate-spin" /> Submitting...</> : "Send Application"}
        </button>
      </div>
    </div>
  );
};

export default CustomPlanOrder;
    
