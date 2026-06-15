import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle } from "lucide-react";

/**
 * Real-time plan countdown.
 * Frontend ticks every second for UX; backend authoritative value lives in
 * users/{uid}.planExpiry (ms). Re-sync once every 24h is enough.
 */
const PlanCountdown: React.FC<{ planExpiry?: number }> = ({ planExpiry }) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  if (!planExpiry || planExpiry <= 0) return null;
  const remainMs = planExpiry - now;

  if (remainMs <= 0) {
    return (
      <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200 flex items-center gap-3">
        <AlertTriangle className="w-5 h-5" />
        <div className="flex-1">⚠ Your plan has expired. Credits reset to 0.</div>
        <Link to="/card-order" className="px-3 py-1.5 rounded-lg bg-red-500/80 text-white text-xs font-bold hover:bg-red-500">
          Reactivate
        </Link>
      </div>
    );
  }

  const days = Math.floor(remainMs / 86400000);
  const hours = Math.floor((remainMs % 86400000) / 3600000);
  const mins = Math.floor((remainMs % 3600000) / 60000);
  const secs = Math.floor((remainMs % 60000) / 1000);

  const warning = days < 2;

  return (
    <div
      className={`rounded-2xl p-4 border transition ${
        warning
          ? "border-amber-500/40 bg-amber-500/10 text-amber-100"
          : "border-white/10 bg-white/[0.03] text-white/80"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-xs uppercase tracking-widest opacity-70">
            {warning ? "⚠ Plan ending soon" : "Active plan"}
          </div>
          <div className="font-mono text-lg mt-1">
            {days}d : {String(hours).padStart(2, "0")}h : {String(mins).padStart(2, "0")}m : {String(secs).padStart(2, "0")}s
          </div>
        </div>
        {warning && (
          <Link
            to="/card-order"
            className="px-3 py-1.5 rounded-lg bg-amber-500 text-black text-xs font-bold hover:brightness-110"
          >
            Reactivate
          </Link>
        )}
      </div>
    </div>
  );
};

export default PlanCountdown;
