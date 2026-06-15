import React from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { Check, ArrowRight } from "lucide-react";

const planDetails: Record<string, { name: string; price: string; pricePkr: number; credits: number; features: string[] }> = {
  Pro: { name: "Pro", price: "$2/month", pricePkr: 500, credits: 500, features: ["500 credits", "Advanced Security", "Stylish QR Code", "Fast Speed", "Priority Support"] },
  Premium: { name: "Premium", price: "$6/month", pricePkr: 1680, credits: 1200, features: ["1200 credits", "Ultra Advanced Security", "Stylish QR Code", "Ultra Fast Speed", "Extended Features"] },
  Elite: { name: "Elite", price: "$20/month", pricePkr: 5760, credits: 3500, features: ["3500 credits", "Business Type Access", "Heavy Security", "Full Access", "Stylish QR Code", "Premium Support"] },
};

const Billing: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const planKey = searchParams.get("plan") || "Pro";
  const plan = planDetails[planKey] || planDetails.Pro;

  return (
    <div className="min-h-screen bg-[#0f172a] text-white px-4 py-16">
      <div className="max-w-md mx-auto">
        <Link to="/pricing" className="text-white/50 hover:text-white text-sm">← Back to Plans</Link>

        <div className="mt-6 p-8 rounded-3xl bg-white/5 border border-white/10">
          <h1 className="text-2xl font-bold mb-6">Activate {plan.name} Plan</h1>

          <div className="p-4 rounded-xl bg-white/5 border border-white/10 mb-6">
            <h3 className="font-semibold text-lg mb-1">{plan.name}</h3>
            <p className="text-3xl font-bold text-green-500 mb-1">{plan.price}</p>
            <p className="text-xs text-white/40 mb-4">{plan.credits} credits • 30-day access</p>
            <ul className="space-y-2">
              {plan.features.map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm text-white/70">
                  <Check className="w-4 h-4 text-green-500" /> {f}
                </li>
              ))}
            </ul>
          </div>

          <div className="p-4 rounded-xl bg-white/5 border border-white/10 mb-6">
            <h4 className="font-medium text-sm mb-3 text-white/60">Billing Summary</h4>
            <div className="flex justify-between text-sm mb-1"><span className="text-white/50">Plan</span><span>{plan.name}</span></div>
            <div className="flex justify-between text-sm mb-1"><span className="text-white/50">Credits</span><span>{plan.credits}</span></div>
            <div className="flex justify-between text-sm mb-1"><span className="text-white/50">Duration</span><span>30 days</span></div>
            <div className="flex justify-between text-sm font-bold mt-3 pt-3 border-t border-white/10">
              <span>Total</span><span className="text-green-500">{plan.price}</span>
            </div>
          </div>

          <button
            onClick={() => navigate(`/buy-plan?plan=${planKey}`)}
            className="w-full py-3.5 rounded-xl font-bold text-white flex items-center justify-center gap-2 transition hover:scale-[1.01]"
            style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)", boxShadow: "0 10px 30px rgba(22,163,74,0.3)" }}
          >
            Continue to Payment <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Billing;
