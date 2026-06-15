import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { collection, query, where, onSnapshot, doc, updateDoc, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import OrbitalLoader from "@/components/OrbitalLoader";
import AnnouncementBanner from "@/components/AnnouncementBanner";
import AdminMessageInbox from "@/components/AdminMessageInbox";
import { toast } from "sonner";
import { Copy, Plus, Gift, LogOut, CreditCard, BarChart3, QrCode, Shield, MessageSquare, Zap, MoreVertical, User, Mail, FileText, Phone, Info, AlertTriangle, ArrowLeft, Clock, KeyRound } from "lucide-react";
import logoSrc from "@/assets/logo.png";
import PinModal from "@/components/PinModal";
import { usePin } from "@/contexts/PinContext";

function usePlanCountdown(planExpiry: any) {
  const [text, setText] = useState("");
  const [warning, setWarning] = useState(false);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    if (!planExpiry) { setText(""); setWarning(false); setExpired(false); return; }
    const expiryDate = planExpiry.toDate ? planExpiry.toDate() : planExpiry.seconds ? new Date(planExpiry.seconds * 1000) : new Date(planExpiry);

    const tick = () => {
      const diff = expiryDate.getTime() - Date.now();
      if (diff <= 0) { setExpired(true); setText("Plan Expired"); setWarning(false); return; }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setText(`${d}d ${h}h ${m}m ${s}s`);
      setWarning(d < 2);
      setExpired(false);
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [planExpiry]);

  return { text, warning, expired };
}

const Dashboard: React.FC = () => {
  const { user, userData, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [showProfile, setShowProfile] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showInbox, setShowInbox] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [secretMsgEnabled, setSecretMsgEnabled] = useState(true);
  const [showPin, setShowPin] = useState(false);
  const [liveTotalViews, setLiveTotalViews] = useState<number | null>(null);
  const { pinEnabled } = usePin();

  const isPaidPlan = userData?.planName && !["Free Trial", "No Trial", "Free"].includes(userData.planName);
  const { text: planCountdown, warning: planWarning, expired: planExpired } = usePlanCountdown(isPaidPlan ? (userData as any)?.planExpiry : null);

  // Auto-downgrade if expired
  useEffect(() => {
    if (planExpired && userData?.uid && isPaidPlan) {
      updateDoc(doc(db, "users", userData.uid), { planName: "Free", credits: 0 }).catch(() => {});
    }
  }, [planExpired, userData?.uid, isPaidPlan]);

  useEffect(() => {
    if (!userData?.numericUid) return;
    const q = query(collection(db, "admin_messages"), where("user_uid", "==", userData.numericUid), where("is_seen", "==", false));
    const unsub = onSnapshot(q, (snap) => setUnreadCount(snap.size));
    return () => unsub();
  }, [userData?.numericUid]);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, "settings", "features"), (snap) => {
      if (snap.exists()) { setSecretMsgEnabled(snap.data().secretMessageEnabled !== false); }
    });
    return () => unsub();
  }, []);

  // Realtime aggregate of view counts across all of this user's vaults.
  // Source-of-truth fix for the "Total Views always 0" bug (user.totalViews
  // was never being incremented by the old worker).
  useEffect(() => {
    if (!user?.uid) return;
    const q = query(collection(db, "vaults"), where("ownerId", "==", user.uid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        let sum = 0;
        snap.forEach((d) => {
          const v = d.data() as any;
          sum += Number(v.viewCount || 0);
        });
        setLiveTotalViews(sum);
      },
      (err) => console.warn("vaults view aggregation failed", err)
    );
    return () => unsub();
  }, [user?.uid]);

  if (loading) return <OrbitalLoader />;
  if (!userData) return <OrbitalLoader text="Loading profile..." />;

  const inviteLink = `https://secretgpv.vercel.app/auth?ref=${userData.inviteCode || ""}`;
  const copyInvite = () => { navigator.clipboard.writeText(inviteLink); toast.success("Invite link copied!"); };
  const copyUid = () => { navigator.clipboard.writeText(userData.numericUid || ""); toast.success("UID copied!"); };

  const joinDate = userData.createdAt?.toDate?.()
    ? userData.createdAt.toDate().toLocaleDateString()
    : userData.createdAt?.seconds
      ? new Date(userData.createdAt.seconds * 1000).toLocaleDateString()
      : "N/A";

  return (
    <div className="min-h-screen bg-[#0f172a] text-white">
      {/* Updated Header with smaller, adjustable buttons */}
      <nav className="flex items-center justify-between px-4 py-3 border-b border-white/10 max-w-7xl mx-auto">
        <Link to="/dashboard" className="flex items-center gap-2 flex-shrink-0">
          <img src={logoSrc} alt="SecretGPV" className="w-8 h-8" />
          <span className="font-bold text-sm whitespace-nowrap">Secret<span className="text-green-500">GPV</span></span>
        </Link>
        <div className="flex items-center gap-1.5 md:gap-2">
          <button 
            onClick={() => navigate("/pricing")} 
            className="px-2 md:px-3 py-1 rounded-lg text-[11px] md:text-xs font-bold text-white transition hover:scale-105 whitespace-nowrap"
            style={{ background: "linear-gradient(135deg, #2563eb, #9333ea)" }}
          >
            ⚡ Upgrade
          </button>
          <button 
            onClick={() => navigate("/tutorials")} 
            className="px-2 md:px-3 py-1 rounded-lg text-[11px] md:text-xs font-bold text-white border border-white/15 bg-white/5 hover:bg-white/10 transition whitespace-nowrap"
          >
            📺 Tutorial
          </button>
          <button onClick={() => { setShowProfile(!showProfile); setShowMenu(false); }} className="w-7 h-7 md:w-8 md:h-8 rounded-full overflow-hidden border-2 border-white/20 flex-shrink-0">
            {userData.photoURL ? <img src={userData.photoURL} alt="" className="w-full h-full object-cover" /> : <User className="w-full h-full p-1 text-white/50" />}
          </button>
          <div className="relative">
            <button onClick={() => { setShowMenu(!showMenu); setShowProfile(false); }} className="text-white/40 hover:text-white p-1"><MoreVertical className="w-4 h-4 md:w-5 md:h-5" /></button>
            {showMenu && (
              <div className="absolute right-0 top-10 w-44 bg-[#1e293b] border border-white/10 rounded-xl shadow-2xl z-50 overflow-hidden">
                <button onClick={() => { navigate("/dashboard"); setShowMenu(false); }} className="w-full text-left px-4 py-2.5 text-sm hover:bg-white/5 transition flex items-center gap-2"><ArrowLeft className="w-3.5 h-3.5" /> Back Dashboard</button>
                <button onClick={() => { navigate("/my-vaults"); setShowMenu(false); }} className="w-full text-left px-4 py-2.5 text-sm hover:bg-white/5 transition">My Vaults</button>
                {secretMsgEnabled && <button onClick={() => { navigate("/my-messages"); setShowMenu(false); }} className="w-full text-left px-4 py-2.5 text-sm hover:bg-white/5 transition">My Messages</button>}
                <button onClick={() => { navigate("/tutorials"); setShowMenu(false); }} className="w-full text-left px-4 py-2.5 text-sm hover:bg-white/5 transition">📺 Tutorials</button>
                <button onClick={() => { navigate("/pricing"); setShowMenu(false); }} className="w-full text-left px-4 py-2.5 text-sm hover:bg-white/5 transition">Plans</button>
                <button onClick={() => { navigate("/card-order"); setShowMenu(false); }} className="w-full text-left px-4 py-2.5 text-sm hover:bg-white/5 transition flex items-center gap-2"><CreditCard className="w-3.5 h-3.5 text-green-400" /> Card Order</button>
                <div className="border-t border-white/10" />
                <button onClick={() => { setShowPin(true); setShowMenu(false); }} className="w-full text-left px-4 py-2.5 text-sm hover:bg-white/5 transition flex items-center gap-2"><KeyRound className="w-3.5 h-3.5 text-emerald-300" /> {pinEnabled ? "Manage PIN" : "Set PIN"}</button>
                <button onClick={() => { navigate("/privacy"); setShowMenu(false); }} className="w-full text-left px-4 py-2.5 text-sm hover:bg-white/5 transition flex items-center gap-2"><Shield className="w-3.5 h-3.5" /> Privacy</button>
                <button onClick={() => { navigate("/terms"); setShowMenu(false); }} className="w-full text-left px-4 py-2.5 text-sm hover:bg-white/5 transition flex items-center gap-2"><FileText className="w-3.5 h-3.5" /> Terms</button>
                <a href="mailto:secretgpv@gmail.com" className="w-full text-left px-4 py-2.5 text-sm hover:bg-white/5 transition flex items-center gap-2 text-white"><Phone className="w-3.5 h-3.5" /> Contract</a>
                <button onClick={() => { navigate("/about"); setShowMenu(false); }} className="w-full text-left px-4 py-2.5 text-sm hover:bg-white/5 transition flex items-center gap-2"><Info className="w-3.5 h-3.5" /> About</button>
                <div className="border-t border-white/10" />
                <button onClick={logout} className="w-full text-left px-4 py-2.5 text-sm text-red-400 hover:bg-white/5 transition">Logout</button>
              </div>
            )}
          </div>
        </div>
      </nav>

      {showProfile && (
        <div className="max-w-5xl mx-auto px-4 mt-4">
          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-4">
            <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-green-500/30 flex-shrink-0">
              {userData.photoURL ? <img src={userData.photoURL} alt="" className="w-full h-full object-cover" /> : <User className="w-full h-full p-2 text-white/50" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold truncate">{userData.displayName || "User"}</p>
              <p className="text-xs text-white/50 truncate">{userData.email}</p>
              <p className="text-xs text-white/30 mt-0.5">Joined: {joinDate}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => navigate("/dashboard")} className="px-3 py-1.5 rounded-lg bg-white/5 text-xs text-white/50 hover:bg-white/10 transition">Back</button>
              <button onClick={logout} className="px-3 py-1.5 rounded-lg bg-red-500/10 text-xs text-red-400 hover:bg-red-500/20 transition flex items-center gap-1"><LogOut className="w-3 h-3" /> Logout</button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-5xl mx-auto">
        <AnnouncementBanner />
      </div>

      {/* Plan expiry warning */}
      {isPaidPlan && planWarning && !planExpired && (
        <div className="max-w-5xl mx-auto px-4 mt-4">
          <div className="p-3 rounded-xl bg-yellow-500/10 border border-yellow-500/30 flex items-center gap-2 animate-pulse">
            <AlertTriangle className="w-4 h-4 text-yellow-400 flex-shrink-0" />
            <span className="text-sm text-yellow-200">Your plan will expire soon</span>
          </div>
        </div>
      )}
      {planExpired && (
        <div className="max-w-5xl mx-auto px-4 mt-4">
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center gap-2 animate-pulse">
            <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />
            <span className="text-sm text-red-300 font-bold">Plan Expired</span>
          </div>
        </div>
      )}

      {/* Message Inbox */}
      <div className="max-w-5xl mx-auto px-4 mt-4">
        <button onClick={() => setShowInbox(true)} className="w-full p-3.5 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0"><Mail className="w-5 h-5 text-white" /></div>
          <div className="flex-1 text-left min-w-0">
            <p className="font-semibold text-sm">Messages</p>
            <p className="text-[11px] text-white/40">From SecretGPV Official</p>
          </div>
          {unreadCount > 0 && <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">{unreadCount}</span>}
        </button>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-xl font-bold">Welcome, {userData.displayName || "User"}!</h1>
          <p className="text-white/50 text-xs mt-1">{userData.planName} Plan</p>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs text-white/30">UID:</span>
            <span className="font-mono text-xs text-white/60">{userData.numericUid || "..."}</span>
            <button onClick={copyUid} className="text-white/30 hover:text-white transition"><Copy className="w-3 h-3" /></button>
          </div>
          {/* Plan countdown */}
          {isPaidPlan && planCountdown && !planExpired && (
            <div className="flex items-center gap-1.5 mt-2">
              <Clock className="w-3 h-3 text-blue-400" />
              <span className={`text-xs font-mono ${planWarning ? "text-yellow-400" : "text-blue-400"}`}>Expires in {planCountdown}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[
            { icon: <CreditCard className="w-4 h-4 text-green-500" />, label: "Credits", value: userData.credits },
            { icon: <QrCode className="w-4 h-4 text-green-500" />, label: "Vaults", value: userData.vaultsCreated },
            { icon: <BarChart3 className="w-4 h-4 text-green-500" />, label: "Total Views", value: liveTotalViews ?? userData.totalViews ?? 0 },
            { icon: <Gift className="w-4 h-4 text-green-500" />, label: "Referrals", value: userData.referrals },
          ].map((s, i) => (
            <div key={i} className="p-3 rounded-2xl bg-white/5 border border-white/10">
              <div className="flex items-center gap-1.5 mb-1">{s.icon}<span className="text-[10px] text-white/50">{s.label}</span></div>
              <p className="text-xl font-bold">{s.value}</p>
            </div>
          ))}
        </div>

        <div className={`grid ${secretMsgEnabled ? "grid-cols-2" : "grid-cols-1 sm:grid-cols-2"} gap-3 mb-6`}>
          <button onClick={() => navigate("/create-vault")} className="flex items-center gap-2 p-4 rounded-2xl bg-green-500/10 border border-green-500/30 hover:bg-green-500/20 transition text-left">
            <Plus className="w-5 h-5 text-green-500" />
            <div><p className="font-semibold text-sm">Create Vault</p><p className="text-[10px] text-white/50">Upload photos & QR</p></div>
          </button>
          {secretMsgEnabled && (
            <button onClick={() => navigate("/create-message")} className="flex items-center gap-2 p-4 rounded-2xl bg-purple-500/10 border border-purple-500/30 hover:bg-purple-500/20 transition text-left">
              <MessageSquare className="w-5 h-5 text-purple-400" />
              <div><p className="font-semibold text-sm">Secret Message</p><p className="text-[10px] text-white/50">Send encrypted text</p></div>
            </button>
          )}
          <button onClick={() => navigate("/my-vaults")} className="flex items-center gap-2 p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition text-left">
            <Shield className="w-5 h-5 text-green-500" />
            <div><p className="font-semibold text-sm">My Vaults</p><p className="text-[10px] text-white/50">Manage vaults</p></div>
          </button>
          {secretMsgEnabled && (
            <button onClick={() => navigate("/my-messages")} className="flex items-center gap-2 p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition text-left">
              <MessageSquare className="w-5 h-5 text-blue-400" />
              <div><p className="font-semibold text-sm">My Messages</p><p className="text-[10px] text-white/50">View sent messages</p></div>
            </button>
          )}
        </div>

        {/* Ultra Modern Redeem Card Button */}
        <div className="flex justify-center mb-6">
          <button
            onClick={() => navigate("/card-order")}
            className="group relative w-full max-w-md overflow-hidden rounded-3xl border border-emerald-400/20 bg-[#0b1512] p-[1px] transition-all duration-300 hover:scale-[1.02] hover:border-emerald-400/40"
            style={{
              boxShadow: "0 10px 40px rgba(0,255,140,0.08)",
            }}
          >
            {/* Animated Glow */}
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition duration-500">
              <div className="absolute -left-10 top-0 h-full w-32 rotate-12 bg-white/10 blur-2xl animate-pulse" />
            </div>

            {/* Main Content */}
            <div className="relative flex items-center justify-between rounded-3xl bg-gradient-to-br from-[#0d1f18] to-[#08110e] px-5 py-4">
              {/* Left Side */}
              <div className="flex items-center gap-4">
                {/* Icon */}
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-300 to-emerald-500 text-black shadow-lg shadow-emerald-500/30 transition-all duration-300 group-hover:scale-110">
                  <CreditCard className="h-7 w-7" />
                </div>

                {/* Text */}
                <div className="text-left">
                  <p className="text-[11px] font-semibold uppercase tracking-[2px] text-emerald-300/70">
                    Premium Access
                  </p>
                  <h3 className="text-lg font-bold tracking-tight text-white">
                    Redeem Card
                  </h3>
                  <p className="text-[11px] text-white/40">
                    Get credits & unlock features
                  </p>
                </div>
              </div>

              {/* Right Side CTA */}
              <div className="flex items-center gap-1 rounded-full bg-emerald-500/10 px-4 py-2 backdrop-blur-sm transition-all duration-300 group-hover:bg-emerald-500/20">
                <span className="text-sm font-semibold text-emerald-400">Redeem</span>
                <Zap className="h-3.5 w-3.5 text-emerald-400" />
              </div>
            </div>
          </button>
        </div>

        <div className="p-4 rounded-2xl bg-white/5 border border-white/10 mb-6">
          <h3 className="font-semibold text-sm mb-2 flex items-center gap-2"><Gift className="w-4 h-4 text-green-500" /> Referral Link</h3>
          <div className="flex gap-2">
            <input readOnly value={inviteLink} className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white/70 outline-none" />
            <button onClick={copyInvite} className="px-3 py-2 rounded-xl bg-green-500/20 text-green-400 hover:bg-green-500/30 transition"><Copy className="w-4 h-4" /></button>
          </div>
          <p className="text-[10px] text-white/40 mt-1.5">Code: {userData.inviteCode}</p>
        </div>

        <button onClick={() => navigate("/pricing")} className="w-full py-3.5 rounded-2xl font-bold text-white text-center transition hover:scale-[1.01]" style={{ background: "linear-gradient(135deg, #2563eb, #9333ea)", boxShadow: "0 10px 30px rgba(99,102,241,0.3)" }}>⚡ Upgrade Plan</button>
      </div>

      {showInbox && <AdminMessageInbox onClose={() => setShowInbox(false)} />}
      <PinModal open={showPin} onClose={() => setShowPin(false)} />
    </div>
  );
};

export default Dashboard;
