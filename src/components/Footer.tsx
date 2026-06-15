import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Linkedin, Youtube, Globe, ArrowUp, MapPin } from "lucide-react";

const TikTokIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5.8 20.1a6.34 6.34 0 0 0 10.86-4.43V8.83a8.16 8.16 0 0 0 4.77 1.52V6.9a4.85 4.85 0 0 1-1.84-.21z" />
  </svg>
);

const Footer: React.FC = () => {
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 400);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const socials = [
    { href: "https://www.linkedin.com/in/secretgpv", label: "LinkedIn", Icon: Linkedin, color: "hover:text-[#0a66c2]", glow: "hover:shadow-[0_0_24px_rgba(10,102,194,0.45)]" },
    { href: "https://www.youtube.com/@SecretGPV", label: "YouTube", Icon: Youtube, color: "hover:text-[#ff0033]", glow: "hover:shadow-[0_0_24px_rgba(255,0,51,0.45)]" },
    { href: "https://vm.tiktok.com/ZS9NqRc23EpjB-hwYN7/", label: "TikTok", Icon: TikTokIcon, color: "hover:text-white", glow: "hover:shadow-[0_0_24px_rgba(255,255,255,0.35)]" },
  ];

  return (
    <footer className="relative mt-16">
      {/* Subtle divider line */}
      <div className="h-px w-full bg-gradient-to-r from-transparent via-white/15 to-transparent" />

      <div className="relative bg-gradient-to-b from-[#0b1224] to-[#070b16] text-white">
        <div className="absolute inset-0 pointer-events-none opacity-60">
          <div className="absolute -top-24 left-1/4 w-72 h-72 rounded-full bg-emerald-500/10 blur-[100px]" />
          <div className="absolute -bottom-24 right-1/4 w-72 h-72 rounded-full bg-blue-500/10 blur-[100px]" />
        </div>

        <div className="relative max-w-6xl mx-auto px-6 py-12 grid gap-10 md:grid-cols-3">
          {/* Brand & Address */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xl font-extrabold tracking-tight">
                Secret<span className="text-green-500">GPV</span>
              </span>
            </div>
            <p className="text-sm text-white/55 leading-relaxed max-w-xs mb-4">
              Secure. Private. Powerful Vault System. Built for privacy-conscious users worldwide.
            </p>
            <div className="flex flex-col gap-2 text-xs text-white/40">
              <span className="flex items-center gap-1.5"><MapPin className="w-3 h-3" /> Pakistan & United Kingdom</span>
              <a
                href="https://secretgpv.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-emerald-300/90 hover:text-emerald-200 transition"
              >
                <Globe className="w-3.5 h-3.5" /> secretgpv.vercel.app
              </a>
            </div>
          </div>

          {/* Quick Links - Updated for Paddle Approval */}
          <div>
            <h4 className="text-xs uppercase tracking-widest text-white/40 mb-4">Legal & Support</h4>
            <div className="grid grid-cols-2 gap-y-3 text-sm">
              <Link to="/pricing" className="text-white/70 hover:text-white transition">Pricing</Link>
              <Link to="/contact" className="text-white/70 hover:text-white transition">Contact</Link>
              <Link to="/privacy" className="text-white/70 hover:text-white transition">Privacy Policy</Link>
              <Link to="/terms" className="text-white/70 hover:text-white transition">Terms of Service</Link>
              <Link to="/refunds" className="text-white/70 hover:text-white transition font-medium text-emerald-400">Refund Policy</Link>
              <Link to="/about" className="text-white/70 hover:text-white transition">About Us</Link>
              <Link to="/tutorials" className="text-white/70 hover:text-white transition">Help Center</Link>
            </div>
          </div>

          {/* Socials */}
          <div>
            <h4 className="text-xs uppercase tracking-widest text-white/40 mb-4">Follow Us</h4>
            <div className="flex gap-3">
              {socials.map(({ href, label, Icon, color, glow }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className={`group relative w-11 h-11 rounded-2xl bg-white/5 border border-white/10 backdrop-blur flex items-center justify-center text-white/70 transition-all duration-300 hover:scale-110 hover:border-white/30 ${color} ${glow}`}
                >
                  <Icon className="w-5 h-5 transition-transform group-hover:scale-110" />
                </a>
              ))}
            </div>
            <div className="mt-6 p-3 rounded-lg bg-white/5 border border-white/10">
              <p className="text-[10px] text-white/40 leading-relaxed">
                <strong className="text-white/60">Merchant of Record:</strong> Our order process is conducted by Banks & Easypasa 
              </p>
            </div>
          </div>
        </div>

        <div className="relative border-t border-white/5">
          <div className="max-w-6xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/40">
            <div className="flex flex-col sm:items-start items-center gap-1">
              <p>© 2026 SecretGPV. All rights reserved.</p>
              <p className="text-[10px] opacity-70 italic">Operated by SecretGPV AI Solutions</p>
            </div>
            <p className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Secure Payment Gateway by Crypto & Bank 🏦 
            </p>
          </div>
        </div>
      </div>

      {/* Back to top */}
      {showTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Back to top"
          className="fixed bottom-6 right-6 z-50 w-11 h-11 rounded-full bg-emerald-500 text-white shadow-[0_10px_30px_rgba(16,185,129,0.5)] hover:scale-110 transition flex items-center justify-center"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}
    </footer>
  );
};

export default Footer;
              
