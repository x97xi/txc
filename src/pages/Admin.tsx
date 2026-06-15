import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { collection, doc, updateDoc, setDoc, serverTimestamp, onSnapshot, getDoc, addDoc, deleteDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { clearCloudNameCache } from "@/lib/cloudinary";
import OrbitalLoader from "@/components/OrbitalLoader";
import AnimatedCounter from "@/components/AnimatedCounter";
import { toast } from "sonner";
import { Users, Shield, BarChart3, Clock, Megaphone, MessageSquare, Search, Send, Inbox, ShoppingBag, Settings, Cloud, Video, Check, X, Trash2, Bitcoin, Building2, Ban, UserCheck, Filter, Upload, QrCode, Star, Wallet, Sparkles, Mail, Calendar, IdCard, Copy } from "lucide-react";
import { uploadToCloudinary } from "@/lib/cloudinary";
import BlockedAppeals from "@/components/admin/BlockedAppeals";
import UserBlock from "@/components/admin/UserBlock";
import CQRManager from "@/components/admin/CQRManager";
import DateRangeFilter, { applyDateFilter, defaultDateFilter, type DateFilterState } from "@/components/admin/DateRangeFilter";

interface UserEntry { uid: string; email: string; displayName: string; credits: number; planName: string; inviteCode: string; isAdmin: boolean; createdAt: any; numericUid?: string; blocked?: boolean; }
interface VaultEntry { id: string; ownerId: string; status: string; viewCount: number; }
interface CustomApp { id: string; uid: string; fullName: string; companyName: string; creditsRequired: number; gmail: string; description: string; joinDate: any; qrDesignImageUrl?: string; logoImageUrl?: string; }
interface PlanOrder { id: string; uid: string; firebaseUid: string; name: string; email: string; plan: string; amount: number; easypaisaName: string; easypaisaNumber: string; screenshotUrl: string; status: string; createdAt: any; }
interface CryptoOrder { id: string; uid: string; firebaseUid: string; name: string; email: string; plan: string; amount: number; coin: string; network: string; walletAddress: string; txid: string; screenshotUrl: string; status: string; createdAt: any; }
// Fix: Added receiptUrl to interface
interface BankOrder { id: string; uid: string; firebaseUid: string; name: string; email: string; plan: string; amount: number; senderName: string; receiptUrl?: string; screenshotUrl: string; status: string; createdAt: any; }
interface Tutorial { id: string; title: string; videoUrl?: string; videoUrlEn?: string; videoUrlUr?: string; thumbnail: string; createdAt: any; }

const PLAN_CREDITS: Record<string, number> = { Pro: 500, Premium: 1200, Elite: 3500 };
const PLAN_DAYS: Record<string, number> = { Pro: 30, Premium: 30, Elite: 30 };

type FilterRange = "all" | "today" | "yesterday" | "7days" | "custom";
const startOfDay = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const filterByRange = <T extends { createdAt: any }>(items: T[], range: FilterRange, customFrom?: string, customTo?: string): T[] => {
  if (range === "all") return items;
  const now = new Date();
  let from = new Date(0), to = new Date(8640000000000000);
  if (range === "today") { from = startOfDay(now); }
  else if (range === "yesterday") { const y = new Date(now); y.setDate(y.getDate() - 1); from = startOfDay(y); to = startOfDay(now); }
  else if (range === "7days") { const s = new Date(now); s.setDate(s.getDate() - 7); from = s; }
  else if (range === "custom") {
    if (customFrom) from = new Date(customFrom);
    if (customTo) { to = new Date(customTo); to.setHours(23, 59, 59, 999); }
  }
  return items.filter((it) => {
    const t = it.createdAt?.toDate?.() || (it.createdAt?.seconds ? new Date(it.createdAt.seconds * 1000) : null);
    return t && t >= from && t <= to;
  });
};
const fmtDateTime = (ts: any) => {
  if (!ts) return { date: "-", time: "-", day: "-" };
  const d = ts.toDate ? ts.toDate() : ts.seconds ? new Date(ts.seconds * 1000) : null;
  if (!d) return { date: "-", time: "-", day: "-" };
  const date = d.toLocaleDateString();
  const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: true });
  const day = d.toLocaleDateString(undefined, { weekday: "long" });
  return { date, time, day };
};

