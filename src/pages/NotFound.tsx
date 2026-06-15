import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { ShieldAlert, Home, ArrowLeft, Lock } from "lucide-react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.warn("404:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0f172a] text-white flex items-center justify-center px-4 py-12">
      {/* Ambient gradient blobs */}
      <div className="pointer-events-none absolute -top-40 -left-40 w-[28rem] h-[28rem] rounded-full bg-green-500/20 blur-3xl animate-pulse" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 w-[28rem] h-[28rem] rounded-full bg-emerald-500/10 blur-3xl animate-pulse" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[36rem] h-[36rem] rounded-full bg-blue-500/5 blur-3xl" />

      {/* Subtle grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
        }}
      />

      {/* Glass card */}
      <div className="relative w-full max-w-lg rounded-3xl border border-white/10 bg-white/[0.04] backdrop-blur-xl shadow-2xl p-8 sm:p-10 text-center animate-in fade-in zoom-in-95 duration-500">
        {/* Icon */}
        <div className="relative mx-auto mb-6 w-20 h-20">
          <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-green-500 to-emerald-600 blur-xl opacity-50" />
          <div className="relative w-full h-full rounded-3xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center shadow-lg shadow-green-500/30">
            <ShieldAlert className="w-10 h-10 text-white" />
          </div>
          <div className="absolute -bottom-1 -right-1 w-8 h-8 rounded-2xl bg-[#0f172a] border border-white/10 flex items-center justify-center">
            <Lock className="w-4 h-4 text-white/70" />
          </div>
        </div>

        {/* 404 number */}
        <p className="text-[10px] tracking-[0.4em] uppercase text-green-400/80 font-semibold mb-2">
          Error · 404
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-b from-white to-white/60 bg-clip-text text-transparent mb-3">
          Secure Link Not Found
        </h1>
        <p className="text-white/60 text-sm sm:text-base leading-relaxed max-w-md mx-auto mb-2">
          This vault or page may have expired, been destroyed, or never existed.
        </p>
        <p className="text-white/30 text-xs font-mono mb-7 break-all">
          {location.pathname}
        </p>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl font-semibold text-white shadow-lg shadow-green-500/20 transition hover:scale-[1.02]"
            style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)" }}
          >
            <Home className="w-4 h-4" /> Back to Dashboard
          </Link>
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl font-semibold text-white/80 bg-white/5 border border-white/10 hover:bg-white/10 transition"
          >
            <ArrowLeft className="w-4 h-4" /> Go to Home
          </Link>
        </div>

        <p className="mt-6 text-[11px] text-white/30">
          🔒 Your privacy stays protected — even on broken links.
        </p>
      </div>
    </div>
  );
};

export default NotFound;
