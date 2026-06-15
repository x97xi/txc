import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Shield, Lock, Eye, Zap, QrCode, Gift, HelpCircle, ChevronDown, ArrowRight } from "lucide-react";
import logoSrc from "@/assets/logo.png";
import Footer from "@/components/Footer";
import ScrollReveal from "@/components/ScrollReveal";
import LogoMarquee from "@/components/LogoMarquee";

const WILK_VIDEO_PATH = "/wilk.mp4";

/**
 * Lazy <video> — only mounts the actual <video> element once it enters
 * the viewport, then pauses/plays on visibility changes.
 */
const LazyVideo: React.FC<{
  src: string;
  className?: string;
  poster?: string;
}> = ({ src, className, poster }) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [mount, setMount] = useState(false);

  useEffect(() => {
    if (!wrapRef.current) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setMount(true);
            videoRef.current?.play().catch(() => {});
          } else {
            videoRef.current?.pause();
          }
        }
      },
      { rootMargin: "200px 0px", threshold: 0.01 }
    );
    io.observe(wrapRef.current);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrapRef} className={className}>
      {mount && (
        <video
          ref={videoRef}
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          poster={poster}
          className="w-full h-full object-cover"
        >
          <source src={src} type="video/mp4" />
        </video>
      )}
    </div>
  );
};

/**
 * Canvas Background component for 4K Cyber Security Neural Network Loop
 */
const NeuralNetworkBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resizeCanvas = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.scale(dpr, dpr);
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    const particleCount = 75;
    const connectionDistance = 140;
    const particles: any[] = [];
    const emeraldGreen = "rgba(16, 185, 129, ";

    class Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;

      constructor() {
        this.x = Math.random() * window.innerWidth;
        this.y = Math.random() * window.innerHeight;
        this.vx = (Math.random() - 0.5) * 0.3;
        this.vy = (Math.random() - 0.5) * 0.3;
        this.radius = Math.random() * 1.5 + 1;
      }

      update() {
        this.x += this.vx;
        this.y += this.vy;

        if (this.x < 0 || this.x > window.innerWidth) this.vx *= -1;
        if (this.y < 0 || this.y > window.innerHeight) this.vy *= -1;
      }

      draw() {
        if (!ctx) return;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = emeraldGreen + "0.4)";
        ctx.shadowBlur = 8;
        ctx.shadowColor = "rgba(16, 185, 129, 0.4)";
        ctx.fill();
      }
    }

    for (let i = 0; i < particleCount; i++) {
      particles.push(new Particle());
    }

    function drawLines() {
      if (!ctx) return;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const distance = Math.sqrt(dx * dx + dy * dy);

          if (distance < connectionDistance) {
            const opacity = (1 - distance / connectionDistance) * 0.12;
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = emeraldGreen + opacity + ")";
            ctx.lineWidth = 0.6;
            ctx.shadowBlur = 0;
            ctx.stroke();
          }
        }
      }
    }

    let animationFrameId: number;
    const animate = () => {
      if (!ctx || !canvas) return;
      ctx.fillStyle = "#05060d";
      ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

      particles.forEach((particle) => {
        particle.update();
        particle.draw();
      });

      drawLines();
      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener("resize", resizeCanvas);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return <canvas ref={canvasRef} className="fixed inset-0 z-0 pointer-events-none w-full h-full block" />;
};

/**
 * Resetting Premium Vault Animation Card on Scroll Viewport Enter
 */
