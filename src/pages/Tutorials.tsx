import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Play, ArrowLeft, X, Globe } from "lucide-react";

interface Tutorial {
  id: string;
  title: string;
  videoUrl?: string;     // legacy
  videoUrlEn?: string;
  videoUrlUr?: string;
  thumbnail: string;
}

const Tutorials: React.FC = () => {
  const [tutorials, setTutorials] = useState<Tutorial[]>([]);
  const [loading, setLoading] = useState(true);
  const [picker, setPicker] = useState<Tutorial | null>(null);
  const [warn, setWarn] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const q = query(collection(db, "tutorials"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      setTutorials(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Tutorial)));
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const openTutorial = (t: Tutorial) => {
    setWarn("");
    setPicker(t);
  };

  const playLang = (lang: "en" | "ur") => {
    if (!picker) return;
    const en = picker.videoUrlEn || picker.videoUrl || "";
    const ur = picker.videoUrlUr || "";
    const url = lang === "en" ? en : ur;
    if (!url) {
      setWarn(`This video is not available in ${lang === "en" ? "English" : "Urdu"}.`);
      return;
    }
    try { localStorage.setItem("tutorial_lang", lang); } catch {}
    setPicker(null);
    navigate(`/tutorials/${picker.id}?lang=${lang}`);
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-white px-4 py-6">
      <div className="max-w-5xl mx-auto">
        <button onClick={() => navigate("/dashboard")} className="text-white/50 hover:text-white text-sm flex items-center gap-2 mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </button>
        <h1 className="text-2xl font-bold mb-1">Tutorials</h1>
        <p className="text-white/50 text-sm mb-6">Learn how to use SecretGPV</p>

        {loading && <p className="text-white/40 text-sm">Loading...</p>}
        {!loading && tutorials.length === 0 && (
          <div className="p-8 rounded-2xl bg-white/5 border border-white/10 text-center">
            <p className="text-white/50">No tutorials yet. Check back soon!</p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {tutorials.map((t) => (
            <button
              key={t.id}
              onClick={() => openTutorial(t)}
              className="text-left group rounded-2xl overflow-hidden bg-white/5 border border-white/10 hover:border-green-500/50 transition"
            >
              <div className="relative aspect-video bg-black/40 overflow-hidden">
                {t.thumbnail ? (
                  <img src={t.thumbnail} alt={t.title} className="w-full h-full object-cover group-hover:scale-105 transition" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-white/20">No thumbnail</div>
                )}
                <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 group-hover:opacity-100 transition">
                  <div className="w-14 h-14 rounded-full bg-green-500 flex items-center justify-center">
                    <Play className="w-6 h-6 text-white fill-white ml-1" />
                  </div>
                </div>
                <div className="absolute top-2 left-2 flex gap-1">
                  {(t.videoUrlEn || t.videoUrl) && <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/80 backdrop-blur text-white font-semibold">EN</span>}
                  {t.videoUrlUr && <span className="text-[10px] px-1.5 py-0.5 rounded bg-green-500/80 backdrop-blur text-white font-semibold">UR</span>}
                </div>
              </div>
              <div className="p-3">
                <p className="font-semibold text-sm line-clamp-2">{t.title}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Language Picker Modal */}
      {picker && (
        <div
          className="fixed inset-0 z-[9999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setPicker(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm rounded-3xl border border-white/10 bg-gradient-to-b from-[#1a2438] to-[#0f172a] p-6 shadow-2xl animate-in zoom-in-95 fade-in duration-200"
          >
            <button
              onClick={() => setPicker(null)}
              className="absolute top-3 right-3 p-2 rounded-full bg-white/5 hover:bg-white/10 transition"
              aria-label="Close"
            >
              <X className="w-4 h-4 text-white/70" />
            </button>

            <div className="flex justify-center mb-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center shadow-lg shadow-green-500/30">
                <Globe className="w-7 h-7 text-white" />
              </div>
            </div>

            <h3 className="text-center text-lg font-bold mb-1">Choose Language</h3>
            <p className="text-center text-sm text-white/50 mb-5 line-clamp-2">{picker.title}</p>

            <div className="space-y-2.5">
              <button
                onClick={() => playLang("en")}
                className="w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-white/5 hover:bg-blue-500/15 border border-white/10 hover:border-blue-500/40 transition group"
              >
                <span className="flex items-center gap-3">
                  <span className="text-xl">🇬🇧</span>
                  <span className="font-semibold">English</span>
                </span>
                <Play className="w-4 h-4 text-white/40 group-hover:text-blue-400 transition" />
              </button>
              <button
                onClick={() => playLang("ur")}
                className="w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-white/5 hover:bg-green-500/15 border border-white/10 hover:border-green-500/40 transition group"
              >
                <span className="flex items-center gap-3">
                  <span className="text-xl">🇵🇰</span>
                  <span className="font-semibold">Urdu</span>
                </span>
                <Play className="w-4 h-4 text-white/40 group-hover:text-green-400 transition" />
              </button>
            </div>

            {warn && (
              <p className="mt-4 text-center text-xs text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-xl py-2 px-3">
                {warn}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Tutorials;
