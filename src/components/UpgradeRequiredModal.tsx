import React from "react";
import { useNavigate } from "react-router-dom";
import { Lock, Sparkles, X } from "lucide-react";

interface Props {
  open: boolean;
  onClose: () => void;
  title?: string;
  message?: string;
}

const UpgradeRequiredModal: React.FC<Props> = ({
  open,
  onClose,
  title = "Upgrade Required",
  message = "Unlock full vault editing, custom expiry, and advanced controls by upgrading your plan.",
}) => {
  const navigate = useNavigate();
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-3xl p-7 text-white text-center relative shadow-2xl"
        style={{
          background: "linear-gradient(160deg, #1e293b, #0f172a)",
          border: "1px solid rgba(34,197,94,0.2)",
          boxShadow: "0 20px 60px rgba(34,197,94,0.15)",
        }}
      >
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-white/40 hover:text-white p-1"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl flex items-center justify-center" style={{ background: "linear-gradient(135deg, rgba(34,197,94,0.2), rgba(22,163,74,0.1))" }}>
          <Lock className="w-8 h-8 text-green-400" />
        </div>

        <h3 className="text-xl font-bold mb-2 flex items-center justify-center gap-2">
          <Sparkles className="w-4 h-4 text-yellow-400" /> {title}
        </h3>
        <p className="text-sm text-white/60 mb-2 leading-relaxed">{message}</p>
        <p className="text-[11px] text-green-400/80 mb-6">⚡ Upgrade takes less than 10 seconds</p>

        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-xl bg-white/5 text-white/60 text-sm font-medium hover:bg-white/10 transition"
          >
            Maybe Later
          </button>
          <button
            onClick={() => {
              onClose();
              navigate("/pricing");
            }}
            className="flex-1 py-3 rounded-xl font-bold text-white text-sm transition hover:scale-[1.02]"
            style={{
              background: "linear-gradient(135deg, #22c55e, #16a34a)",
              boxShadow: "0 8px 24px rgba(34,197,94,0.3)",
            }}
          >
            Upgrade Now
          </button>
        </div>
      </div>
    </div>
  );
};

export default UpgradeRequiredModal;
