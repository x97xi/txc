import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import { collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/contexts/AuthContext";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { mergeQrConfig, parseQrDesignCode } from "@/lib/customQr";
import { toast } from "sonner";
import QRCodeStyling from "qr-code-styling";
import { Copy, Eye, Save, Search, Trash2, Upload, X, QrCode } from "lucide-react";

const MonacoEditor = lazy(() => import("@monaco-editor/react").then((m) => ({ default: m.default })));

interface FoundUser {
  uid: string;
  numericUid?: string;
  displayName?: string;
  email?: string;
  planName?: string;
  planExpiry?: any;
  blocked?: boolean;
}

const DEFAULT_TEMPLATE = `const qr = new QRCodeStyling({
  width: 300,
  height: 300,
  type: "canvas",
  dotsOptions: {
    type: "dots",
    gradient: {
      type: "radial",
      colorStops: [
        { offset: 0, color: "#fde68a" },
        { offset: 0.5, color: "#f59e0b" },
        { offset: 1, color: "#b45309" }
      ]
    }
  },
  cornersSquareOptions: { type: "extra-rounded", color: "#b45309" },
  cornersDotOptions: { type: "dot", color: "#d97706" },
  backgroundOptions: { color: "#fffbeb" },
  imageOptions: { crossOrigin: "anonymous", margin: 10, imageSize: 0.3 }
});`;

const fmt = (ts: any) => {
  if (!ts) return "-";
  const d = ts.toDate ? ts.toDate() : ts.seconds ? new Date(ts.seconds * 1000) : null;
  return d ? d.toLocaleString() : "-";
};

const CQRManager: React.FC = () => {
  const { userData } = useAuth();
  const [searchUid, setSearchUid] = useState("");
  const [searching, setSearching] = useState(false);
  const [found, setFound] = useState<FoundUser | null>(null);
  const [code, setCode] = useState<string>(DEFAULT_TEMPLATE);
  const [logoUrl, setLogoUrl] = useState<string>("");
  const [logoUploading, setLogoUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [hasExisting, setHasExisting] = useState(false);
  const [previewOn, setPreviewOn] = useState(true);
  const previewRef = useRef<HTMLDivElement>(null);

  const search = async () => {
    const u = searchUid.trim();
    if (!u) return;
    setSearching(true);
    setFound(null);
    setHasExisting(false);
    try {
      const q = query(collection(db, "users"), where("numericUid", "==", u));
      const snap = await getDocs(q);
      if (snap.empty) {
        toast.error("No user with that UID");
        return;
      }
      const d = snap.docs[0];
      const user: FoundUser = { uid: d.id, ...(d.data() as any) };
      setFound(user);

      // Load existing CQR if any
      const cqr = await getDoc(doc(db, "custom_qr_designs", user.uid));
      if (cqr.exists()) {
        const data: any = cqr.data();
        setCode(data.qrDesignCode || DEFAULT_TEMPLATE);
        setLogoUrl(data.logoUrl || "");
        setHasExisting(true);
        toast.success("Loaded existing custom design");
      } else {
        setCode(DEFAULT_TEMPLATE);
        setLogoUrl("");
        toast.message("No existing design — start fresh");
      }
    } catch (e: any) {
      toast.error(e?.message || "Search failed");
    } finally {
      setSearching(false);
    }
  };

  const uploadLogo = async (file: File) => {
    setLogoUploading(true);
    try {
      const url = await uploadToCloudinary(file);
      setLogoUrl(url);
      toast.success("Logo uploaded");
    } catch (e: any) {
      toast.error(e?.message || "Upload failed");
    } finally {
      setLogoUploading(false);
    }
  };

  const save = async () => {
    if (!found) return;
    const parsed = parseQrDesignCode(code);
    if (!parsed.ok) {
      toast.error(`Invalid QR code: ${parsed.error}`);
      return;
    }
    setSaving(true);
    try {
      await setDoc(doc(db, "custom_qr_designs", found.uid), {
        uid: found.uid,
        numericUid: found.numericUid || null,
        userName: found.displayName || null,
        email: found.email || null,
        qrDesignCode: code,
        logoUrl: logoUrl || null,
        createdByAdmin: userData?.uid || null,
        updatedAt: serverTimestamp(),
        ...(hasExisting ? {} : { createdAt: serverTimestamp() }),
      }, { merge: true });
      setHasExisting(true);
      toast.success(hasExisting ? "Updated" : "Saved");
    } catch (e: any) {
      toast.error(e?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!found || !hasExisting) return;
    if (!confirm("Delete this user's custom QR design?")) return;
    try {
      await deleteDoc(doc(db, "custom_qr_designs", found.uid));
      setHasExisting(false);
      setCode(DEFAULT_TEMPLATE);
      setLogoUrl("");
      toast.success("Deleted");
    } catch (e: any) {
      toast.error(e?.message || "Delete failed");
    }
  };

  // Live preview
  useEffect(() => {
    if (!previewOn || !previewRef.current) return;
    const parsed = parseQrDesignCode(code);
    if (!parsed.ok || !parsed.config) return;
    previewRef.current.innerHTML = "";
    try {
      const merged = mergeQrConfig(
        { width: 260, height: 260, type: "canvas" },
        parsed.config,
        "https://secretgpv.vercel.app/v/PREVIEW",
        logoUrl || null,
      );
      const qr = new QRCodeStyling(merged as any);
      qr.append(previewRef.current);
    } catch (e) {
      // silent — preview only
    }
  }, [code, logoUrl, previewOn]);

  const copy = (t: string, label: string) => {
    if (!t) return;
    navigator.clipboard.writeText(t).then(() => toast.success(`${label} copied`));
  };

  return (
    <div className="space-y-5">
      <div className="p-5 rounded-2xl bg-white/5 border border-white/10">
        <h3 className="font-semibold mb-4 flex items-center gap-2"><QrCode className="w-5 h-5 text-amber-400" /> Custom QR (CQR) Management</h3>
        <div className="flex gap-2 items-center">
          <input
            value={searchUid}
            onChange={(e) => setSearchUid(e.target.value.replace(/\D/g, "").slice(0, 8))}
            placeholder="Enter 8-digit UID"
            inputMode="numeric"
            className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 font-mono outline-none"
          />
          <button onClick={search} disabled={searching || searchUid.length < 4} className="px-4 py-2.5 rounded-xl bg-amber-500 text-black font-semibold flex items-center gap-2 disabled:opacity-40">
            <Search className="w-4 h-4" /> {searching ? "..." : "Find"}
          </button>
        </div>
      </div>

      {found && (
        <div className="p-5 rounded-2xl bg-white/5 border border-white/10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <div><span className="text-white/40 block text-[10px] uppercase">Name</span> {found.displayName || "-"}</div>
            <div className="flex items-center gap-1.5"><div><span className="text-white/40 block text-[10px] uppercase">Email</span> <span className="break-all">{found.email || "-"}</span></div>{found.email && <button onClick={() => copy(found.email!, "Email")}><Copy className="w-3 h-3 text-white/40" /></button>}</div>
            <div><span className="text-white/40 block text-[10px] uppercase">Plan</span> {found.planName || "Free"}</div>
            <div><span className="text-white/40 block text-[10px] uppercase">Expiry</span> {fmt(found.planExpiry)}</div>
            <div className="col-span-2 md:col-span-4 flex gap-2 text-[10px] mt-1">
              <span className={`px-2 py-0.5 rounded-full ${found.blocked ? "bg-red-500/20 text-red-300" : "bg-emerald-500/20 text-emerald-300"}`}>{found.blocked ? "BLOCKED" : "ACTIVE"}</span>
              {hasExisting && <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300">HAS CUSTOM QR</span>}
            </div>
          </div>
        </div>
      )}

      {found && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-3">
            <label className="text-xs uppercase tracking-wider text-white/50">QR Design Code</label>
            <div className="rounded-xl overflow-hidden border border-white/10" style={{ height: 420 }}>
              <Suspense fallback={<div className="p-4 text-xs text-white/40">Loading editor…</div>}>
                <MonacoEditor
                  height="420px"
                  defaultLanguage="javascript"
                  theme="vs-dark"
                  value={code}
                  onChange={(v) => setCode(v || "")}
                  options={{ minimap: { enabled: false }, fontSize: 12, wordWrap: "on", scrollBeyondLastLine: false }}
                />
              </Suspense>
            </div>
            <p className="text-[11px] text-white/40">Only the object literal inside <code>new QRCodeStyling(&#123;...&#125;)</code> is used. Code is parsed safely (JSON5) — no functions are executed.</p>

            <div className="pt-2 border-t border-white/10">
              <label className="text-xs uppercase tracking-wider text-white/50 block mb-2">Logo (optional)</label>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10 cursor-pointer text-sm hover:bg-white/10">
                  <Upload className="w-4 h-4" />
                  {logoUploading ? "Uploading…" : "Upload Logo"}
                  <input type="file" accept="image/*" className="hidden" disabled={logoUploading} onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadLogo(f); }} />
                </label>
                {logoUrl && (
                  <>
                    <img src={logoUrl} alt="Logo" className="w-10 h-10 rounded-lg object-cover border border-white/10" />
                    <button onClick={() => setLogoUrl("")} className="p-2 rounded-lg bg-white/5 hover:bg-red-500/20" aria-label="Remove logo"><X className="w-4 h-4 text-white/60" /></button>
                  </>
                )}
              </div>
            </div>

            <div className="flex gap-2 pt-3">
              <button onClick={save} disabled={saving} className="flex-1 px-4 py-2.5 rounded-xl font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-40" style={{ background: "linear-gradient(135deg,#22c55e,#16a34a)" }}>
                <Save className="w-4 h-4" /> {saving ? "Saving…" : hasExisting ? "Update" : "Save"}
              </button>
              {hasExisting && (
                <button onClick={remove} className="px-4 py-2.5 rounded-xl bg-red-500/20 border border-red-400/30 text-red-300 font-semibold flex items-center gap-2">
                  <Trash2 className="w-4 h-4" /> Delete
                </button>
              )}
              <button onClick={() => setPreviewOn((v) => !v)} className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white/70 flex items-center gap-2">
                <Eye className="w-4 h-4" /> {previewOn ? "Hide" : "Show"} Preview
              </button>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white/5 border border-white/10">
            <label className="text-xs uppercase tracking-wider text-white/50 block mb-3">Live Preview</label>
            <div className="flex items-center justify-center min-h-[300px] rounded-xl bg-white p-4">
              <div ref={previewRef} />
            </div>
            <p className="text-[11px] text-white/40 mt-3 text-center">Preview uses placeholder vault URL. Real vaults inject their own data.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default CQRManager;