const SecretGpvAnimationCard: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [animationKey, setAnimationKey] = useState(0);

  useEffect(() => {
    if (!containerRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            // Force re-mount to reset CSS animation states immediately on view
            setAnimationKey((prev) => prev + 1);
          }
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="card-wrapper" key={animationKey}>
      <div className="animation-card">
        <div className="card-glow"></div>

        <div className="card-particle" style={{ left: "10%", top: "100%", animationDelay: "0s" }}></div>
        <div className="card-particle" style={{ left: "20%", top: "100%", animationDelay: "0.6s" }}></div>
        <div className="card-particle" style={{ left: "35%", top: "100%", animationDelay: "1.2s" }}></div>
        <div className="card-particle" style={{ left: "55%", top: "100%", animationDelay: "1.8s" }}></div>
        <div className="card-particle" style={{ left: "75%", top: "100%", animationDelay: "2.4s" }}></div>
        <div className="card-particle" style={{ left: "90%", top: "100%", animationDelay: "3s" }}></div>

        <div className="photo-p p1-anim"><div className="photo-badge-p"></div></div>
        <div className="photo-p p2-anim"><div className="photo-badge-p"></div></div>
        <div className="photo-p p3-anim"><div className="photo-badge-p"></div></div>
        <div className="photo-p p4-anim"><div className="photo-badge-p"></div></div>

        <div className="lock-wrap-p lock-open-p lock-close-p">
          <div className="lock-top-p"></div>
          <div className="lock-body-p">
            <div className="keyhole-p"></div>
          </div>
        </div>

        <div className="reveal-container-p">
          <div className="logo-text-p">SecretGPV</div>
        </div>
      </div>
    </div>
  );
};

