import React from "react";
import { Link } from "react-router-dom";

const Privacy: React.FC = () => (
  <div className="min-h-screen bg-[#0f172a] text-white px-4 py-10 md:py-16">
    <div className="max-w-4xl mx-auto">
      <Link to="/dashboard" className="text-white/50 hover:text-white text-sm mb-6 inline-block transition-colors">
        ← Back to Dashboard
      </Link>
      
      <h1 className="text-3xl md:text-5xl font-extrabold mb-2 bg-gradient-to-r from-white to-white/50 bg-clip-text text-transparent">
        Privacy Policy
      </h1>
      <p className="text-white/40 mb-10 text-sm italic border-l-2 border-green-500 pl-3">
        Last updated: {new Date().toLocaleDateString()}
      </p>

      <div className="space-y-12 text-white/80 text-base leading-relaxed text-left">
        
        {/* Section 1: Intro */}
        <section>
          <h2 className="text-xl md:text-2xl font-bold text-white mb-3">1. Introduction</h2>
          <p>
            Welcome to **SecretGPV**. We prioritize your data privacy through "Privacy by Design." This policy explains how we handle your info on our secure vault platform. By using SecretGPV, you agree to these terms.
          </p>
        </section>

        {/* Section 2: Data Collection */}
        <section>
          <h2 className="text-xl md:text-2xl font-bold text-white mb-3">2. Data We Collect</h2>
          <ul className="list-none space-y-3">
            <li className="flex gap-2">
              <span className="text-green-500 font-bold">●</span>
              <span><strong>Identity:</strong> Google OAuth details (Email, Name, Profile Picture) for account management.</span>
            </li>
            <li className="flex gap-2">
              <span className="text-green-500 font-bold">●</span>
              <span><strong>Technical:</strong> Browser type and IP address to prevent "credit farming" and ensure fair use.</span>
            </li>
            <li className="flex gap-2">
              <span className="text-green-500 font-bold">●</span>
              <span><strong>Transactions:</strong> Payment proof (Screenshots/IDs) for manual verification.</span>
            </li>
          </ul>
        </section>

        {/* Section 3: New Payment Section (Replaced Paddle) */}
        <section className="p-5 md:p-6 bg-white/5 rounded-2xl border border-white/10 shadow-xl">
          <h2 className="text-xl md:text-2xl font-bold text-green-400 mb-4">3. Payments & Transaction Security</h2>
          <p className="mb-4">
            We do not use automated third-party billing. All payments are processed through secure manual channels:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="p-3 bg-white/5 rounded-xl border border-white/5">
              <p className="font-bold text-white mb-1">Easypaisa</p>
              <p className="text-xs text-white/50 font-medium uppercase tracking-wider">For Pakistani Users</p>
            </div>
            <div className="p-3 bg-white/5 rounded-xl border border-white/5">
              <p className="font-bold text-white mb-1">Crypto (USDT TRC20)</p>
              <p className="text-xs text-white/50 font-medium uppercase tracking-wider">International / Secure</p>
            </div>
            <div className="p-3 bg-white/5 rounded-xl border border-white/5">
              <p className="font-bold text-white mb-1">Bank Transfer</p>
              <p className="text-xs text-white/50 font-medium uppercase tracking-wider">Direct & Reliable</p>
            </div>
          </div>
          <p className="mt-4 text-sm text-white/60">
            <strong>Note:</strong> We never see your private keys or bank passwords. We only receive the payment confirmation data (Transaction ID/Screenshot) provided by you to grant credits.
          </p>
        </section>

        {/* Section 4: Storage */}
        <section>
          <h2 className="text-xl md:text-2xl font-bold text-white mb-3">4. Secure Storage</h2>
          <div className="grid grid-cols-1 gap-4 mt-4 text-sm">
            <div className="p-4 bg-white/5 rounded-xl border border-white/10">
              <p><strong>Cloudflare R2:</strong> Files are stored with AES-256 encryption.</p>
            </div>
            <div className="p-4 bg-white/5 rounded-xl border border-white/10">
              <p><strong>Firebase:</strong> Metadata is protected by strict server-side rules.</p>
            </div>
          </div>
        </section>

        {/* Section 5: Deletion */}
        <section>
          <h2 className="text-xl md:text-2xl font-bold text-white mb-3">5. Your Right to be Forgotten</h2>
          <p>
            SecretGPV is ephemeral. Once a vault expires or reaches its limit, media is **permanently purged** from our servers. For full account deletion, email us at <span className="text-green-400">secretgpv@gmail.com</span>.
          </p>
        </section>

        {/* Section 6: Contact */}
        <section className="pt-8 border-t border-white/10 text-center md:text-left">
          <h2 className="text-xl md:text-2xl font-bold text-white mb-3">6. Support</h2>
          <p className="text-white/60 mb-2">Have questions? Reach out to us:</p>
          <p className="text-green-400 font-mono text-lg">secretgpv@gmail.com</p>
          <p className="text-xs text-white/40 mt-6 font-medium"> Pakistan & United Kingdom.</p>
        </section>

      </div>
    </div>
  </div>
);

export default Privacy;

