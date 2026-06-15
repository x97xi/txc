import React from "react";
import { Link } from "react-router-dom";
import logoSrc from "@/assets/logo.png";

const About: React.FC = () => (
  <div className="min-h-screen bg-[#0f172a] text-white px-4 py-10 md:py-16">
    <div className="max-w-3xl mx-auto text-center">
      
      {/* Back Button with Hover Animation */}
      <Link 
        to="/dashboard" 
        className="text-white/40 hover:text-green-400 text-sm transition-all duration-300 inline-flex items-center gap-2 mb-8"
      >
        <span className="text-lg">←</span> Back to Dashboard
      </Link>

      {/* Animated Logo */}
      <div className="relative group w-24 h-24 mx-auto mb-6">
        <div className="absolute inset-0 bg-green-500/20 blur-2xl rounded-full group-hover:bg-green-500/40 transition-all duration-500"></div>
        <img 
          src={logoSrc} 
          alt="SecretGPV Logo" 
          className="relative w-24 h-24 mx-auto transform group-hover:scale-110 transition-transform duration-500 drop-shadow-2xl" 
        />
      </div>

      <h1 className="text-3xl md:text-5xl font-extrabold mb-4 bg-gradient-to-b from-white to-white/60 bg-clip-text text-transparent tracking-tight">
        About Secret<span className="text-green-500">GPV</span>
      </h1>
      
      <p className="text-white/60 leading-relaxed mb-12 text-sm md:text-base px-2">
        SecretGPV is a privacy-first photo sharing platform built for people who value their digital privacy.
        In an era where everything is tracked, we give you total control over who sees your photos, 
        when, and for how long.
      </p>

      {/* Feature Cards - Responsive Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left mb-12">
        <div className="p-6 rounded-2xl bg-white/5 border border-white/10 hover:border-green-500/30 hover:bg-white/[0.07] transition-all duration-300 group">
          <h3 className="font-bold mb-2 flex items-center gap-2">
            <span className="group-hover:scale-125 transition-transform duration-300">🔒</span> Zero Knowledge
          </h3>
          <p className="text-xs md:text-sm text-white/50 leading-relaxed">We can't see your photos. Access is strictly controlled via secure PIN verification.</p>
        </div>

        <div className="p-6 rounded-2xl bg-white/5 border border-white/10 hover:border-green-500/30 hover:bg-white/[0.07] transition-all duration-300 group">
          <h3 className="font-bold mb-2 flex items-center gap-2">
            <span className="group-hover:scale-125 transition-transform duration-300">⚡</span> Edge-Powered
          </h3>
          <p className="text-xs md:text-sm text-white/50 leading-relaxed">Deployed on Cloudflare’s global network for ultra-fast uploads and global reach.</p>
        </div>

        <div className="p-6 rounded-2xl bg-white/5 border border-white/10 hover:border-green-500/30 hover:bg-white/[0.07] transition-all duration-300 group">
          <h3 className="font-bold mb-2 flex items-center gap-2">
            <span className="group-hover:scale-125 transition-transform duration-300">💣</span> Self-Destruct
          </h3>
          <p className="text-xs md:text-sm text-white/50 leading-relaxed">Once a vault expires or hits its view limit, the data is purged forever. No residuals.</p>
        </div>
      </div>

      {/* Animated Contact Button */}
      <div className="mt-8">
        <p className="text-white/40 text-xs uppercase tracking-widest mb-4">Have questions?</p>
        <a 
          href="mailto:secretgpv@gmail.com" 
          className="inline-flex items-center gap-3 px-8 py-3 bg-green-600 hover:bg-green-500 text-white font-bold rounded-full transition-all duration-300 hover:shadow-[0_0_25px_rgba(34,197,94,0.4)] hover:-translate-y-1 active:scale-95"
        >
          <span className="text-lg">📧</span>
          Contact Support
        </a>
        <p className="mt-4 text-xs text-white/30">Email: secretgpv@gmail.com</p>
      </div>

    </div>
  </div>
);

export default About;