const Admin: React.FC = () => {
  const { userData } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<"stats" | "orders" | "crypto_orders" | "crypto_edit" | "bank_orders" | "bank_edit" | "users" | "announce" | "custom" | "features" | "inbox" | "payment" | "cloudinary" | "tutorials" | "ba" | "ub" | "cqr">("stats");
  const [users, setUsers] = useState<UserEntry[]>([]);
  const [vaults, setVaults] = useState<VaultEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState<CustomApp[]>([]);
  const [planOrders, setPlanOrders] = useState<PlanOrder[]>([]);
  const [cryptoOrders, setCryptoOrders] = useState<CryptoOrder[]>([]);
  const [bankOrders, setBankOrders] = useState<BankOrder[]>([]);
  const [tutorials, setTutorials] = useState<Tutorial[]>([]);

  // Filters
  const [orderFilter, setOrderFilter] = useState<FilterRange>("all");
  const [orderFromDate, setOrderFromDate] = useState("");
  const [orderToDate, setOrderToDate] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [orderUidFilter, setOrderUidFilter] = useState("");

  // Custom apps filter
  const [appUidFilter, setAppUidFilter] = useState("");
  const [appFilter, setAppFilter] = useState<DateFilterState>(defaultDateFilter);

  // Users tab — UID search
  const [searchUid, setSearchUid] = useState("");
  const [searchedUser, setSearchedUser] = useState<UserEntry | null>(null);
  const [customCredits, setCustomCredits] = useState("");
  const [activatingCustom, setActivatingCustom] = useState(false);

  // Crypto edit
  const [coinName, setCoinName] = useState("USDT (TRC20)");
  const [walletAddress, setWalletAddress] = useState("");
  const [networkType, setNetworkType] = useState("TRC20");
  const [qrUrl, setQrUrl] = useState("");
  const [cryptoSaving, setCryptoSaving] = useState(false);
  const [qrUploading, setQrUploading] = useState(false);

  // Bank edit
  const [bankEnabled, setBankEnabled] = useState(true);
  const [bankHolder, setBankHolder] = useState("");
  const [bankIban, setBankIban] = useState("");
  const [bankSwift, setBankSwift] = useState("");
  const [bankSaving, setBankSaving] = useState(false);
  const [lightbox, setLightbox] = useState<string>("");

  // Announcement
  const [annEnabled, setAnnEnabled] = useState(false);
  const [annText, setAnnText] = useState("");
  const [annUrl, setAnnUrl] = useState("");
  const [annSaving, setAnnSaving] = useState(false);

  // Custom message
  const [cpStep, setCpStep] = useState(1);
  const [cpUid, setCpUid] = useState("");
  const [cpUser, setCpUser] = useState<UserEntry | null>(null);
  const [cpCredits, setCpCredits] = useState("");
  const [cpMessage, setCpMessage] = useState("");
  const [cpVerify, setCpVerify] = useState(false);
  const [cpSending, setCpSending] = useState(false);

  // Features
  const [secretMsgEnabled, setSecretMsgEnabled] = useState(true);
  const [maintenanceEnabled, setMaintenanceEnabled] = useState(false);
  const [maintenanceSaving, setMaintenanceSaving] = useState(false);
  const [featureSaving, setFeatureSaving] = useState(false);

  // Payment settings
  const [recvName, setRecvName] = useState("");
  const [recvNumber, setRecvNumber] = useState("");
  const [paySaving, setPaySaving] = useState(false);

  // Cloudinary
  const [cloudName, setCloudName] = useState("");
  const [cloudSaving, setCloudSaving] = useState(false);

  // Tutorial form
  const [tTitle, setTTitle] = useState("");
  const [tThumb, setTThumb] = useState("");
  const [tVideoEn, setTVideoEn] = useState("");
  const [tVideoUr, setTVideoUr] = useState("");
  const [tSaving, setTSaving] = useState(false);

  // Push notifications status
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | "unsupported">(
    typeof window !== "undefined" && "Notification" in window ? Notification.permission : "unsupported"
  );
  const [pushEnabling, setPushEnabling] = useState(false);
  const refreshNotifPerm = () => {
    if (typeof window !== "undefined" && "Notification" in window) setNotifPerm(Notification.permission);
  };
  const enablePush = async () => {
    setPushEnabling(true);
    try {
      const OneSignal = (await import("react-onesignal")).default;
      // Init once (idempotent guard)
      if (!(window as any).__osInited) {
        await OneSignal.init({
          appId: "470283b0-2f49-4a99-87d3-e4b3c3fd4760",
          allowLocalhostAsSecureOrigin: true,
          serviceWorkerPath: "/OneSignalSDKWorker.js",
          serviceWorkerParam: { scope: "/" },
          notifyButton: { enable: false },
          autoResubscribe: true,
        } as any);
        (window as any).__osInited = true;
        if (userData?.uid) await OneSignal.login(userData.uid);
      }

      // 1) Native browser permission popup (must run inside user-gesture stack)
      let perm: NotificationPermission = "default";
      if ("Notification" in window) {
        try { perm = await Notification.requestPermission(); } catch {}
      }

      // 2) OneSignal subscribe / fallback slidedown
      try { await OneSignal.Notifications.requestPermission(); } catch {}
      if (perm !== "granted") {
        try { await OneSignal.Slidedown.promptPush({ force: true }); } catch {}
      }
      try { await (OneSignal.User?.PushSubscription as any)?.optIn?.(); } catch {}

      refreshNotifPerm();
      const finalPerm = "Notification" in window ? Notification.permission : "default";
      if (finalPerm === "granted") toast.success("Notifications Enabled Successfully");
      else if (finalPerm === "denied") toast.error("Blocked. Enable notifications in your browser settings.");
      else toast.message("Permission dismissed. Click again to retry.");
    } catch (e) {
      console.warn(e); toast.error("Failed to enable push");
    } finally { setPushEnabling(false); }
  };

  useEffect(() => {
    if (!userData?.isAdmin) { navigate("/"); return; }
    // OneSignal admin push registration
    (async () => {
      try {
        const OneSignal = (await import("react-onesignal")).default;
        if (!(window as any).__osInited) {
          await OneSignal.init({
            appId: "470283b0-2f49-4a99-87d3-e4b3c3fd4760",
            allowLocalhostAsSecureOrigin: true,
            serviceWorkerPath: "/OneSignalSDKWorker.js",
            serviceWorkerParam: { scope: "/" },
            notifyButton: { enable: false },
          } as any);
          (window as any).__osInited = true;
          if (userData?.uid) await OneSignal.login(userData.uid);
        }
        // Do NOT auto-prompt on mount — Chrome blocks popups outside user gesture.
        // Admin must click the "Enable Notifications" button.
        (window as any).__osPromptAgain = async () => {
          try { await OneSignal.Slidedown.promptPush({ force: true }); }
          catch { try { await OneSignal.Notifications.requestPermission(); } catch {} }
          refreshNotifPerm();
        };
        refreshNotifPerm();
      } catch (e) { console.warn("OneSignal init failed", e); }
    })();
    const unsubUsers = onSnapshot(collection(db, "users"), (snap) => { setUsers(snap.docs.map((d) => ({ uid: d.id, ...d.data() } as UserEntry))); });
    const unsubVaults = onSnapshot(collection(db, "vaults"), (snap) => { setVaults(snap.docs.map((d) => ({ id: d.id, ...d.data() } as VaultEntry))); });
    const unsubApps = onSnapshot(collection(db, "custom_plan_applications"), (snap) => { setApplications(snap.docs.map((d) => ({ id: d.id, ...d.data() } as CustomApp))); });
    const unsubOrders = onSnapshot(collection(db, "plan_orders"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as PlanOrder));
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setPlanOrders(list);
    });
    const unsubCrypto = onSnapshot(collection(db, "crypto_orders"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as CryptoOrder));
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setCryptoOrders(list);
    });
    const unsubBank = onSnapshot(collection(db, "bank_orders"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as BankOrder));
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setBankOrders(list);
    });
    const unsubTuts = onSnapshot(collection(db, "tutorials"), (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Tutorial));
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setTutorials(list);
    });
    getDoc(doc(db, "settings", "announcement")).then((snap) => { if (snap.exists()) { const d = snap.data(); setAnnEnabled(d.enabled || false); setAnnText(d.text || ""); setAnnUrl(d.url || ""); } });
    getDoc(doc(db, "settings", "features")).then((snap) => { if (snap.exists()) { setSecretMsgEnabled(snap.data().secretMessageEnabled !== false); } });
    const unsubMaint = onSnapshot(doc(db, "settings", "maintenance"), (snap) => { setMaintenanceEnabled(!!snap.data()?.enabled); });
    getDoc(doc(db, "settings", "payment")).then((snap) => { if (snap.exists()) { const d = snap.data(); setRecvName(d.receiverName || ""); setRecvNumber(d.receiverNumber || ""); } });
    getDoc(doc(db, "settings", "cloudinary")).then((snap) => { if (snap.exists()) { setCloudName(snap.data().cloudName || ""); } });
    const unsubCryptoCfg = onSnapshot(doc(db, "settings", "crypto"), (snap) => {
      if (snap.exists()) { const d = snap.data(); setCoinName(d.coinName || "USDT (TRC20)"); setWalletAddress(d.walletAddress || ""); setNetworkType(d.network || "TRC20"); setQrUrl(d.qrUrl || ""); }
    });
    const unsubBankCfg = onSnapshot(doc(db, "settings", "bank"), (snap) => {
      if (snap.exists()) { const d = snap.data(); setBankEnabled(d.enabled !== false); setBankHolder(d.holderName || ""); setBankIban(d.iban || ""); setBankSwift(d.swift || ""); }
    });
    setLoading(false);
    return () => { unsubUsers(); unsubVaults(); unsubApps(); unsubOrders(); unsubCrypto(); unsubBank(); unsubTuts(); unsubMaint(); unsubCryptoCfg(); unsubBankCfg(); };
  }, [userData]);

  const saveAnnouncement = async () => { setAnnSaving(true); try { await setDoc(doc(db, "settings", "announcement"), { enabled: annEnabled, text: annText, url: annUrl || null, updatedAt: serverTimestamp() }); toast.success("Saved!"); } catch { toast.error("Failed"); } setAnnSaving(false); };
  const saveFeatures = async () => { setFeatureSaving(true); try { await setDoc(doc(db, "settings", "features"), { secretMessageEnabled: secretMsgEnabled }, { merge: true }); toast.success("Saved!"); } catch { toast.error("Failed"); } setFeatureSaving(false); };
  const toggleMaintenance = async (enabled: boolean) => {
    setMaintenanceSaving(true);
    try {
      await setDoc(doc(db, "settings", "maintenance"), { enabled, updatedAt: serverTimestamp() }, { merge: true });
      toast.success(enabled ? "🔒 Working Mode ON — site locked" : "✅ Working Mode OFF — site live");
    } catch { toast.error("Failed"); }
    setMaintenanceSaving(false);
  };

  const savePayment = async () => {
    if (!recvName.trim() || !recvNumber.trim()) return toast.error("Both fields required");
    setPaySaving(true);
    try { await setDoc(doc(db, "settings", "payment"), { receiverName: recvName.trim(), receiverNumber: recvNumber.trim(), updatedAt: serverTimestamp() }); toast.success("Payment info updated!"); } catch { toast.error("Failed"); }
    setPaySaving(false);
  };

  const saveCloudinary = async () => {
    if (!cloudName.trim()) return toast.error("Cloud name required");
    setCloudSaving(true);
    try { await setDoc(doc(db, "settings", "cloudinary"), { cloudName: cloudName.trim(), updatedAt: serverTimestamp() }); clearCloudNameCache(); toast.success("Cloudinary saved!"); } catch { toast.error("Failed"); }
    setCloudSaving(false);
  };

  const addTutorial = async () => {
    if (!tTitle.trim()) return toast.error("Title required");
    if (!tVideoEn.trim() && !tVideoUr.trim()) return toast.error("At least one video URL required");
    setTSaving(true);
    try {
      await addDoc(collection(db, "tutorials"), {
        title: tTitle.trim(),
        videoUrlEn: tVideoEn.trim() || "",
        videoUrlUr: tVideoUr.trim() || "",
        thumbnail: tThumb.trim(),
        createdAt: serverTimestamp(),
      });
      toast.success("Tutorial added!");
      setTTitle(""); setTThumb(""); setTVideoEn(""); setTVideoUr("");
    } catch { toast.error("Failed"); }
    setTSaving(false);
  };

  const deleteTutorial = async (id: string) => {
    if (!confirm("Delete this tutorial?")) return;
    try { await deleteDoc(doc(db, "tutorials", id)); toast.success("Deleted"); } catch { toast.error("Failed"); }
  };

  // ============== REDEEM-CARD BASED ACTIVATION ==============
  // Plans are no longer auto-activated on approval. We mint a redeem card
  // via the Worker, then drop a "SecretGPV Cards" inbox message containing
  // the full card object — the user activates it themselves.
  const issueCardForOrder = async (
    coll: "plan_orders" | "crypto_orders" | "bank_orders",
    order: { id: string; uid: string; firebaseUid: string; email?: string; name: string; plan: string }
  ) => {
    try {
      const { issueCard } = await import("@/lib/cards");
      const plan = order.plan as any;
      const card = await issueCard({ plan, ownerUid: order.firebaseUid, ownerEmail: order.email || "" });
      await addDoc(collection(db, "redeem_cards"), {
        cardId: card.cardId,
        redeem_code: card.code,
        pin: card.pin,
        plan_type: card.plan,
        owner_uid: order.firebaseUid,
        owner_email: order.email || "",
        generated_at: card.generatedAt,
        expires_at: card.expiresAt,
        redeemed: false,
        created_at: serverTimestamp(),
    });

      await updateDoc(doc(db, coll, order.id), { status: "approved", reviewedAt: serverTimestamp(), cardId: card.cardId });

      await addDoc(collection(db, "admin_messages"), {
        user_uid: order.uid,
        sender: "SecretGPV Cards",
        verified: true,
        verify_enabled: false,
        is_seen: false,
        credits: 0,
        message: `🎁 Your ${plan} Plan Redeem Card is ready!\n\nTap “Activate” on the card below to start your 30-day plan.\n\nKeep this card safe — you can also share or gift it. Card valid 15 days; plan valid 30 days from activation.`,
        card: {
          cardId: card.cardId,
          code: card.code,
          pin: card.pin,
          plan: card.plan,
          ownerUid: order.firebaseUid,
          ownerEmail: order.email || "",
          generatedAt: card.generatedAt,
          expiresAt: card.expiresAt,
          redeemed: false,
        },
        timestamp: serverTimestamp(),
      });
      toast.success(`${plan} card issued to ${order.name}`);
    } catch (e: any) {
      toast.error(e.message || "Card issue failed");
    }
  };

  const approveOrder = (order: PlanOrder) =>
    issueCardForOrder("plan_orders", { ...order, email: order.email });

  const rejectOrder = async (order: PlanOrder) => {
    if (!confirm(`Reject order from ${order.name}?`)) return;
    try {
      await updateDoc(doc(db, "plan_orders", order.id), { status: "rejected", reviewedAt: serverTimestamp() });
      await addDoc(collection(db, "admin_messages"), {
        user_uid: order.uid,
        message: `Hi ${order.name},\n\nUnfortunately your ${order.plan} Plan payment could not be verified. Please contact support or submit a new payment with a clear screenshot.\n\n— SecretGPV Team`,
        is_seen: false, verify_enabled: false, credits: 0, timestamp: serverTimestamp(),
      });
      toast.success("Order rejected");
    } catch { toast.error("Failed"); }
  };

  const approveGenericOrder = (
    coll: "crypto_orders" | "bank_orders",
    order: { id: string; uid: string; firebaseUid: string; email?: string; name: string; plan: string }
  ) => issueCardForOrder(coll, order);

  const rejectGenericOrder = async (
    coll: "crypto_orders" | "bank_orders",
    order: { id: string; uid: string; name: string; plan: string }
  ) => {
    if (!confirm(`Reject order from ${order.name}?`)) return;
    try {
      await updateDoc(doc(db, coll, order.id), { status: "rejected", reviewedAt: serverTimestamp() });
      await addDoc(collection(db, "admin_messages"), {
        user_uid: order.uid,
        message: `Hi ${order.name},\n\nUnfortunately your ${order.plan} Plan payment could not be verified. Please contact support.\n\n— SecretGPV Team`,
        is_seen: false, verify_enabled: false, credits: 0, timestamp: serverTimestamp(),
      });
      toast.success("Order rejected");
    } catch { toast.error("Failed"); }
  };

  const toggleBlockUser = async (firebaseUid: string, currentlyBlocked: boolean, reason?: string) => {
    try {
      await updateDoc(doc(db, "users", firebaseUid), {
        blocked: !currentlyBlocked,
        blockReason: !currentlyBlocked ? (reason || "For fake screenshot sending") : "",
        blockedAt: !currentlyBlocked ? serverTimestamp() : null,
      });
      toast.success(currentlyBlocked ? "User unblocked" : "🚫 User blocked");
    } catch (e: any) { toast.error(e.message || "Failed"); }
  };

  const findUserByUid = () => {
    const q = searchUid.trim();
    if (!q) return toast.error("Enter UID");
    const u = users.find((x) => x.numericUid === q || x.uid === q || x.email?.toLowerCase() === q.toLowerCase());
    if (!u) { setSearchedUser(null); return toast.error("User not found"); }
    setSearchedUser(u);
  };

  // Custom plan: still uses inbox card flow (Elite as base) so user activates
  // their own custom card.
  const activateCustomPlan = async () => {
    if (!searchedUser) return;
    const credits = Number(customCredits);
    if (!credits || credits < 1) return toast.error("Enter valid credit amount");
    setActivatingCustom(true);
    try {
      const { issueCard } = await import("@/lib/cards");
      const card = await issueCard({ plan: "Elite", ownerUid: searchedUser.uid, ownerEmail: searchedUser.email || "" });
      await addDoc(collection(db, "admin_messages"), {
        user_uid: searchedUser.numericUid,
        sender: "SecretGPV Cards",
        verified: true,
        verify_enabled: false,
        is_seen: false,
        credits: 0,
        message: `⭐ Custom Elite Plan Redeem Card issued!\n\n${credits} credits will be added on activation. Plan valid 30 days from activation.`,
        card: {
          cardId: card.cardId, code: card.code, pin: card.pin, plan: card.plan,
          ownerUid: searchedUser.uid, ownerEmail: searchedUser.email || "",
          generatedAt: card.generatedAt, expiresAt: card.expiresAt, redeemed: false,
        },
        timestamp: serverTimestamp(),
      });
      toast.success("Custom card sent");
      setCustomCredits("");
    } catch (e: any) { toast.error(e.message || "Failed"); }
    setActivatingCustom(false);
  };

  const saveCryptoSettings = async () => {
    if (!walletAddress.trim()) return toast.error("Wallet address required");
    setCryptoSaving(true);
    try {
      await setDoc(doc(db, "settings", "crypto"), {
        coinName: coinName.trim(), walletAddress: walletAddress.trim(), network: networkType.trim(), qrUrl: qrUrl.trim(), updatedAt: serverTimestamp(),
      }, { merge: true });
      toast.success("Crypto settings updated!");
    } catch { toast.error("Failed"); }
    setCryptoSaving(false);
  };

  const onQrFile = async (f: File | null) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) return toast.error("Please upload an image");
    setQrUploading(true);
    try {
      const url = await uploadToCloudinary(f);
      setQrUrl(url);
      toast.success("QR uploaded — click Save to apply");
    } catch (e: any) { toast.error(e.message || "Upload failed"); }
    setQrUploading(false);
  };

  const saveBankSettings = async () => {
    setBankSaving(true);
    try {
      await setDoc(doc(db, "settings", "bank"), {
        enabled: bankEnabled, holderName: bankHolder.trim(), iban: bankIban.trim(), swift: bankSwift.trim(), updatedAt: serverTimestamp(),
      }, { merge: true });
      toast.success("Bank settings updated!");
    } catch { toast.error("Failed"); }
    setBankSaving(false);
  };

  const lookupUser = () => { const found = users.find((u) => u.numericUid === cpUid.trim()); if (!found) { toast.error("User not found"); return; } setCpUser(found); setCpStep(2); };
  const sendCustomMessage = async () => {
    if (!cpMessage.trim()) return toast.error("Message required");
    if (!cpUser) return;
    setCpSending(true);
    try {
      await addDoc(collection(db, "admin_messages"), { user_uid: cpUser.numericUid, message: cpMessage.trim(), is_seen: false, verify_enabled: cpVerify, credits: cpVerify ? Number(cpCredits) || 0 : 0, timestamp: serverTimestamp() });
      toast.success("Message sent!"); setCpStep(1); setCpUid(""); setCpUser(null); setCpCredits(""); setCpMessage(""); setCpVerify(false);
    } catch (e: any) { toast.error(e.message || "Failed"); }
    setCpSending(false);
  };

  if (loading) return <OrbitalLoader />;

  const totalUsers = users.length;
  const freeUsers = users.filter((u) => u.planName === "Free Trial" || u.planName === "No Trial" || u.planName === "Free").length;
  const paidUsers = totalUsers - freeUsers;
  const totalVaults = vaults.length;
  const now = Date.now();
  const last24h = users.filter((u) => { const created = u.createdAt?.toDate?.() || (u.createdAt?.seconds ? new Date(u.createdAt.seconds * 1000) : null); return created && now - created.getTime() < 86400000; }).length;
  const pendingOrders = planOrders.filter((o) => o.status === "pending").length;
  const pendingCrypto = cryptoOrders.filter((o) => o.status === "pending").length;
  const pendingBank = bankOrders.filter((o) => o.status === "pending").length;

  const tabs = ["stats", "orders", "crypto_orders", "crypto_edit", "bank_orders", "bank_edit", "users", "ub", "ba", "payment", "cloudinary", "tutorials", "announce", "custom", "features", "inbox", "cqr"] as const;
  const tabLabels: Record<string, string> = {
    stats: "Stats",
    orders: `EasyPaisa${pendingOrders ? ` (${pendingOrders})` : ""}`,
    crypto_orders: `Crypto Payments${pendingCrypto ? ` (${pendingCrypto})` : ""}`,
    crypto_edit: "Crypto Edit",
    bank_orders: `Bank Payments${pendingBank ? ` (${pendingBank})` : ""}`,
    bank_edit: "Bank Edit",
    users: "Users", payment: "EasyPaisa Edit", cloudinary: "Cloudinary",
    tutorials: "Tutorials", announce: "Announce", custom: "Custom Plan", features: "Features", inbox: "Custom Apps",
    ba: "B.A", ub: "U.B", cqr: "CQR",
  };

  const formatDate = (ts: any) => {
    if (!ts) return "-";
    const d = ts.toDate ? ts.toDate() : ts.seconds ? new Date(ts.seconds * 1000) : null;
    return d ? d.toLocaleString() : "-";
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-white px-4 py-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Admin Panel</h1>
        <div className="flex gap-2 mb-6 flex-wrap">
          {tabs.map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`px-3 py-2 rounded-xl text-xs font-medium transition ${tab === t ? "bg-green-500 text-white" : "bg-white/5 text-white/60"}`}>{tabLabels[t]}</button>
          ))}
        </div>

        {tab === "stats" && (
          <div className="space-y-6">
            {/* Push notifications status */}
            <div className={`rounded-3xl p-5 border backdrop-blur-xl flex items-center justify-between gap-4 flex-wrap ${
              notifPerm === "granted" ? "border-emerald-400/30 bg-emerald-500/10" :
              notifPerm === "denied" ? "border-red-400/30 bg-red-500/10" :
              "border-yellow-400/30 bg-yellow-500/10"
            }`}>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center">
                  <Megaphone className="w-5 h-5 text-white" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">Admin Push Notifications</p>
                  <p className="text-xs text-white/60">
                    {notifPerm === "granted" && "Enabled — instant alerts when users apply."}
                    {notifPerm === "denied" && "Blocked — enable notifications in your browser site settings."}
                    {notifPerm === "default" && "Not enabled yet — click to receive instant alerts."}
                    {notifPerm === "unsupported" && "Not supported in this browser."}
                  </p>
                </div>
              </div>
              {notifPerm !== "granted" && notifPerm !== "unsupported" && (
                <button
                  onClick={enablePush}
                  disabled={pushEnabling}
                  className="px-4 py-2 rounded-xl bg-white text-black text-sm font-semibold hover:bg-white/90 disabled:opacity-50 transition"
                >
                  {pushEnabling ? "Enabling..." : "Enable Notifications"}
                </button>
              )}
            </div>

            {/* VIP Payment cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { id: "orders", label: "Easypaisa Payments", value: planOrders.length, pending: pendingOrders, icon: <Wallet className="w-5 h-5" />, grad: "from-emerald-500/30 via-emerald-500/10 to-transparent", ring: "ring-emerald-400/30" },
                { id: "crypto_orders", label: "Crypto Payments", value: cryptoOrders.length, pending: pendingCrypto, icon: <Bitcoin className="w-5 h-5" />, grad: "from-amber-500/30 via-amber-500/10 to-transparent", ring: "ring-amber-400/30" },
                { id: "bank_orders", label: "Bank Payments", value: bankOrders.length, pending: pendingBank, icon: <Building2 className="w-5 h-5" />, grad: "from-sky-500/30 via-sky-500/10 to-transparent", ring: "ring-sky-400/30" },
                { id: "inbox", label: "Custom Plan Apps", value: applications.length, pending: applications.length, icon: <Sparkles className="w-5 h-5" />, grad: "from-fuchsia-500/30 via-fuchsia-500/10 to-transparent", ring: "ring-fuchsia-400/30" },
              ].map((c) => (
                <button
                  key={c.id}
                  onClick={() => setTab(c.id as any)}
                  className={`group relative overflow-hidden rounded-3xl p-5 text-left border border-white/10 bg-gradient-to-br ${c.grad} backdrop-blur-xl shadow-[0_20px_60px_-20px_rgba(0,0,0,0.6)] hover:-translate-y-1 hover:ring-2 ${c.ring} transition-all`}
                >
                  <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-white/10 blur-3xl opacity-50 group-hover:opacity-80 transition" />
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center text-white">{c.icon}</div>
                    {c.pending > 0 && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-yellow-500/20 text-yellow-300 border border-yellow-400/30 font-semibold">{c.pending} pending</span>
                    )}
                  </div>
                  <p className="text-xs uppercase tracking-wider text-white/60 mb-1">{c.label}</p>
                  <p className="text-3xl font-extrabold text-white"><AnimatedCounter value={c.value} /></p>
                  <p className="mt-2 text-[11px] text-white/50">Click to manage →</p>
                </button>
              ))}
            </div>

            {/* Secondary stats */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {[
                { icon: <Users className="w-5 h-5 text-green-500" />, label: "Total Users", value: totalUsers },
                { icon: <Shield className="w-5 h-5 text-blue-400" />, label: "Free Users", value: freeUsers },
                { icon: <BarChart3 className="w-5 h-5 text-purple-400" />, label: "Paid Users", value: paidUsers },
                { icon: <Shield className="w-5 h-5 text-yellow-400" />, label: "Total Vaults", value: totalVaults },
                { icon: <Clock className="w-5 h-5 text-cyan-400" />, label: "New (24h)", value: last24h },
              ].map((s, i) => (
                <div key={i} className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md">
                  <div className="flex items-center gap-2 mb-2">{s.icon}<span className="text-xs text-white/50">{s.label}</span></div>
                  <p className="text-2xl font-bold"><AnimatedCounter value={s.value} /></p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "orders" && (() => {
          const filteredByDate = filterByRange(planOrders, orderFilter, orderFromDate, orderToDate);
          const filtered = filteredByDate.filter((o) =>
            (orderStatusFilter === "all" || o.status === orderStatusFilter) &&
            (!orderUidFilter.trim() || o.uid?.includes(orderUidFilter.trim()))
          );
          return (
          <div className="space-y-4">
            <h3 className="font-semibold flex items-center gap-2"><ShoppingBag className="w-5 h-5 text-orange-400" /> EasyPaisa Orders ({filtered.length})</h3>

            <div className="p-3 rounded-2xl bg-white/5 border border-white/10 flex flex-wrap items-center gap-2">
              <Filter className="w-4 h-4 text-white/40" />
              {(["all", "today", "yesterday", "7days", "custom"] as FilterRange[]).map((r) => (
                <button key={r} onClick={() => setOrderFilter(r)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${orderFilter === r ? "bg-green-500 text-white" : "bg-white/5 text-white/60 hover:bg-white/10"}`}>
                  {r === "all" ? "All" : r === "today" ? "Today" : r === "yesterday" ? "Yesterday" : r === "7days" ? "Last 7 days" : "Custom"}
                </button>
              ))}
              {orderFilter === "custom" && (
                <div className="flex items-center gap-2 ml-2">
                  <input type="date" value={orderFromDate} onChange={(e) => setOrderFromDate(e.target.value)} className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-xs" />
                  <span className="text-white/40 text-xs">to</span>
                  <input type="date" value={orderToDate} onChange={(e) => setOrderToDate(e.target.value)} className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-xs" />
                </div>
              )}
              <span className="mx-2 h-5 w-px bg-white/10" />
              {(["all", "pending", "approved", "rejected"] as const).map((s) => (
                <button key={s} onClick={() => setOrderStatusFilter(s)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition capitalize ${orderStatusFilter === s ? "bg-blue-500 text-white" : "bg-white/5 text-white/60 hover:bg-white/10"}`}>{s}</button>
              ))}
              <input
                value={orderUidFilter}
                onChange={(e) => setOrderUidFilter(e.target.value.replace(/\D/g, "").slice(0, 8))}
                placeholder="Filter by UID"
                inputMode="numeric"
                className="ml-auto bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs font-mono outline-none w-36"
              />
            </div>

            {filtered.length === 0 && <p className="text-white/40 text-sm">No orders for this filter.</p>}
            {filtered.map((o) => (
              <div key={o.id} className="p-4 rounded-2xl bg-white/5 border border-white/10">
                <div className="flex flex-col md:flex-row gap-4">
                  <img src={o.screenshotUrl} alt="Receipt" onClick={() => setLightbox(o.screenshotUrl)} className="w-full md:w-32 h-32 object-cover rounded-xl cursor-pointer hover:opacity-80 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${o.status === "pending" ? "bg-yellow-500/20 text-yellow-400" : o.status === "approved" ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}`}>{o.status}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 font-semibold">{o.plan}</span>
                      <span className="text-xs text-white/40">{formatDate(o.createdAt)}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-sm">
                      <div><span className="text-white/40">UID:</span> <span className="font-mono">{o.uid}</span></div>
                      <div><span className="text-white/40">Amount:</span> <span className="font-semibold text-green-400">{o.amount} PKR</span></div>
                      <div><span className="text-white/40">Name (Gmail):</span> {o.name}</div>
                      <div className="truncate"><span className="text-white/40">Email:</span> {o.email}</div>
                      <div><span className="text-white/40">EP Name:</span> {o.easypaisaName}</div>
                      <div><span className="text-white/40">EP Number:</span> <span className="font-mono">{o.easypaisaNumber}</span></div>
                    </div>
                    {o.status === "pending" && (
                      <div className="flex gap-2 mt-3">
                        <button onClick={() => approveOrder(o)} className="px-4 py-2 rounded-xl bg-green-500/20 text-green-400 hover:bg-green-500/30 transition flex items-center gap-1.5 text-sm font-semibold"><Check className="w-4 h-4" /> Approve</button>
                        <button onClick={() => rejectOrder(o)} className="px-4 py-2 rounded-xl bg-red-500/20 text-red-400 hover:bg-red-500/30 transition flex items-center gap-1.5 text-sm font-semibold"><X className="w-4 h-4" /> Reject</button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
          );
        })()}

        {(tab === "crypto_orders" || tab === "bank_orders") && (() => {
          const isCrypto = tab === "crypto_orders";
          const allOrders: any[] = isCrypto ? cryptoOrders : bankOrders;
          const filtered = filterByRange(allOrders, orderFilter, orderFromDate, orderToDate);
          const todayCount = filterByRange(allOrders, "today").length;
          const userByUid = (firebaseUid: string) => users.find((u) => u.uid === firebaseUid);
          return (
            <div className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <h3 className="font-semibold flex items-center gap-2">
                  {isCrypto ? <Bitcoin className="w-5 h-5 text-emerald-400" /> : <Building2 className="w-5 h-5 text-blue-400" />}
                  {isCrypto ? "Crypto" : "Bank"} Payments ({filtered.length})
                </h3>
                <span className="text-xs px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-semibold">
                  Today: {todayCount} {todayCount === 1 ? "Request" : "Requests"}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-white/5 border border-white/10 flex flex-wrap items-center gap-2">
                <Filter className="w-4 h-4 text-white/40" />
                {(["all", "today", "yesterday", "7days", "custom"] as FilterRange[]).map((r) => (
                  <button key={r} onClick={() => setOrderFilter(r)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${orderFilter === r ? "bg-green-500 text-white" : "bg-white/5 text-white/60 hover:bg-white/10"}`}>
                    {r === "all" ? "All" : r === "today" ? "Today" : r === "yesterday" ? "Yesterday" : r === "7days" ? "Last 7 days" : "Custom"}
                  </button>
                ))}
                {orderFilter === "custom" && (
                  <div className="flex items-center gap-2 ml-2">
                    <input type="date" value={orderFromDate} onChange={(e) => setOrderFromDate(e.target.value)} className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-xs" />
                    <span className="text-white/40 text-xs">to</span>
                    <input type="date" value={orderToDate} onChange={(e) => setOrderToDate(e.target.value)} className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-xs" />
                  </div>
                )}
              </div>
              {filtered.length === 0 && <p className="text-white/40 text-sm">No orders for this filter.</p>}
              {filtered.map((o) => {
                const u = userByUid(o.firebaseUid);
                const isBlocked = !!u?.blocked;
                const dt = fmtDateTime(o.createdAt);
                
                // Fix: Define display image for Bank Orders (receiptUrl || screenshotUrl)
                const displayImage = isCrypto ? o.screenshotUrl : (o.receiptUrl || o.screenshotUrl);

                return (
                  <div key={o.id} className={`p-4 rounded-2xl border ${isBlocked ? "bg-red-500/5 border-red-500/30" : "bg-white/5 border-white/10"}`}>
                    <div className="flex flex-col md:flex-row gap-4">
                      <img src={displayImage} alt="Receipt" onClick={() => setLightbox(displayImage)}
                        className="w-full md:w-32 h-32 object-cover rounded-xl cursor-pointer hover:opacity-80 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${o.status === "pending" ? "bg-yellow-500/20 text-yellow-400" : o.status === "approved" ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}`}>{o.status}</span>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 font-semibold">{o.plan}</span>
                          {isBlocked && <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/30 text-red-300 font-semibold flex items-center gap-1"><Ban className="w-3 h-3" /> Blocked</span>}
                          <span className="text-xs text-white/40">{dt.day}, {dt.date} • {dt.time}</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-sm">
                          <div><span className="text-white/40">Name:</span> {o.name}</div>
                          <div className="truncate"><span className="text-white/40">Email:</span> {o.email}</div>
                          <div><span className="text-white/40">Amount:</span> <span className="font-semibold text-emerald-400">${o.amount} USD</span></div>
                          {isCrypto && <div className="truncate"><span className="text-white/40">TXID:</span> <span className="font-mono text-xs">{o.txid}</span></div>}
                          {!isCrypto && <div><span className="text-white/40">Sender:</span> {o.senderName}</div>}
                          {isCrypto && <div><span className="text-white/40">Coin:</span> {o.coin}</div>}
                        </div>
                        <div className="flex gap-2 mt-3 flex-wrap">
                          {o.status === "pending" && (
                            <>
                              <button onClick={() => approveGenericOrder(isCrypto ? "crypto_orders" : "bank_orders", o)} className="px-4 py-2 rounded-xl bg-green-500/20 text-green-400 hover:bg-green-500/30 transition flex items-center gap-1.5 text-sm font-semibold"><Check className="w-4 h-4" /> Approve</button>
                              <button onClick={() => rejectGenericOrder(isCrypto ? "crypto_orders" : "bank_orders", o)} className="px-4 py-2 rounded-xl bg-red-500/20 text-red-400 hover:bg-red-500/30 transition flex items-center gap-1.5 text-sm font-semibold"><X className="w-4 h-4" /> Reject</button>
                            </>
                          )}
                          {u && (
                            <button
                              onClick={() => toggleBlockUser(o.firebaseUid, isBlocked)}
                              className={`px-4 py-2 rounded-xl transition flex items-center gap-1.5 text-sm font-semibold ${isBlocked ? "bg-white/10 text-white/70 hover:bg-white/20" : "bg-red-600/30 text-red-300 hover:bg-red-600/50"}`}>
                              {isBlocked ? <><UserCheck className="w-4 h-4" /> Unblock User</> : <><Ban className="w-4 h-4" /> Block User</>}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}

        {tab === "crypto_edit" && (
          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 max-w-lg space-y-3">
            <h3 className="font-semibold mb-2 flex items-center gap-2"><Bitcoin className="w-5 h-5 text-emerald-400" /> Crypto Payment Settings</h3>
            <p className="text-xs text-white/50 mb-2">Only ONE active coin at a time. Changes apply in real-time.</p>
            <div>
              <label className="text-xs text-white/50 mb-1 block">Coin Name</label>
              <input value={coinName} onChange={(e) => setCoinName(e.target.value)} placeholder="USDT (TRC20)" className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none" />
            </div>
            <div>
              <label className="text-xs text-white/50 mb-1 block">Network Type</label>
              <input value={networkType} onChange={(e) => setNetworkType(e.target.value)} placeholder="TRC20" className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none" />
            </div>
            <div>
              <label className="text-xs text-white/50 mb-1 block">Wallet Address</label>
              <input value={walletAddress} onChange={(e) => setWalletAddress(e.target.value)} placeholder="T..." className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm font-mono outline-none" />
            </div>
            <div>
              <label className="text-xs text-white/50 mb-1 block flex items-center gap-1"><QrCode className="w-3 h-3" /> QR Code Image</label>
              <div className="flex items-center gap-3">
                {qrUrl ? (
                  <img src={qrUrl} alt="QR" className="w-24 h-24 rounded-xl bg-white p-2 object-contain" />
                ) : (
                  <div className="w-24 h-24 rounded-xl bg-white/5 border border-dashed border-white/20 flex items-center justify-center text-[10px] text-white/30">No QR</div>
                )}
                <label className="flex-1 cursor-pointer p-3 rounded-xl bg-white/5 border border-dashed border-white/20 hover:border-emerald-500/50 text-center text-xs">
                  <Upload className="w-4 h-4 mx-auto mb-1 text-white/40" />
                  {qrUploading ? "Uploading..." : "Upload QR (Cloudinary)"}
                  <input type="file" accept="image/*" hidden onChange={(e) => onQrFile(e.target.files?.[0] || null)} />
                </label>
              </div>
            </div>
            <button onClick={saveCryptoSettings} disabled={cryptoSaving} className="px-6 py-2.5 rounded-xl font-semibold text-white" style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}>
              {cryptoSaving ? "Saving..." : "Update Payment Details"}
            </button>
          </div>
        )}

        {tab === "bank_edit" && (
          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 max-w-lg space-y-3">
            <h3 className="font-semibold mb-2 flex items-center gap-2"><Building2 className="w-5 h-5 text-blue-400" /> Bank Payment Settings</h3>
            <div className="flex items-center justify-between bg-black/30 p-3 rounded-xl">
              <div>
                <p className="text-sm font-semibold">{bankEnabled ? "🟢 Bank option visible to users" : "⚫ Bank option hidden"}</p>
                <p className="text-[11px] text-white/40">Toggle visibility on the user payment page.</p>
              </div>
              <button onClick={() => setBankEnabled(!bankEnabled)} className={`relative w-14 h-7 rounded-full transition ${bankEnabled ? "bg-blue-500" : "bg-white/20"}`}>
                <span className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${bankEnabled ? "translate-x-7" : ""}`} />
              </button>
            </div>
            <div>
              <label className="text-xs text-white/50 mb-1 block">Holder Name</label>
              <input value={bankHolder} onChange={(e) => setBankHolder(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none" />
            </div>
            <div>
              <label className="text-xs text-white/50 mb-1 block">IBAN</label>
              <input value={bankIban} onChange={(e) => setBankIban(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm font-mono outline-none" />
            </div>
            <div>
              <label className="text-xs text-white/50 mb-1 block">SWIFT Code</label>
              <input value={bankSwift} onChange={(e) => setBankSwift(e.target.value)} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm font-mono outline-none" />
            </div>
            <button onClick={saveBankSettings} disabled={bankSaving} className="px-6 py-2.5 rounded-xl font-semibold text-white" style={{ background: "linear-gradient(135deg, #3b82f6, #2563eb)" }}>
              {bankSaving ? "Saving..." : "Save Bank Details"}
            </button>
          </div>
        )}

        {tab === "payment" && (
          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 max-w-lg">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><Settings className="w-5 h-5 text-green-500" /> EasyPaisa Receiver Settings</h3>
            <div className="space-y-3 mb-4">
              <div>
                <label className="text-xs text-white/50 mb-1 block">Receiver Name</label>
                <input value={recvName} onChange={(e) => setRecvName(e.target.value)} placeholder="Account holder name" className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none" />
              </div>
              <div>
                <label className="text-xs text-white/50 mb-1 block">Receiver Number</label>
                <input value={recvNumber} onChange={(e) => setRecvNumber(e.target.value)} placeholder="03XX-XXXXXXX" className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none font-mono" />
              </div>
            </div>
            <button onClick={savePayment} disabled={paySaving} className="px-6 py-2 rounded-xl font-semibold text-white" style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)" }}>{paySaving ? "Saving..." : "Save"}</button>
          </div>
        )}

        {tab === "cloudinary" && (
          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 max-w-lg">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><Cloud className="w-5 h-5 text-blue-400" /> Cloudinary Upload Config</h3>
            <p className="text-xs text-white/50 mb-3">All payment screenshots upload to this Cloudinary account using preset <code className="bg-white/10 px-1.5 py-0.5 rounded">privacy_unsigned</code>.</p>
            <label className="text-xs text-white/50 mb-1 block">Cloud Name</label>
            <input value={cloudName} onChange={(e) => setCloudName(e.target.value)} placeholder="your-cloud-name" className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none mb-4" />
            <button onClick={saveCloudinary} disabled={cloudSaving} className="px-6 py-2 rounded-xl font-semibold text-white" style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)" }}>{cloudSaving ? "Saving..." : "Save"}</button>
          </div>
        )}

        {tab === "tutorials" && (
          <div className="space-y-5 max-w-3xl">
            <div className="p-5 rounded-2xl bg-white/5 border border-white/10">
              <h3 className="font-semibold mb-4 flex items-center gap-2"><Video className="w-5 h-5 text-purple-400" /> Add Tutorial</h3>
              <div className="space-y-3">
                <input value={tTitle} onChange={(e) => setTTitle(e.target.value)} placeholder="Title" className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none" />
                <input value={tThumb} onChange={(e) => setTThumb(e.target.value)} placeholder="Thumbnail URL (image)" className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none" />
                <div>
                  <label className="text-xs text-white/50 mb-1 block">🇬🇧 English Video URL</label>
                  <input value={tVideoEn} onChange={(e) => setTVideoEn(e.target.value)} placeholder="https://... (.mp4 / .webm)" className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none" />
                </div>
                <div>
                  <label className="text-xs text-white/50 mb-1 block">🇵🇰 Urdu Video URL</label>
                  <input value={tVideoUr} onChange={(e) => setTVideoUr(e.target.value)} placeholder="https://... (.mp4 / .webm)" className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none" />
                </div>
                <p className="text-[11px] text-white/40">At least one video URL is required. Users will be asked to choose a language before playback.</p>
                <button onClick={addTutorial} disabled={tSaving} className="px-6 py-2 rounded-xl font-semibold text-white" style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)" }}>{tSaving ? "Adding..." : "Add Tutorial"}</button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {tutorials.map((t) => (
                <div key={t.id} className="p-3 rounded-2xl bg-white/5 border border-white/10">
                  {t.thumbnail && <img src={t.thumbnail} alt="" className="w-full h-32 object-cover rounded-xl mb-2" />}
                  <p className="font-semibold text-sm mb-1 line-clamp-2">{t.title}</p>
                  <div className="flex flex-wrap gap-1 mb-2">
                    {(t.videoUrlEn || t.videoUrl) && <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300">EN</span>}
                    {t.videoUrlUr && <span className="text-[10px] px-2 py-0.5 rounded-full bg-green-500/20 text-green-300">UR</span>}
                  </div>
                  <button onClick={() => deleteTutorial(t.id)} className="px-3 py-1.5 rounded-lg bg-red-500/20 text-red-400 text-xs flex items-center gap-1 hover:bg-red-500/30"><Trash2 className="w-3 h-3" /> Delete</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "users" && (() => {
          const userVaultCount = (uid: string) => vaults.filter((v) => v.ownerId === uid).length;
          return (
          <div className="space-y-6">
            {/* Search by UID */}
            <div className="p-5 rounded-3xl bg-gradient-to-br from-white/5 to-white/[0.02] border border-white/10 backdrop-blur-xl">
              <h3 className="font-semibold mb-3 flex items-center gap-2"><Search className="w-5 h-5 text-blue-400" /> Find User by UID / Email</h3>
              <div className="flex gap-2 flex-wrap">
                <input
                  value={searchUid}
                  onChange={(e) => setSearchUid(e.target.value)}
                  placeholder="8-digit UID or email"
                  className="flex-1 min-w-[200px] bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm font-mono outline-none"
                  onKeyDown={(e) => e.key === "Enter" && findUserByUid()}
                />
                <button onClick={findUserByUid} className="px-5 py-2.5 rounded-xl font-semibold text-white text-sm flex items-center gap-2" style={{ background: "linear-gradient(135deg, #3b82f6, #1d4ed8)" }}>
                  <Search className="w-4 h-4" /> Search
                </button>
                {searchedUser && (
                  <button onClick={() => { setSearchedUser(null); setSearchUid(""); setCustomCredits(""); }} className="px-3 py-2.5 rounded-xl bg-white/5 text-white/60 text-sm">Clear</button>
                )}
              </div>

              {searchedUser && (() => {
                const u = searchedUser;
                const vCount = userVaultCount(u.uid);
                const isBlocked = !!u.blocked;
                return (
                  <div className="mt-5 p-5 rounded-2xl bg-black/30 border border-white/10 animate-[fadeIn_.4s_ease]">
                    <div className="flex items-start gap-4 flex-wrap">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-fuchsia-500 flex items-center justify-center text-xl font-bold">
                        {(u.displayName || u.email || "?").charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-[200px]">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <h4 className="font-bold text-lg">{u.displayName || "—"}</h4>
                          {u.isAdmin && <span className="text-[10px] px-2 py-0.5 rounded-full bg-yellow-500/20 text-yellow-300 border border-yellow-400/30">ADMIN</span>}
                          {isBlocked
                            ? <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-400/30 font-semibold">🚫 Blocked</span>
                            : <span className="text-[10px] px-2 py-0.5 rounded-full bg-green-500/20 text-green-300 border border-green-400/30 font-semibold">● Active</span>}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm mt-3">
                          <div className="flex items-center gap-2 text-white/70"><IdCard className="w-3.5 h-3.5 text-white/40" /> UID: <span className="font-mono">{u.numericUid || "-"}</span></div>
                          <div className="flex items-center gap-2 text-white/70 truncate"><Mail className="w-3.5 h-3.5 text-white/40" /> {u.email}</div>
                          <div className="flex items-center gap-2 text-white/70"><Calendar className="w-3.5 h-3.5 text-white/40" /> Joined: {formatDate(u.createdAt)}</div>
                          <div className="flex items-center gap-2 text-white/70"><Shield className="w-3.5 h-3.5 text-white/40" /> Vaults: <span className="font-semibold">{vCount}</span></div>
                          <div className="flex items-center gap-2 text-white/70"><Wallet className="w-3.5 h-3.5 text-white/40" /> Credits: <span className="font-semibold">{u.credits}</span></div>
                          <div className="flex items-center gap-2 text-white/70"><Star className="w-3.5 h-3.5 text-white/40" /> Plan: <span className="font-semibold">{u.planName}</span></div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap gap-2">
                      <button
                        onClick={() => toggleBlockUser(u.uid, isBlocked)}
                        className={`px-4 py-2 rounded-xl flex items-center gap-2 text-sm font-semibold transition ${isBlocked ? "bg-white/10 text-white hover:bg-white/20" : "bg-red-500/20 text-red-300 hover:bg-red-500/30"}`}
                      >
                        {isBlocked ? <><UserCheck className="w-4 h-4" /> Unblock User</> : <><Ban className="w-4 h-4" /> Block User</>}
                      </button>
                    </div>

                    <div className="mt-5 p-4 rounded-2xl bg-gradient-to-br from-fuchsia-500/10 to-purple-700/10 border border-fuchsia-400/20">
                      <p className="text-sm font-semibold mb-2 flex items-center gap-2"><Star className="w-4 h-4 text-fuchsia-300" /> Activate Custom Plan</p>
                      <div className="flex gap-2 flex-wrap">
                        <input
                          type="number"
                          value={customCredits}
                          onChange={(e) => setCustomCredits(e.target.value)}
                          placeholder="Credits (e.g. 5000)"
                          className="flex-1 min-w-[160px] bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm outline-none"
                        />
                        <button
                          onClick={activateCustomPlan}
                          disabled={activatingCustom}
                          className="px-5 py-2 rounded-xl font-semibold text-white text-sm flex items-center gap-2"
                          style={{ background: "linear-gradient(135deg, #d946ef, #9333ea)" }}
                        >
                          <Sparkles className="w-4 h-4" /> {activatingCustom ? "Activating..." : "Activate"}
                        </button>
                      </div>
                      <p className="text-[11px] text-white/40 mt-2">Adds Custom plan with the credits above for 30 days.</p>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Full table */}
            <div className="overflow-x-auto">
              <h3 className="font-semibold mb-3 flex items-center gap-2"><Users className="w-5 h-5 text-green-400" /> All Users ({users.length})</h3>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-white/40 text-left border-b border-white/10">
                    <th className="py-3 px-2">UID</th><th className="py-3 px-2">Name</th><th className="py-3 px-2">Email</th><th className="py-3 px-2">Plan</th><th className="py-3 px-2">Credits</th><th className="py-3 px-2">Status</th><th className="py-3 px-2">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.uid} className="border-b border-white/5 hover:bg-white/5 cursor-pointer" onClick={() => { setSearchedUser(u); setSearchUid(u.numericUid || ""); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                      <td className="py-3 px-2 font-mono text-xs text-white/40">{u.numericUid || "-"}</td>
                      <td className="py-3 px-2 text-white/70">{u.displayName || "-"}</td>
                      <td className="py-3 px-2 text-white/70">{u.email}</td>
                      <td className="py-3 px-2"><span className={`text-xs px-2 py-0.5 rounded-full ${u.planName === "Free Trial" || u.planName === "No Trial" || u.planName === "Free" ? "bg-white/10 text-white/50" : u.planName === "Elite" ? "bg-yellow-500/20 text-yellow-400" : u.planName === "Custom" ? "bg-purple-500/20 text-purple-400" : "bg-green-500/20 text-green-400"}`}>{u.planName}</span></td>
                      <td className="py-3 px-2">{u.credits}</td>
                      <td className="py-3 px-2">{u.blocked ? <span className="text-xs text-red-400">Blocked</span> : <span className="text-xs text-green-400">Active</span>}</td>
                      <td className="py-3 px-2 text-xs text-white/40">{formatDate(u.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <style>{`@keyframes fadeIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}`}</style>
          </div>
          );
        })()}

        {tab === "announce" && (
          <div className="p-5 rounded-2xl bg-white/5 border border-white/10 max-w-lg">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><Megaphone className="w-5 h-5 text-green-500" /> Global Announcement</h3>
            <div className="flex items-center gap-3 mb-4 bg-white/5 p-3 rounded-xl">
              <input type="checkbox" checked={annEnabled} onChange={(e) => setAnnEnabled(e.target.checked)} className="accent-green-500 w-4 h-4" />
              <label className="text-sm text-white/70">Enable announcement</label>
            </div>
            <textarea value={annText} onChange={(e) => setAnnText(e.target.value)} placeholder="Announcement message..." rows={3} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm outline-none resize-none mb-3" />
            <input type="url" value={annUrl} onChange={(e) => setAnnUrl(e.target.value)} placeholder="https://... (optional)" className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm outline-none mb-4" />
            <button onClick={saveAnnouncement} disabled={annSaving} className="px-6 py-2 rounded-xl font-semibold text-white" style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)" }}>{annSaving ? "Saving..." : "Save"}</button>
          </div>
        )}

        {tab === "custom" && (
          <div className="max-w-lg">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><MessageSquare className="w-5 h-5 text-purple-400" /> Custom Plan / Message</h3>
            {cpStep === 1 && (
              <div className="p-5 rounded-2xl bg-white/5 border border-white/10">
                <label className="text-sm font-medium mb-2 block">Enter User UID (8-digit)</label>
                <div className="flex gap-2">
                  <input value={cpUid} onChange={(e) => setCpUid(e.target.value)} placeholder="e.g. 12345678" maxLength={8} className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm outline-none font-mono" />
                  <button onClick={lookupUser} className="px-4 py-2 rounded-xl bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 transition flex items-center gap-2"><Search className="w-4 h-4" /> Find</button>
                </div>
              </div>
            )}
            {cpStep === 2 && cpUser && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                  <p className="text-sm text-white/70 mb-1">Email: <span className="text-white">{cpUser.email}</span></p>
                  <p className="text-sm text-white/70">Current Plan: <span className="text-white">{cpUser.planName}</span></p>
                </div>
                <div className="p-5 rounded-2xl bg-white/5 border border-white/10 space-y-4">
                  <div><label className="text-xs text-white/50 mb-1 block">Credit Amount</label><input type="number" value={cpCredits} onChange={(e) => setCpCredits(e.target.value)} placeholder="e.g. 5000" className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm outline-none" /></div>
                  <div><label className="text-xs text-white/50 mb-1 block">Custom Message *</label><textarea value={cpMessage} onChange={(e) => setCpMessage(e.target.value)} placeholder="Message to user..." rows={4} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm outline-none resize-none" /></div>
                  <div className="flex items-center gap-3 bg-white/5 p-3 rounded-xl">
                    <input type="checkbox" checked={cpVerify} onChange={(e) => setCpVerify(e.target.checked)} className="accent-green-500 w-4 h-4" />
                    <label className="text-sm text-white/70">Enable Verify (allows plan activation)</label>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => { setCpStep(1); setCpUser(null); }} className="flex-1 py-2 rounded-xl bg-white/5 text-white/50 text-sm">Back</button>
                    <button onClick={sendCustomMessage} disabled={cpSending} className="flex-1 py-2 rounded-xl font-semibold text-white text-sm flex items-center justify-center gap-2" style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)" }}>
                      <Send className="w-4 h-4" /> {cpSending ? "Sending..." : "Send Message"}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === "features" && (
          <div className="space-y-5 max-w-lg">
            <div className={`p-5 rounded-2xl border ${maintenanceEnabled ? "bg-red-500/10 border-red-500/30" : "bg-white/5 border-white/10"}`}>
              <h3 className="font-semibold mb-1 flex items-center gap-2">
                {maintenanceEnabled ? "🔒" : "🟢"} Working Mode (Global Maintenance)
              </h3>
              <p className="text-xs text-white/50 mb-4">
                When ON, the entire website is locked behind a maintenance screen for all non-admin users. Their progress is saved and auto-restored when you turn it OFF.
              </p>
              <div className="flex items-center justify-between bg-black/30 p-3 rounded-xl">
                <div>
                  <p className="text-sm font-semibold">{maintenanceEnabled ? "🔴 Site is LOCKED" : "🟢 Site is LIVE"}</p>
                  <p className="text-[11px] text-white/40">Changes apply instantly to all users.</p>
                </div>
                <button
                  onClick={() => toggleMaintenance(!maintenanceEnabled)}
                  disabled={maintenanceSaving}
                  role="switch"
                  aria-checked={maintenanceEnabled}
                  className={`relative w-14 h-7 rounded-full transition ${maintenanceEnabled ? "bg-red-500" : "bg-white/20"}`}
                >
                  <span className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${maintenanceEnabled ? "translate-x-7" : ""}`} />
                </button>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white/5 border border-white/10">
              <h3 className="font-semibold mb-4">Feature Toggles</h3>
              <div className="flex items-center gap-3 mb-4 bg-white/5 p-3 rounded-xl">
                <input type="checkbox" checked={secretMsgEnabled} onChange={(e) => setSecretMsgEnabled(e.target.checked)} className="accent-green-500 w-4 h-4" />
                <label className="text-sm text-white/70">Secret Message System (ON/OFF)</label>
              </div>
              <button onClick={saveFeatures} disabled={featureSaving} className="px-6 py-2 rounded-xl font-semibold text-white" style={{ background: "linear-gradient(135deg, #22c55e, #16a34a)" }}>{featureSaving ? "Saving..." : "Save"}</button>
            </div>
          </div>
        )}

        {tab === "ba" && <BlockedAppeals />}

        {tab === "ub" && <UserBlock />}

        {tab === "cqr" && <CQRManager />}

        {tab === "inbox" && (() => {
          const filteredByDate = applyDateFilter(applications, appFilter, (a: any) => {
            const t = a.joinDate || a.createdAt;
            return t?.toDate?.() || (t?.seconds ? new Date(t.seconds * 1000) : null);
          });
          const filteredApps = filteredByDate.filter((a) => !appUidFilter.trim() || (a.uid?.includes(appUidFilter.trim())));
          const copy = (text: string, label: string) => {
            if (!text) return;
            navigator.clipboard.writeText(text).then(() => toast.success(`${label} copied`));
          };
          return (
          <div>
            <h3 className="font-semibold mb-4 flex items-center gap-2"><Inbox className="w-5 h-5 text-blue-400" /> Custom Plan Applications ({filteredApps.length})</h3>
            <DateRangeFilter value={appFilter} onChange={setAppFilter} />
            <div className="p-3 rounded-2xl bg-white/5 border border-white/10 mb-4 flex items-center gap-2">
              <Filter className="w-4 h-4 text-white/40" />
              <input
                value={appUidFilter}
                onChange={(e) => setAppUidFilter(e.target.value.replace(/\D/g, "").slice(0, 8))}
                placeholder="Filter by UID"
                inputMode="numeric"
                className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-xs font-mono outline-none"
              />
            </div>
            {filteredApps.length === 0 && <p className="text-white/40 text-sm py-8 text-center">No applications.</p>}
            <div className="space-y-3">
              {filteredApps.map((app) => (
                <div key={app.id} className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md">
                  <div className="flex items-start justify-between gap-2 mb-3 flex-wrap">
                    <div className="flex items-center gap-2 text-xs">
                      <IdCard className="w-3.5 h-3.5 text-white/40" />
                      <span className="text-white/40">UID:</span>
                      <span className="font-mono text-white">{app.uid}</span>
                      <button onClick={() => copy(app.uid, "UID")} className="p-1 rounded hover:bg-white/10 transition" aria-label="Copy UID">
                        <Copy className="w-3 h-3 text-white/50" />
                      </button>
                    </div>
                    {(() => {
                      const t = (app as any).joinDate || (app as any).createdAt;
                      const d = t?.toDate?.() || (t?.seconds ? new Date(t.seconds * 1000) : null);
                      return d ? <span className="text-[10px] text-white/40 flex items-center gap-1"><Calendar className="w-3 h-3" /> {d.toLocaleString()}</span> : null;
                    })()}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div><span className="text-white/40">Name:</span> {app.fullName}</div>
                    <div><span className="text-white/40">Company:</span> {app.companyName || "-"}</div>
                    <div><span className="text-white/40">Credits:</span> {app.creditsRequired}</div>
                    <div className="col-span-2 flex items-center gap-2 flex-wrap">
                      <span className="text-white/40">Email:</span>
                      <span className="break-all">{app.gmail}</span>
                      {app.gmail && (
                        <button onClick={() => copy(app.gmail, "Email")} className="p-1 rounded hover:bg-white/10 transition">
                          <Copy className="w-3 h-3 text-white/50" />
                        </button>
                      )}
                    </div>
                    {app.description && <div className="col-span-2 mt-1 p-2 rounded-lg bg-white/5 text-white/70 text-xs">{app.description}</div>}
                    {(app.qrDesignImageUrl || app.logoImageUrl) && (
                      <div className="col-span-2 mt-2 grid grid-cols-2 gap-2">
                        {app.qrDesignImageUrl && (
                          <div className="rounded-xl bg-white/5 border border-white/10 p-2">
                            <p className="text-[10px] uppercase tracking-wider text-white/40 mb-1.5">QR Design</p>
                            <img src={app.qrDesignImageUrl} alt="QR design" onClick={() => setLightbox(app.qrDesignImageUrl!)} className="w-full h-32 object-contain rounded-lg cursor-zoom-in bg-white" />
                            <a href={app.qrDesignImageUrl} download target="_blank" rel="noreferrer" className="mt-1.5 block text-center text-[11px] py-1 rounded-lg bg-white/10 hover:bg-white/20">Download</a>
                          </div>
                        )}
                        {app.logoImageUrl && (
                          <div className="rounded-xl bg-white/5 border border-white/10 p-2">
                            <p className="text-[10px] uppercase tracking-wider text-white/40 mb-1.5">Logo</p>
                            <img src={app.logoImageUrl} alt="Logo" onClick={() => setLightbox(app.logoImageUrl!)} className="w-full h-32 object-contain rounded-lg cursor-zoom-in bg-white" />
                            <a href={app.logoImageUrl} download target="_blank" rel="noreferrer" className="mt-1.5 block text-center text-[11px] py-1 rounded-lg bg-white/10 hover:bg-white/20">Download</a>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
          );
        })()}
      </div>

      {/* Lightbox */}
      {lightbox && (
        <div onClick={() => setLightbox("")} className="fixed inset-0 z-[9999] bg-black/95 flex items-center justify-center p-4 cursor-pointer">
          <img src={lightbox} alt="Receipt full" className="max-h-full max-w-full rounded-xl" />
          <button className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white"><X className="w-5 h-5" /></button>
        </div>
      )}
    </div>
  );
};

export default Admin;
