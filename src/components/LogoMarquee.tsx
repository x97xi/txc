import React from "react";

/**
 * Premium infinite logo marquee — luxury dark glassmorphism.
 * Custom entry added for "SecretGPV" with matching monochrome styling.
 */

type Logo = { slug: string; name: string; customUrl?: string };

const LOGOS: Logo[] = [
  // --- AAPKA CUSTOM LOGO (Monochrome matched) ---
  { 
    slug: "secretgpv", 
    name: "SecretGPV", 
    customUrl: "/logo.png" // Apne public folder ka path ya online URL yahan dalein
  },
  // -----------------------------------------------
  { slug: "instagram", name: "Instagram" },
  { slug: "tiktok", name: "TikTok" },
  { slug: "youtube", name: "YouTube" },
  { slug: "netflix", name: "Netflix" },
  { slug: "spotify", name: "Spotify" },
  { slug: "discord", name: "Discord" },
  { slug: "snapchat", name: "Snapchat" },
  { slug: "pinterest", name: "Pinterest" },
  { slug: "telegram", name: "Telegram" },
  { slug: "whatsapp", name: "WhatsApp" },
  { slug: "playstation", name: "PlayStation" },
  { slug: "xbox", name: "Xbox" },
  { slug: "airbnb", name: "Airbnb" },
  { slug: "uber", name: "Uber" },
  { slug: "paypal", name: "PayPal" },
  { slug: "binance", name: "Binance" },
  { slug: "reddit", name: "Reddit" },
  { slug: "twitch", name: "Twitch" },
  { slug: "messenger", name: "Messenger" },
  { slug: "gmail", name: "Gmail" },
  { slug: "googlechrome", name: "Chrome" },
  { slug: "googledrive", name: "Google Drive" },
  { slug: "dropbox", name: "Dropbox" },
  { slug: "canva", name: "Canva" },
  { slug: "figma", name: "Figma" },
  { slug: "adobe", name: "Adobe" },
  { slug: "apple", name: "Apple" },
  { slug: "samsung", name: "Samsung" },
  { slug: "nike", name: "Nike" },
  { slug: "pepsi", name: "Pepsi" },
  { slug: "cocacola", name: "Coca-Cola" },
  { slug: "mcdonalds", name: "McDonald's" },
  { slug: "kfc", name: "KFC" },
  { slug: "starbucks", name: "Starbucks" },
];

const iconUrl = (logo: Logo) =>
  logo.customUrl ? logo.customUrl : `https://cdn.jsdelivr.net/npm/simple-icons@11/icons/${logo.slug}.svg`;

const LogoItem: React.FC<{ logo: Logo }> = ({ logo }) => (
  <div
    className="group shrink-0 mx-5 md:mx-7 flex items-center justify-center h-14 w-14 md:h-16 md:w-16 rounded-2xl bg-white/[0.03] border border-white/[0.06] backdrop-blur-md transition-all duration-300 hover:bg-white/[0.08] hover:border-green-400/30 hover:scale-110"
    style={{ willChange: "transform" }}
    title={logo.name}
  >
    <img
      src={iconUrl(logo)}
      alt={`${logo.name} logo`}
      loading="lazy"
      className="h-7 w-7 md:h-8 md:w-8 transition-all duration-300 group-hover:drop-shadow-[0_0_10px_rgba(34,197,94,0.6)] object-contain"
      style={{
        // CSS Filter jo kisi bhi colored logo ko pure white aur thoda transparent bana deta hai
        filter: "brightness(0) invert(1) opacity(0.7)",
      }}
      onMouseEnter={(e) =>
        (e.currentTarget.style.filter = "brightness(0) invert(1) opacity(1)")
      }
      onMouseLeave={(e) =>
        (e.currentTarget.style.filter = "brightness(0) invert(1) opacity(0.7)")
      }
    />
  </div>
);

const LogoMarquee: React.FC = () => {
  const track = [...LOGOS, ...LOGOS];

  return (
    <section
      className="relative py-16 md:py-20 overflow-hidden"
      aria-label="Trusted brands"
      style={{ contentVisibility: "auto", containIntrinsicSize: "auto 240px" }}
    >
      {/* Header */}
      <div className="text-center mb-10 px-6">
        <span className="text-xs uppercase tracking-[0.25em] text-green-400/80 font-semibold">
          Built for the world's biggest platforms
        </span>
        <h3 className="text-2xl md:text-3xl font-bold mt-3 tracking-tight text-white">
          Share securely <span className="text-green-400">anywhere</span>
        </h3>
      </div>

      {/* Soft gradient blur background */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(800px 200px at 50% 50%, rgba(34,197,94,0.06), transparent 70%)",
        }}
      />

      {/* Marquee */}
      <div className="relative">
        {/* Edge fades */}
        <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-20 md:w-40 z-10 bg-gradient-to-r from-[#05060d] to-transparent" />
        <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-20 md:w-40 z-10 bg-gradient-to-l from-[#05060d] to-transparent" />

        <div className="marquee-viewport flex">
          <div className="marquee-track flex items-center">
            {track.map((logo, i) => (
              <LogoItem key={`a-${logo.slug}-${i}`} logo={logo} />
            ))}
          </div>
          <div className="marquee-track flex items-center" aria-hidden="true">
            {track.map((logo, i) => (
              <LogoItem key={`b-${logo.slug}-${i}`} logo={logo} />
            ))}
          </div>
        </div>
      </div>

      <style>{`
        .marquee-viewport {
          width: 100%;
          overflow: hidden;
          mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
          -webkit-mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
        }
        .marquee-track {
          flex: 0 0 auto;
          animation: marquee-scroll 60s linear infinite;
          will-change: transform;
        }
        .marquee-viewport:hover .marquee-track {
          animation-play-state: paused;
        }
        @keyframes marquee-scroll {
          from { transform: translate3d(0, 0, 0); }
          to   { transform: translate3d(-100%, 0, 0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .marquee-track { animation: none; }
        }
      `}</style>
    </section>
  );
};

export default LogoMarquee;
    
