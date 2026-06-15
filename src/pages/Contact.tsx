import React from "react";
import { Link } from "react-router-dom";

const Contact: React.FC = () => (
  <div className="min-h-screen bg-[#0f172a] text-white px-4 py-10 md:py-16">
    <div className="max-w-4xl mx-auto">
      
      {/* Back Link */}
      <Link to="/dashboard" className="text-white/40 hover:text-green-400 text-sm mb-8 inline-flex items-center gap-2 transition-colors">
        <span>←</span> Back to Dashboard
      </Link>
      
      <h1 className="text-3xl md:text-5xl font-extrabold mb-3 bg-gradient-to-r from-white to-white/50 bg-clip-text text-transparent">
        Contact Us
      </h1>
      <p className="text-white/50 mb-12 text-sm md:text-base">
        Have questions or facing technical issues? Our team is here to assist you.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Left Side: Support Details */}
        <div className="space-y-10 text-white/80">
          <section>
            <h2 className="text-xl font-bold text-white mb-3">Customer Support</h2>
            <p className="leading-relaxed text-sm md:text-base text-white/60">
              Humari support team technical maslo, billing inquiries, aur account management mein aapki madad ke liye available hai. Hum 24 ghantay ke andar jawab dene ki koshish karte hain.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-white mb-4 italic">Direct Support</h2>
            {/* Animated Contact Button */}
            <a 
              href="mailto:secretgpv@gmail.com" 
              className="relative inline-flex items-center gap-3 px-8 py-4 bg-green-600 hover:bg-green-500 text-white font-bold rounded-2xl transition-all duration-300 hover:shadow-[0_0_30px_rgba(34,197,94,0.3)] group active:scale-95"
            >
              <span className="text-xl group-hover:rotate-12 transition-transform">📧</span>
              <span>Contact Now</span>
              {/* Optional Pulse Effect */}
              <span className="absolute -top-1 -right-1 flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
              </span>
            </a>
            <p className="mt-4 text-xs text-white/40 font-mono italic">Clicking will open your email client</p>
          </section>
        </div>

        {/* Right Side: Payment & Links */}
        <div className="bg-white/5 p-6 md:p-8 rounded-3xl border border-white/10 space-y-8">
          <section>
            <h3 className="text-lg font-semibold text-white mb-3">Payment Support</h3>
            <p className="text-sm text-white/50 leading-relaxed">
              Agar aapne **Easypaisa, Crypto, ya Bank Transfer** ke zariye payment ki hai aur credits nahi mile, toh transaction screenshot ke saath contact karen.
            </p>
          </section>

          <section>
            <h3 className="text-lg font-semibold text-white mb-2 underline decoration-green-500/50">Location</h3>
            <p className="text-sm text-white/50">
              SecretGPV Operations<br />
              Pakistan & United Kingdom 
            </p>
          </section>

          <div className="pt-6 border-t border-white/10">
            <h3 className="text-xs font-bold text-white uppercase tracking-[0.2em] mb-4">Quick Links</h3>
            <div className="flex flex-wrap gap-4 text-xs">
              <Link to="/privacy" className="px-3 py-1 bg-white/5 rounded-full hover:text-green-400 transition-colors">Privacy</Link>
              <Link to="/terms" className="px-3 py-1 bg-white/5 rounded-full hover:text-green-400 transition-colors">Terms</Link>
              <Link to="/refunds" className="px-3 py-1 bg-white/5 rounded-full hover:text-green-400 transition-colors">Refunds</Link>
            </div>
          </div>
        </div>

      </div>

      {/* Bottom Security Note */}
      <div className="mt-16 p-8 rounded-2xl bg-gradient-to-b from-transparent to-white/5 text-center text-white/30 text-xs md:text-sm italic">
        "Security is a standard, not a feature. We never store your PINs or personal media logs."
      </div>
    </div>
  </div>
);

export default Contact;