const Landing: React.FC = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const features = [
    { icon: Lock, title: "PIN-Protected Vaults", desc: "Every vault is sealed with a unique PIN — only those with the code can ever see what's inside." },
    { icon: Eye, title: "View Limits", desc: "Choose exactly how many times your vault can be opened. After that, it's gone forever." },
    { icon: Shield, title: "Self-Destruct", desc: "Vaults auto-incinerate after viewing. Zero residue, zero traces, zero second chances." },
    { icon: QrCode, title: "Branded QR Codes", desc: "Generate elegant, on-brand QR codes that make sharing feel polished, not technical." },
    { icon: Zap, title: "Edge-Speed Delivery", desc: "Powered by Cloudflare's global network — sub-100ms responses, anywhere on the planet." },
    { icon: Gift, title: "Referral Rewards", desc: "Invite friends and earn credits. Help spread the privacy revolution and get rewarded." },
  ];

  const faqs = [
    { q: "What is SecretGPV?", a: "SecretGPV is a private photo and message sharing platform built around QR + PIN security, expiry timers, and self-destruct logic for maximum privacy." },
    { q: "How do I create a vault?", a: "Sign in with Google, upload your photos, set a PIN, configure view limits and expiry, then share the QR code or vault link." },
    { q: "What is a SecretGPV QR code?", a: "A secure, branded QR that opens a private vault. The recipient must enter the correct PIN to unlock the photos." },
    { q: "Is SecretGPV secure?", a: "Yes — PIN protection, expiry timers, self-destruct logic, and zero-knowledge architecture. All files live on encrypted Cloudflare R2 storage." },
    { q: "Do you offer refunds?", a: "Yes, we offer refunds for technical issues. See our Refund Policy page for full details." },
  ];

  return (
    <div className="relative min-h-screen bg-[#05060d] text-white overflow-x-hidden">
      <NeuralNetworkBackground />
      
      <div
        className="fixed inset-0 z-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(1200px 600px at 50% -10%, rgba(34,197,94,0.15), transparent 60%), radial-gradient(900px 500px at 90% 30%, rgba(59,130,246,0.08), transparent 60%), radial-gradient(900px 500px at 10% 70%, rgba(147,51,234,0.06), transparent 60%)",
        }}
      />
      <div
        className="fixed inset-0 z-0 pointer-events-none opacity-[0.03] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='0.6'/></svg>\")",
        }}
      />

      {/* Embedded Styles with exact 6s auto-reset loop setup */}
      <style>{`
        .card-wrapper {
          width: 100%;
          max-width: 1280px;
          position: relative;
          aspect-ratio: 16 / 9;
          display: flex;
          justify-content: center;
          align-items: center;
        }
        .animation-card {
          width: 100%;
          height: 100%;
          position: absolute;
          overflow: hidden;
          border-radius: 24px;
          background: linear-gradient(145deg, #0f2d22 0%, #08130f 40%, #050907 100%);
          border: 2px solid rgba(0,255,153,.15);
          box-shadow: 0 0 50px rgba(0,255,153,.10), inset 0 0 40px rgba(255,255,255,.03);
          isolation: isolate;
        }
        .animation-card::before {
          content: "";
          position: absolute;
          top: -200px;
          left: -250px;
          width: 500px;
          height: 1200px;
          background: linear-gradient(to right, transparent, rgba(255,255,255,.08), transparent);
          transform: rotate(25deg);
          animation: card-shine 6s linear infinite;
        }
        .animation-card::after {
          content: "";
          position: absolute;
          inset: 0;
          background: radial-gradient(circle at top left, rgba(0,255,153,.12), transparent 30%), radial-gradient(circle at bottom right, rgba(0,255,153,.08), transparent 30%);
          pointer-events: none;
        }
        .card-glow {
          position: absolute;
          width: 60%;
          height: 100%;
          background: radial-gradient(circle, rgba(0,255,153,.18) 0%, transparent 70%);
          top: 50%;
          left: 50%;
          transform: translate(-50%,-50%);
          filter: blur(60px);
          z-index: -1;
        }
        .card-particle {
          position: absolute;
          width: 4px;
          height: 4px;
          border-radius: 50%;
          background: #00ff99;
          opacity: .4;
          animation: card-float 5s linear infinite;
        }
        
        /* 6s Infinite Loop Configurations for Internal Elements */
        .photo-p {
          position: absolute;
          width: 8.5%;
          aspect-ratio: 1 / 1;
          border-radius: 10px;
          background: #ffffff;
          padding: 5px 5px 18px 5px;
          opacity: 0;
          box-shadow: 0 12px 25px rgba(0,0,0,0.5), 0 0 15px rgba(0,255,153,0.15);
          overflow: hidden;
        }
        .photo-p::before {
          content: "";
          position: absolute;
          top: 5px;
          left: 5px;
          right: 5px;
          bottom: 18px;
          border-radius: 6px;
          background: radial-gradient(circle at 75% 30%, #ffcc00 12%, transparent 13%), linear-gradient(135deg, transparent 50%, #0f3d2a 50%) no-repeat 0% 100% / 120% 60%, linear-gradient(45deg, transparent 45%, #165238 45%) no-repeat 100% 100% / 100% 50%, linear-gradient(to bottom, #00ff99 0%, #061f14 100%);
        }
        .photo-p::after {
          content: "";
          position: absolute;
          inset: 5px 5px 18px 5px;
          border-radius: 6px;
          background: linear-gradient(135deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0) 60%);
          pointer-events: none;
        }
        .photo-badge-p {
          position: absolute;
          width: 12px;
          height: 12px;
          border-radius: 50%;
          background: #ffffff;
          border: 2px solid #00ff99;
          box-shadow: 0 0 6px #00ff99;
          bottom: 3px;
          right: 5px;
          z-index: 5;
        }
        
        .p1-anim { animation: showPhoto 6s infinite, flyToCenter 6s infinite, fallIntoLock1 6s infinite; }
        .p2-anim { animation: showPhoto2 6s infinite, flyToCenter_p2 6s infinite, fallIntoLock2 6s infinite; }
        .p3-anim { animation: showPhoto3 6s infinite, flyToCenter2 6s infinite, fallIntoLock3 6s infinite; }
        .p4-anim { animation: showPhoto4 6s infinite, flyToCenter2_p4 6s infinite, fallIntoLock4 6s infinite; }
        
        .lock-wrap-p {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%,-50%) scale(0);
          width: 14%;
          aspect-ratio: 180 / 220;
          animation: generateLock 6s infinite, moveLockLeft 6s cubic-bezier(0.77, 0, 0.175, 1) infinite;
        }
        .lock-top-p {
          width: 53%;
          height: 43%;
          border: 10px solid #00ff99;
          border-bottom: none;
          border-radius: 70px 70px 0 0;
          margin: auto;
          box-shadow: 0 0 25px rgba(0,255,153,.4);
        }
        .lock-body-p {
          width: 100%;
          height: 61%;
          background: #10241c;
          border: 4px solid #00ff99;
          border-radius: 16px;
          margin: auto;
          margin-top: -5%;
          position: relative;
          box-shadow: 0 0 30px rgba(0,255,153,.18), inset 0 0 20px rgba(0,255,153,.08);
        }
        .keyhole-p {
          width: 15%;
          aspect-ratio: 1 / 1;
          background: #00ff99;
          border-radius: 50%;
          position: absolute;
          left: 50%;
          top: 38%;
          transform: translateX(-50%);
        }
        .keyhole-p::after {
          content: "";
          position: absolute;
          width: 50%;
          height: 130%;
          background: #00ff99;
          left: 50%;
          top: 80%;
          transform: translateX(-50%);
          border-radius: 20px;
        }
        .lock-open-p .lock-top-p { animation: handleLockShackle 6s infinite; }

        .reveal-container-p {
          position: absolute;
          top: 50%;
          left: 39%;
          transform: translateY(-50%);
          width: 45%;
          height: 12%;
          overflow: hidden;
          display: flex;
          align-items: center;
          pointer-events: none;
          z-index: 25;
        }
        .logo-text-p {
          font-size: 5vw;
          font-weight: 900;
          color: #00ff99;
          white-space: nowrap;
          letter-spacing: 2px;
          text-shadow: 0 0 10px rgba(0,255,153,0.8), 0 0 30px rgba(0,255,153,0.4);
          transform: translateX(-100%);
          opacity: 0;
          animation: modernTextReveal 6s cubic-bezier(0.19, 1, 0.22, 1) infinite;
        }
        .reveal-container-p::after {
          content: "";
          position: absolute;
          left: 0;
          top: 10%;
          height: 80%;
          width: 4px;
          background: #fff;
          box-shadow: 0 0 15px #00ff99, 0 0 30px #00ff99;
          opacity: 0;
          transform: scaleY(0);
          animation: laserSlide 6s cubic-bezier(0.19, 1, 0.22, 1) infinite;
        }

        /* Time-Synchronized Keyframes inside 6s loop block */
        @keyframes showPhoto { 0% { top:18%; left:18%; opacity:0; transform:scale(.2) rotate(-20deg); } 5% { opacity:1; transform:scale(1) rotate(0deg); } 100% { opacity:0; } }
        @keyframes showPhoto2 { 0%, 2.5% { top:68%; left:22%; opacity:0; transform:scale(.2) rotate(-20deg); } 7.5% { opacity:1; transform:scale(1) rotate(0deg); } 100% { opacity:0; } }
        @keyframes showPhoto3 { 0%, 5% { top:20%; right:18%; opacity:0; transform:scale(.2) rotate(-20deg); } 10% { opacity:1; transform:scale(1) rotate(0deg); } 100% { opacity:0; } }
        @keyframes showPhoto4 { 0%, 7.5% { top:68%; right:20%; opacity:0; transform:scale(.2) rotate(-20deg); } 12.5% { opacity:1; transform:scale(1) rotate(0deg); } 100% { opacity:0; } }

        @keyframes flyToCenter { 0%, 8.3% { top:18%; left:18%; transform:scale(1) rotate(0deg); } 18.3% { top:38%; left:46%; transform:scale(.75) rotate(10deg); } 100% { opacity:0; } }
        @keyframes flyToCenter_p2 { 0%, 10.8% { top:68%; left:22%; transform:scale(1) rotate(0deg); } 20.8% { top:38%; left:46%; transform:scale(.75) rotate(10deg); } 100% { opacity:0; } }
        @keyframes flyToCenter2 { 0%, 13.3% { top:20%; right:18%; transform:scale(1) rotate(0deg); } 23.3% { top:38%; right:46%; transform:scale(.75) rotate(-10deg); } 100% { opacity:0; } }
        @keyframes flyToCenter2_p4 { 0%, 15.8% { top:68%; right:20%; transform:scale(1) rotate(0deg); } 25.8% { top:38%; right:46%; transform:scale(.75) rotate(-10deg); } 100% { opacity:0; } }

        @keyframes generateLock { 0%, 25% { transform: translate(-50%,-50%) scale(0) rotate(-20deg); opacity:0; } 35% { transform: translate(-50%,-50%) scale(1.1); opacity:1; } 41.6% { transform: translate(-50%,-50%) scale(1); opacity:1; } 100% { transform: translate(-50%,-50%) scale(1); opacity:1; } }
        
        @keyframes handleLockShackle { 0%, 40% { transform:rotate(0deg); transform-origin:left bottom; } 50%, 63.3% { transform:rotate(-35deg); transform-origin:left bottom; } 70%, 100% { transform:rotate(0deg); transform-origin:left bottom; } }
        
        @keyframes fallIntoLock1 { 0%, 46.6% { top:38%; left:46%; transform:scale(.75) rotate(10deg); opacity:1; } 56.6%, 100% { top:48%; left:47%; transform: scale(.1) rotate(360deg); opacity:0; } }
        @keyframes fallIntoLock2 { 0%, 48.3% { top:38%; left:46%; transform:scale(.75) rotate(10deg); opacity:1; } 58.3%, 100% { top:48%; left:47%; transform: scale(.1) rotate(360deg); opacity:0; } }
        @keyframes fallIntoLock3 { 0%, 50% { top:38%; right:46%; transform:scale(.75) rotate(-10deg); opacity:1; } 60%, 100% { top:48%; left:47%; transform: scale(.1) rotate(360deg); opacity:0; } }
        @keyframes fallIntoLock4 { 0%, 51.6% { top:38%; right:46%; transform:scale(.75) rotate(-10deg); opacity:1; } 61.6%, 100% { top:48%; left:47%; transform: scale(.1) rotate(360deg); opacity:0; } }

        @keyframes moveLockLeft { 0%, 73.3% { left:50%; } 85%, 97% { left:32%; } 100% { left:50%; } }

        @keyframes modernTextReveal { 0%, 83.3% { opacity: 0; transform: translateX(-100%); letter-spacing: 12px; } 88.3%, 97% { opacity: 1; transform: translateX(20px); letter-spacing: 2px; } 100% { opacity: 0; transform: translateX(-100%); } }
        @keyframes laserSlide { 0%, 83.3% { transform: scaleY(0) translateX(0); opacity: 0; } 85%, 86.6% { transform: scaleY(1) translateX(0); opacity: 1; } 95% { transform: scaleY(1) translateX(32vw); opacity: 1; } 97%, 100% { transform: scaleY(0) translateX(32vw); opacity: 0; } }

        @keyframes card-shine { 0% { transform: translateX(-400px) rotate(25deg); } 100% { transform: translateX(1800px) rotate(25deg); } }
        @keyframes card-float { from { transform:translateY(0); } to { transform:translateY(-120vh); } }
      `}</style>

      <div className="relative z-10">
        {/* ============ NAV ============ */}
        <nav className="sticky top-0 z-40 backdrop-blur-xl bg-black/40 border-b border-white/[0.06]">
          <div className="flex items-center justify-between px-6 py-3.5 max-w-7xl mx-auto">
            <Link to="/" className="flex items-center gap-2">
              <img src={logoSrc} alt="SecretGPV logo" className="w-9 h-9" />
              <span className="text-lg font-bold tracking-tight">
                Secret<span className="text-green-400">GPV</span>
              </span>
            </Link>
            <div className="hidden md:flex items-center gap-7 text-sm text-white/70">
              <a href="#features" className="hover:text-white transition">Features</a>
              <Link to="/pricing" className="hover:text-white transition">Pricing</Link>
              <Link to="/privacy" className="hover:text-white transition">Privacy</Link>
              <Link to="/terms" className="hover:text-white transition">Terms</Link>
              <Link to="/refunds" className="hover:text-white transition">Refunds</Link>
              <Link to="/contact" className="hover:text-white transition">Contact</Link>
              <Link to="/about" className="hover:text-white transition">About</Link>
            </div>
            <Link
              to="/auth"
              className="px-4 py-2 rounded-xl text-sm font-semibold text-white transition hover:brightness-110"
              style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)" }}
            >
              Get Started
            </Link>
          </div>
        </nav>

        {/* ============ HERO ============ */}
        <section className="relative flex flex-col items-center text-center pt-24 pb-20 px-6 max-w-5xl mx-auto">
          <ScrollReveal>
            <div className="mb-5 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium text-green-300 bg-green-500/10 border border-green-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
              End-to-End Privacy
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.1}>
            <h1 className="text-5xl md:text-7xl font-extrabold leading-[1.05] mb-6 tracking-tight">
              Your Photos. Your Rules.
              <br />
              <span
                className="bg-clip-text text-transparent"
                style={{ backgroundImage: "linear-gradient(135deg,#86efac,#22c55e,#16a34a)" }}
              >
                Absolutely Private.
              </span>
            </h1>
          </ScrollReveal>

          <ScrollReveal delay={0.2}>
            <p className="text-base md:text-lg text-white/65 max-w-2xl mb-10 leading-relaxed">
              SecretGPV is the most secure way to share private photos.
              PIN-protected vaults, self-destructing links, view limits, and zero-knowledge architecture.
            </p>
          </ScrollReveal>

          <ScrollReveal delay={0.3}>
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <Link
                to="/auth"
                className="group inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl text-base font-bold text-white transition-all hover:scale-[1.03] active:scale-95"
                style={{
                  background: "linear-gradient(135deg, #22c55e, #16a34a)",
                  boxShadow: "0 10px 40px rgba(22,163,74,0.35)",
                }}
              >
                Get Started — It's Free
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
              </Link>
              <a
                href="#features"
                className="px-6 py-3.5 rounded-2xl text-sm font-semibold text-white/80 hover:text-white border border-white/15 hover:border-white/30 hover:bg-white/5 transition"
              >
                See how it works
              </a>
            </div>
          </ScrollReveal>

          {/* Trust strip */}
          <ScrollReveal delay={0.4}>
            <div className="mt-12 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-[11px] uppercase tracking-widest text-white/40">
              <span>🔒 Zer-Knowledge</span>
              <span>⚡ Edge-Powered</span>
              <span>🛡️ AES-256</span>
              <span>🌍 Global CDN</span>
            </div>
          </ScrollReveal>
        </section>

        {/* ============ NEW POSITION: REPLACED TOP LOCK VIDEO WITH PREMIUM RESETTABLE LOCK ANIMATION ============ */}
        <section
          className="flex justify-center py-8 px-6 max-w-5xl mx-auto w-full"
          style={{ contentVisibility: "auto", containIntrinsicSize: "auto 450px" }}
        >
          <SecretGpvAnimationCard />
        </section>

        {/* ============ LOGO MARQUEE ============ */}
        <LogoMarquee />

        {/* ============ WHAT IS SECRETGPV ============ */}
        <section
          className="py-16 px-6"
          style={{ contentVisibility: "auto", containIntrinsicSize: "auto 600px" }}
        >
          <ScrollReveal>
            <div className="max-w-4xl mx-auto p-8 md:p-10 rounded-3xl bg-white/[0.03] border border-white/[0.07]">
              <h2 className="text-3xl md:text-4xl font-bold text-center mb-5 tracking-tight">
                What is <span className="text-green-400">SecretGPV</span>?
              </h2>
              <p className="text-white/65 text-center leading-relaxed max-w-3xl mx-auto text-[15px] md:text-base">
                SecretGPV is a secure private photo sharing platform that lets you create encrypted photo vaults.
                Share via QR codes with PIN protection, set expiry timers and view limits — full control over your
                content from the moment you create it to the moment it self-destructs.
              </p>
            </div>
          </ScrollReveal>
        </section>

        {/* ============ FEATURES ============ */}
        <section
          id="features"
          className="py-20 px-6 max-w-6xl mx-auto"
          style={{ contentVisibility: "auto", containIntrinsicSize: "auto 900px" }}
        >
          <ScrollReveal>
            <div className="text-center mb-14">
              <span className="text-xs uppercase tracking-[0.25em] text-green-400/80 font-semibold">Features</span>
              <h2 className="text-3xl md:text-5xl font-bold mt-3 tracking-tight">
                Why <span className="text-green-400">SecretGPV</span>?
              </h2>
              <p className="text-white/55 mt-4 max-w-xl mx-auto">
                Six pillars of privacy, designed to give you total control.
              </p>
            </div>
          </ScrollReveal>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((f, i) => {
              const Icon = f.icon;
              return (
                <ScrollReveal key={i} delay={i * 0.05}>
                  <div className="group relative p-7 rounded-2xl bg-white/[0.03] border border-white/[0.07] hover:border-green-500/30 transition-all duration-300 h-full overflow-hidden">
                    <div
                      className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                      style={{
                        background:
                          "radial-gradient(400px circle at 50% 0%, rgba(34,197,94,0.08), transparent 70%)",
                      }}
                    />
                    <div className="relative">
                      <div className="w-11 h-11 rounded-xl flex items-center justify-center mb-5 bg-green-500/10 border border-green-500/20">
                        <Icon className="w-5 h-5 text-green-400" />
                      </div>
                      <h3 className="text-lg font-semibold mb-2 tracking-tight">{f.title}</h3>
                      <p className="text-white/55 text-sm leading-relaxed">{f.desc}</p>
                    </div>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </section>

        {/* ============ FAQ ============ */}
        <section
          className="py-20 px-6 max-w-3xl mx-auto"
          style={{ contentVisibility: "auto", containIntrinsicSize: "auto 700px" }}
        >
          <ScrollReveal>
            <div className="text-center mb-12">
              <span className="text-xs uppercase tracking-[0.25em] text-green-400/80 font-semibold">FAQ</span>
              <h2 className="text-3xl md:text-5xl font-bold mt-3 tracking-tight">
                Frequently Asked <span className="text-green-400">Questions</span>
              </h2>
            </div>
          </ScrollReveal>

          <div className="space-y-3">
            {faqs.map((faq, i) => {
              const open = openFaq === i;
              return (
                <ScrollReveal key={i} delay={i * 0.05}>
                  <div className="rounded-2xl bg-white/[0.03] border border-white/[0.07] hover:border-white/15 transition overflow-hidden">
                    <button
                      onClick={() => setOpenFaq(open ? null : i)}
                      className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left"
                    >
                      <span className="flex items-center gap-2.5 font-medium text-sm">
                        <HelpCircle className="w-4 h-4 text-green-400 flex-shrink-0" />
                        {faq.q}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-white/40 flex-shrink-0 transition-transform duration-300 ${
                          open ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    <div
                      className="grid transition-[grid-template-rows] duration-300 ease-out"
                      style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
                    >
                      <div className="overflow-hidden">
                        <p className="px-5 pb-4 text-white/55 text-sm leading-relaxed">{faq.a}</p>
                      </div>
                    </div>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </section>

        {/* ============ WILK VIDEO RESTORED AT ITS ORIGINAL PLACE ============ */}
        <section
          className="flex justify-center py-10 px-6"
          style={{ contentVisibility: "auto", containIntrinsicSize: "320px 200px" }}
        >
          <LazyVideo src={WILK_VIDEO_PATH} className="w-[320px] h-[200px] overflow-hidden mix-blend-screen" />
        </section>

        {/* ============ CTA ============ */}
        <section className="py-20 px-6">
          <ScrollReveal>
            <div
              className="max-w-4xl mx-auto p-10 md:p-14 rounded-3xl text-center relative overflow-hidden"
              style={{
                background:
                  "linear-gradient(135deg, rgba(34,197,94,0.12), rgba(22,163,74,0.06))",
                border: "1px solid rgba(34,197,94,0.25)",
              }}
            >
              <h3 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
                Ready to take back your privacy?
              </h3>
              <p className="text-white/65 mb-8 max-w-xl mx-auto">
                Join thousands using SecretGPV to share photos on their own terms.
              </p>
              <Link
                to="/auth"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl text-base font-bold text-white transition-all hover:scale-[1.03] active:scale-95"
                style={{
                  background: "linear-gradient(135deg, #22c55e, #16a34a)",
                  boxShadow: "0 10px 40px rgba(22,163,74,0.4)",
                }}
              >
                Create your first vault — Free
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </ScrollReveal>
        </section>

        {/* Trust */}
        <section className="py-12 px-6 text-center border-t border-white/[0.06]">
          <p className="text-white/35 text-xs uppercase tracking-[0.25em] font-semibold">
            Trusted by privacy-conscious users worldwide
          </p>
        </section>

        <Footer />
      </div>

      {/* Hidden SEO content */}
      <section id="how-it-works" className="sr-only">
        <h2>How to Create a Vault</h2>
        <p>Login with Tahir, click Create Vault, upload private photos, set a PIN, set expiry, generate QR.</p>
      </section>
    </div>
  );
};

export default Landing;
