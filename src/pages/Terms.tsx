import React from "react";
import { Link } from "react-router-dom";

const Terms: React.FC = () => (
  <div className="min-h-screen bg-[#0f172a] text-white px-4 py-10 md:py-16">
    <div className="max-w-4xl mx-auto">
      <Link to="/dashboard" className="text-white/50 hover:text-white text-sm mb-6 inline-block transition-colors">
        ← Back to Dashboard
      </Link>
      
      <h1 className="text-3xl md:text-5xl font-extrabold mb-2 bg-gradient-to-r from-white to-white/50 bg-clip-text text-transparent">
        Terms & Conditions
      </h1>
      <p className="text-white/40 mb-10 text-sm italic border-l-2 border-green-500 pl-3">
        Effective Date: May 1, 2026
      </p>

      <div className="space-y-12 text-white/80 text-base leading-relaxed text-left">
        
        {/* Section 1: Agreement */}
        <section>
          <h2 className="text-xl md:text-2xl font-bold text-white mb-3">1. Binding Agreement</h2>
          <p>
            By using **SecretGPV**, you agree to be legally bound by these terms. If you do not agree, please stop using the platform immediately. We reserve the right to update these terms at any time.
          </p>
        </section>

        {/* Section 2: Service Description */}
        <section>
          <h2 className="text-xl md:text-2xl font-bold text-white mb-3">2. Service Usage</h2>
          <p>
            SecretGPV provides a secure, private photo-sharing vault. Certain premium features require "Credits." These credits are digital assets and have no real-world monetary value outside the platform.
          </p>
        </section>

        {/* Section 3: Payments (Updated for Easypaisa, Crypto, Banks) */}
        <section className="p-5 md:p-6 bg-white/5 rounded-2xl border border-white/10 shadow-xl">
          <h2 className="text-xl md:text-2xl font-bold text-green-400 mb-4">3. Payments & Manual Billing</h2>
          <p className="mb-4">
            We process payments manually to ensure security and accessibility across different regions.
          </p>
          <ul className="list-none space-y-3 mb-4">
            <li className="flex items-start gap-2">
              <span className="text-green-500 mt-1">✔</span>
              <span><strong>Methods:</strong> We accept Easypaisa (Pakistan), USDT TRC20 (International), and Direct Bank Transfers.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-500 mt-1">✔</span>
              <span><strong>Verification:</strong> After payment, you must provide a Transaction ID or Screenshot. Credits are added after manual verification (usually within 1-12 hours).</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-green-500 mt-1">✔</span>
              <span><strong>No Auto-Renewal:</strong> All purchases are one-time. We do not support automatic recurring billing.</span>
            </li>
          </ul>
        </section>

        {/* Section 4: Refund Policy */}
        <section>
          <h2 className="text-xl md:text-2xl font-bold text-white mb-3">4. Refund Policy</h2>
          <p>
            Due to the nature of digital credits, **all sales are final.** Refunds are only considered if a technical error occurs where credits are not delivered after 24 hours of payment verification. Contact <span className="text-green-400">secretgpv@gmail.com</span> for disputes.
          </p>
        </section>

        {/* Section 5: Conduct */}
        <section>
          <h2 className="text-xl md:text-2xl font-bold text-white mb-3">5. Prohibited Content</h2>
          <p className="mb-4">Users are strictly forbidden from storing:</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-white/60">
            <div className="bg-white/5 p-2 px-4 rounded-lg">• Illegal or harmful media</div>
            <div className="bg-white/5 p-2 px-4 rounded-lg">• Non-consensual explicit content</div>
            <div className="bg-white/5 p-2 px-4 rounded-lg">• Malware or phishing links</div>
            <div className="bg-white/5 p-2 px-4 rounded-lg">• Automated bot traffic</div>
          </div>
        </section>

        {/* Section 6: Liability */}
        <section>
          <h2 className="text-xl md:text-2xl font-bold text-white mb-3">6. Limitation of Liability</h2>
          <p>
            SecretGPV is provided "as-is." We are not responsible for any data loss due to forgotten PINs, expired vaults, or unauthorized access caused by user negligence.
          </p>
        </section>

        {/* Section 7: Jurisdiction */}
        <section>
          <h2 className="text-xl md:text-2xl font-bold text-white mb-3">7. Governing Law</h2>
          <p>
            These terms are governed by the laws of **Pakistan**. Any disputes will be handled exclusively in the courts of **Operational in Pakistan & United Kingdom”**.
          </p>
        </section>

        {/* Section 8: Support */}
        <section className="pt-8 border-t border-white/10 text-center md:text-left">
          <h2 className="text-xl md:text-2xl font-bold text-white mb-3">8. Contact Us</h2>
          <p className="text-white/60 mb-2">For support or billing issues:</p>
          <p className="text-green-400 font-mono text-lg">secretgpv@gmail.com</p>
          <p className="text-xs text-white/40 mt-6 uppercase tracking-widest italic">© 2026 SecretGPV. Global Digital Service Provider.</p>
        </section>

      </div>
    </div>
  </div>
);

export default Terms;

