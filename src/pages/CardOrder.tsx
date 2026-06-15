import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, CreditCard } from "lucide-react";
import type { PlanName } from "@/lib/cards";

const PLANS: { name: PlanName; price: string; credits: string; accent: string; grad: string }[] = [
  { name: "Pro",     price: "$2",  credits: "500 credits",   accent: "#22d3ee", grad: "from-cyan-400 to-teal-600" },
  { name: "Premium", price: "$6",  credits: "1,200 credits", accent: "#a855f7", grad: "from-purple-500 to-fuchsia-600" },
  { name: "Elite",   price: "$20", credits: "3,500 credits", accent: "#ffd76a", grad: "from-amber-300 to-yellow-600" },
];

const CardOrder: React.FC = () => {
  const nav = useNavigate();

  return (
    <div className="min-h-screen bg-[#05060d] text-white px-4 sm:px-6 py-8 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-32 -right-32 w-[420px] h-[420px] rounded-full bg-emerald-500/15 blur-[120px]" />
      <div className="relative max-w-3xl mx-auto">
        <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm text-white/60 hover:text-white transition">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>

        <div className="mt-6 mb-8">
          <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.3em] text-emerald-400 mb-2">
            <CreditCard className="w-3.5 h-3.5" /> Card Order
          </div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Order a Redeem Card</h1>
          <p className="text-white/55 mt-2 text-sm">
            Choose a plan, submit your payment, and your premium Redeem Card lands in your inbox.
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          {PLANS.map((p) => (
            <button
              key={p.name}
              onClick={() => nav(`/buy-plan?intent=card&plan=${p.name}`)}
              className="group text-left p-6 rounded-3xl bg-white/[0.04] border border-white/10 hover:border-white/30 transition hover:-translate-y-1 backdrop-blur-xl"
            >
              <div className={`inline-block px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest bg-gradient-to-br ${p.grad} text-black`}>
                {p.name}
              </div>
              <div className="mt-4 text-3xl font-extrabold">{p.price}<span className="text-sm font-medium text-white/40">/mo</span></div>
              <div className="text-sm text-white/55 mt-1">{p.credits}</div>
              <div className="mt-5 flex items-center justify-between text-xs text-white/40">
                <span>Order now</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 group-hover:text-white transition" />
              </div>
            </button>
          ))}
        </div>

        <div className="mt-8 text-center text-xs text-white/35">
          Already have a code? <Link to="/redeem" className="text-emerald-400 hover:underline">Activate it here →</Link>
        </div>
      </div>
    </div>
  );
};

export default CardOrder;
