import React from "react";
import { Link } from "react-router-dom";

const Refunds: React.FC = () => (
  <div className="min-h-screen bg-[#0f172a] text-white px-4 py-10 md:py-16">
    <div className="max-w-4xl mx-auto">
      <Link to="/dashboard" className="text-white/50 hover:text-white text-sm mb-6 inline-block transition-colors">
        ← Back to Dashboard
      </Link>
      
      <h1 className="text-3xl md:text-5xl font-extrabold mb-2 bg-gradient-to-r from-white to-white/50 bg-clip-text text-transparent">
        Refund Policy
      </h1>
      <p className="text-white/40 mb-10 text-sm italic border-l-2 border-green-500 pl-3">
        Last updated: {new Date().toLocaleDateString()}
      </p>

      <div className="space-y-12 text-white/80 text-base leading-relaxed text-left">
        
        {/* Section 1: Digital Goods */}
        <section>
          <h2 className="text-xl md:text-2xl font-bold text-white mb-3">1. Digital Assets Policy</h2>
          <p>
            SecretGPV provides digital credits and secure vault services. Once credits are added to your account, they are considered "consumed" or delivered. Because these are non-tangible digital goods, we generally **do not offer refunds** once the transaction is verified.
          </p>
        </section>

        {/* Section 2: Manual Payment Verification */}
        <section className="p-5 md:p-6 bg-white/5 rounded-2xl border border-white/10 shadow-xl">
          <h2 className="text-xl md:text-2xl font-bold text-green-400 mb-4">2. Payment Verification</h2>
          <p className="mb-4 text-sm md:text-base">
            Since we use manual payment methods (**Easypaisa, Crypto USDT, and Bank Transfers**), the following rules apply:
          </p>
          <ul className="list-none space-y-3">
            <li className="flex items-start gap-3">
              <span className="text-green-500 mt-1">●</span>
              <span>Credits are added only after you provide a valid Transaction ID or Screenshot.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-green-500 mt-1">●</span>
              <span>Manual verification can take anywhere from **1 to 12 hours**.</span>
            </li>
          </ul>
        </section>

        {/* Section 3: Non-Refundable Scenarios */}
        <section>
          <h2 className="text-xl md:text-2xl font-bold text-white mb-3">3. Non-Refundable Cases</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4 text-sm">
            <div className="bg-white/5 p-4 rounded-xl border border-white/5">
              <p className="font-bold mb-1">Change of Mind</p>
              <p className="text-white/50">Deciding you no longer want the credits after purchase.</p>
            </div>
            <div className="bg-white/5 p-4 rounded-xl border border-white/5">
              <p className="font-bold mb-1">Vault Expiry</p>
              <p className="text-white/50">Loss of data due to forgotten PINs or auto-deletion settings.</p>
            </div>
            <div className="bg-white/5 p-4 rounded-xl border border-white/5">
              <p className="font-bold mb-1">Policy Violation</p>
              <p className="text-white/50">Accounts banned for uploading prohibited/illegal content.</p>
            </div>
            <div className="bg-white/5 p-4 rounded-xl border border-white/5">
              <p className="font-bold mb-1">Partial Usage</p>
              <p className="text-white/50">If you have already used some credits from the pack.</p>
            </div>
          </div>
        </section>

        {/* Section 4: Refundable Exceptions */}
        <section>
          <h2 className="text-xl md:text-2xl font-bold text-white mb-3">4. Refundable Exceptions</h2>
          <p>You may request a refund or credit fix only if:</p>
          <ul className="list-disc pl-5 mt-3 space-y-2 text-white/70">
            <li>You were charged twice for the same transaction.</li>
            <li>Credits were not added within 24 hours of payment verification.</li>
            <li>A technical server error prevented the "Vault" creation process entirely.</li>
          </ul>
        </section>

        {/* Section 5: How to Request */}
        <section>
          <h2 className="text-xl md:text-2xl font-bold text-white mb-3">5. How to Initiate a Request</h2>
          <p className="mb-4">
            Refund requests must be made within **24 hours** of the transaction.
          </p>
          <div className="bg-green-500/10 border border-green-500/20 p-5 rounded-2xl">
            <p className="text-sm mb-2 font-medium">Email us at <span className="text-green-400 underline">secretgpv@gmail.com</span> with:</p>
            <ul className="text-sm space-y-1 text-white/80 list-decimal pl-4">
              <li>Your registered Google Email</li>
              <li>Transaction ID / Payment Screenshot</li>
              <li>Reason for refund</li>
            </ul>
          </div>
        </section>

        {/* Section 6: Support */}
        <section className="pt-8 border-t border-white/10 text-center md:text-left">
          <h2 className="text-xl md:text-2xl font-bold text-white mb-3">6. Billing Support</h2>
          <p className="text-white/60 mb-2 font-medium italic">Managed by SecretGPV Administration</p>
          <p className="text-green-400 font-mono text-lg">secretgpv@gmail.com</p>
          <p className="text-xs text-white/30 mt-6 tracking-widest uppercase">Pakistan & United Kingdom</p>
        </section>

      </div>
    </div>
  </div>
);

export default Refunds;

