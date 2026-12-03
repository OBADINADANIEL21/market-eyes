import { Component, Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SettingsProvider, useSettings } from "./context/SettingsContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import { supabase } from "./lib/supabase";
import { syncOfflineQueue } from "./lib/offlineQueue";
import { useSiteSettings } from "./hooks/useSiteSettings";
import IntroScreen from "./components/IntroScreen";
import TimedPopupAd from "./components/TimedPopupAd";
import AdSenseUnit from "./components/AdSenseUnit";

const Home = lazy(() => import("./components/Home"));
const Search = lazy(() => import("./components/Search"));
const Compare = lazy(() => import("./components/Compare"));
const BulkCompare = lazy(() => import("./components/BulkCompare"));
const PriceBrief = lazy(() => import("./components/PriceBrief"));
const HeatMap = lazy(() => import("./components/HeatMap"));
const SeasonCalendar = lazy(() => import("./components/SeasonCalendar"));
const Report = lazy(() => import("./components/Report"));
const Auth = lazy(() => import("./components/Auth"));
const Markets = lazy(() => import("./components/Markets"));
const Seller = lazy(() => import("./components/Seller"));
const Pending = lazy(() => import("./components/Pending"));
const Messages = lazy(() => import("./components/Messages"));
const Chat = lazy(() => import("./components/Chat"));
const Profile = lazy(() => import("./components/Profile"));
const PendingSync = lazy(() => import("./components/PendingSync"));
const VerifiedSellers = lazy(() => import("./components/VerifiedSellers"));
const AdminDashboard = lazy(() => import("./components/AdminDashboard"));

const pages = {
  home: { labelKey: "nav.home", label: "Home", icon: "🏠", component: Home, path: "/" },
  markets: { labelKey: "nav.markets", label: "Markets", icon: "🛍️", component: Markets, path: "/markets" },
  search: { labelKey: "nav.search", label: "Search Prices", icon: "🔎", component: Search, path: "/search" },
  compare: { labelKey: "nav.compare", label: "Compare", icon: "⚖️", component: Compare, path: "/compare" },
  bulk: { labelKey: "nav.compare", label: "Bulk compare", icon: "🧺", component: BulkCompare, path: "/compare-bulk" },
  brief: { labelKey: "nav.home", label: "Daily brief", icon: "📰", component: PriceBrief, path: "/brief" },
  heatmap: { labelKey: "nav.markets", label: "Market heat map", icon: "🗺️", component: HeatMap, path: "/heat-map" },
  seasons: { labelKey: "nav.markets", label: "Season calendar", icon: "🗓️", component: SeasonCalendar, path: "/season" },
  report: { labelKey: "nav.report", label: "Report", icon: "📝", component: Report, path: "/report" },
  auth: { labelKey: "nav.auth", label: "Log in", icon: "🔐", component: Auth, path: "/auth" },
  seller: { labelKey: "nav.seller", label: "Seller", icon: "🏪", component: Seller, path: "/seller", protected: true },
  sellers: { labelKey: "nav.sellers", label: "Top Sellers", icon: "⭐", component: VerifiedSellers, path: "/sellers" },
  pending: { labelKey: "nav.pending", label: "Review", icon: "✅", component: Pending, path: "/pending", protected: true },
  messages: { labelKey: "nav.messages", label: "Messages", icon: "💬", component: Messages, path: "/messages", protected: true },
  chat: { labelKey: "nav.messages", label: "Chat", icon: "💬", component: Chat, path: "/chat", protected: true },
  profile: { labelKey: "nav.profile", label: "Profile", icon: "👤", component: Profile, path: "/profile", protected: true },
  settings: { labelKey: "nav.profile", label: "Settings", icon: "⚙️", component: Profile, path: "/settings", protected: true },
  "pending-sync": { labelKey: "nav.sync", label: "Pending sync", icon: "⏳", component: PendingSync, path: "/pending-sync", protected: true },
  admin: { labelKey: "nav.admin", label: "Admin", icon: "🛡️", component: AdminDashboard, path: "/admin", protected: true, admin: true },
};

function routeFromLocation() {
  const hashParams = new URLSearchParams(window.location.hash.slice(1));
  if (hashParams.get("type") === "recovery") {
    return { page: "auth", chatId: null, authMode: "update", query: "" };
  }
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  const chatMatch = path.match(/^\/chat\/([^/]+)$/);
  if (chatMatch) return { page: "chat", chatId: decodeURIComponent(chatMatch[1]), query: "" };
  const entry = Object.entries(pages).find(([, page]) => page.path === path);
  const page = entry?.[0] ?? "home";
  return {
    page,
    chatId: null,
    authMode: null,
    query: page === "search" ? new URLSearchParams(window.location.search).get("q") ?? "" : "",
  };
}

class PageErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error("Page failed to load:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div role="alert" className="mx-auto max-w-lg p-8 text-center">
          <h1 className="text-xl font-bold">This page could not load.</h1>
          <p className="mt-2 text-gray-600">Check your connection, then reload the page.</p>
          <button type="button" className="mt-5 rounded-xl bg-brand px-5 py-3 font-bold text-white" onClick={() => window.location.reload()}>
            Reload page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function Shell() {
  const { mama } = useSettings();
  const { user, profile, loading } = useAuth();
  const siteSettings = useSiteSettings();
  const [route, setRoute] = useState(routeFromLocation);
  const [online, setOnline] = useState(navigator.onLine);
  const [slowNetwork, setSlowNetwork] = useState(false);
  const [toast, setToast] = useState("");
  const [unreadCount, setUnreadCount] = useState(0);
  const [missedCallCount, setMissedCallCount] = useState(0);
  const [introChecked, setIntroChecked] = useState(false);
  const [introVisible, setIntroVisible] = useState(false);
  const introInitialized = useRef(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState(() => routeFromLocation().query);
  const page = route.page;
  const closeIntro = useCallback(() => setIntroVisible(false), []);

  useEffect(() => {
    document.getElementById("startup-splash")?.remove();
  }, []);

  const navigate = (nextPage, params = {}) => {
    const item = pages[nextPage] ?? pages.home;
    const path = nextPage === "chat" && params.chatId
      ? `/chat/${encodeURIComponent(params.chatId)}`
      : item.path;
    const query = nextPage === "search" ? (params.query ?? globalSearchQuery).trim() : "";
    const destination = nextPage === "search" && query ? `${path}?q=${encodeURIComponent(query)}` : path;
    if (`${window.location.pathname}${window.location.search}` !== destination) window.history.pushState({}, "", destination);
    if (nextPage === "search") setGlobalSearchQuery(query);
    setRoute({ page: nextPage, chatId: params.chatId ?? null, authMode: null, query });
  };

  const updateSearchQuery = (query) => {
    setGlobalSearchQuery(query);
    if (page === "search") {
      const destination = query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : "/search";
      window.history.replaceState({}, "", destination);
      setRoute((current) => ({ ...current, query }));
    }
  };

  useEffect(() => {
    const onPopState = () => {
      const nextRoute = routeFromLocation();
      setGlobalSearchQuery(nextRoute.query);
      setRoute(nextRoute);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (pages[page]?.protected && !loading && !user) navigate("auth");
  }, [page, loading, user]);

  useEffect(() => {
    if (loading || siteSettings.loading || introInitialized.current) return;
    introInitialized.current = true;
    setIntroVisible(Boolean(siteSettings.intro_enabled && profile?.show_intro_on_start !== false));
    setIntroChecked(true);
  }, [loading, profile?.show_intro_on_start, siteSettings.intro_enabled, siteSettings.loading]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [page, route.chatId]);

  useEffect(() => {
    const connection = navigator.connection;
    const updateNetwork = () => {
      setOnline(navigator.onLine);
      setSlowNetwork(["slow-2g", "2g"].includes(connection?.effectiveType));
    };
    const onOnline = () => {
      updateNetwork();
      void syncOfflineQueue({ syncOnlyWifi: profile?.sync_only_wifi });
    };
    const onOffline = () => updateNetwork();
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    connection?.addEventListener?.("change", updateNetwork);
    updateNetwork();
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      connection?.removeEventListener?.("change", updateNetwork);
    };
  }, [profile?.sync_only_wifi]);

  useEffect(() => {
    const onToast = (event) => {
      setToast(event.detail);
      window.setTimeout(() => setToast(""), 5000);
    };
    window.addEventListener("market-eye-toast", onToast);
    return () => window.removeEventListener("market-eye-toast", onToast);
  }, []);

  useEffect(() => {
    if (!user || !supabase) return undefined;
    const updatePresence = () => {
      if (navigator.onLine && document.visibilityState === "visible") {
        void supabase.from("profiles").update({
          last_seen: new Date().toISOString(),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
        }).eq("id", user.id);
      }
    };
    updatePresence();
    const timer = window.setInterval(updatePresence, 60_000);
    document.addEventListener("visibilitychange", updatePresence);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", updatePresence);
    };
  }, [user]);

  useEffect(() => {
    if (!user || !supabase) {
      setUnreadCount(0);
      setMissedCallCount(0);
      return undefined;
    }
    const refreshBadges = async () => {
      const [messageResult, callResult] = await Promise.all([
        supabase.from("messages").select("id", { count: "exact", head: true }).eq("receiver_id", user.id).eq("is_read", false),
        supabase.from("calls").select("id", { count: "exact", head: true }).eq("receiver_id", user.id).eq("status", "missed"),
      ]);
      if (messageResult.error || callResult.error) {
        console.warn("Could not refresh notification badges:", messageResult.error ?? callResult.error);
        return;
      }
      const unread = messageResult.count ?? 0;
      const missedCalls = callResult.count ?? 0;
      setUnreadCount(unread);
      setMissedCallCount(missedCalls);
      if (unread + missedCalls > 0) void navigator.setAppBadge?.(unread + missedCalls);
      else void navigator.clearAppBadge?.();
    };
    void refreshBadges();
    const channel = supabase.channel(`app-badges-${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () => void refreshBadges())
      .on("postgres_changes", { event: "*", schema: "public", table: "calls" }, () => void refreshBadges())
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [user]);

  const CurrentPage = pages[page]?.component ?? Home;
  const denied = page === "seller" && profile?.role !== "seller";
  const adminOnly = ["pending", "admin"].includes(page) && profile?.role !== "admin";
  const isPublicPage = !pages[page]?.protected && page !== "auth" && profile?.role !== "admin";
  const hasValidAdsenseConfig =
    !loading &&
    introChecked &&
    !introVisible &&
    siteSettings.ads_enabled &&
    siteSettings.adsense_enabled &&
    siteSettings.adsense_status === "active" &&
    /^ca-pub-\d{16}$/.test(siteSettings.adsense_client ?? "") &&
    /^\d{1,20}$/.test(siteSettings.adsense_slot ?? "") &&
    (siteSettings.adsense_show_on === "all" || page === "home");
  const googleAd = isPublicPage && hasValidAdsenseConfig
    ? {
        client: siteSettings.adsense_client,
        slot: siteSettings.adsense_slot,
        label: siteSettings.adsense_label,
        position: siteSettings.adsense_position,
      }
    : null;

  useEffect(() => {
    if (!googleAd) return undefined;
    const scriptId = "market-eye-google-adsense";
    const existingScript = document.getElementById(scriptId);
    if (existingScript) {
      if (existingScript.dataset.client !== googleAd.client) {
        console.error("Google AdSense client changed; reload the page to use the updated publisher ID.");
      }
      return undefined;
    }

    const script = document.createElement("script");
    script.id = scriptId;
    script.async = true;
    script.crossOrigin = "anonymous";
    script.dataset.client = googleAd.client;
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(googleAd.client)}`;
    script.onerror = () => console.error("Could not load Google AdSense script.");
    document.head.appendChild(script);
    return undefined;
  }, [googleAd?.client]);
  const visiblePages = useMemo(() => Object.fromEntries(
    Object.entries(pages).filter(([key]) =>
      ["home", "markets", "search", "compare", "report"].includes(key) ||
      (key === "auth" && !user) ||
      (key === "seller" && profile?.role === "seller") ||
      (key === "pending" && profile?.role === "admin") ||
      (key === "admin" && profile?.role === "admin") ||
      (["messages", "profile", "pending-sync"].includes(key) && Boolean(user))
    )
  ), [user, profile]);

  return (
    <div className={`min-h-screen bg-gray-50 font-sans text-gray-900 flex flex-col ${mama ? "mama-mode" : ""}`}>
      {!loading && <Navbar
        pages={visiblePages}
        page={page}
        setPage={navigate}
        searchValue={globalSearchQuery}
        onSearchChange={updateSearchQuery}
      />}
      {googleAd && ["top", "top-bottom"].includes(googleAd.position) && <div className="mx-auto w-full max-w-7xl px-4 pt-3"><AdSenseUnit ad={googleAd} /></div>}
      {!online && <div role="status" className="bg-amber-100 px-4 py-2 text-center text-sm font-semibold text-amber-950">You are OFFLINE — showing last saved prices and chats. New items will sync when you reconnect.</div>}
      {online && slowNetwork && <div role="status" className="bg-amber-50 px-4 py-2 text-center text-sm font-semibold text-amber-900">Slow network — text-only mode; video calls are unavailable.</div>}
      {toast && <div role="status" className="fixed right-4 top-20 z-[70] rounded-xl bg-emerald-800 px-4 py-3 text-white shadow-lg">{toast}</div>}
      <main key={`${page}-${route.chatId ?? ""}`} className="page-enter flex-1 pb-20 md:pb-0">
        {loading && pages[page]?.protected ? (
          <div className="p-10 text-center" role="status">Loading your account…</div>
        ) : !user && pages[page]?.protected ? null : denied || adminOnly ? (
          <div className="mx-auto max-w-xl p-10 text-center" role="alert">
            <h1 className="text-2xl font-bold">This page is restricted</h1>
            <p className="mt-2 text-gray-600">Your account does not have permission to access this area.</p>
            <button className="mt-5 rounded-xl bg-brand px-5 py-3 font-bold text-white" onClick={() => navigate("home")}>Go home</button>
          </div>
        ) : (
          <PageErrorBoundary key={`${page}-${route.chatId ?? ""}`}>
            <Suspense fallback={<div className="p-10 text-center" role="status">Loading…</div>}>
              <CurrentPage
                goTo={navigate}
                section={page === "settings" ? "settings" : "profile"}
                chatId={route.chatId}
                authMode={route.authMode}
                searchQuery={globalSearchQuery}
                onSearchChange={updateSearchQuery}
                googleAd={googleAd?.position === "middle" ? googleAd : null}
              />
            </Suspense>
          </PageErrorBoundary>
        )}
      </main>
      {page !== "chat" && <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-gray-200 bg-white/95 p-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] shadow-lg backdrop-blur md:hidden" aria-label="Bottom navigation">
        {[
          ["home", "Home", "🏠"],
          ["markets", "Markets", "🛍️"],
          ["compare", "Compare", "⚖️"],
          ["report", "Report", "📝"],
          [user ? "profile" : "auth", user ? "Profile" : "Log in", user ? "👤" : "🔐"],
        ].map(([key, label, icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => navigate(key)}
            aria-current={page === key ? "page" : undefined}
            className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] font-semibold ${page === key ? "bg-brand-soft text-brand" : "text-gray-500"}`}
          >
            {key === "profile" && profile?.avatar_url
              ? <img src={profile.avatar_url} alt="" className="h-6 w-6 rounded-full object-cover" />
              : key === "profile"
                ? <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-soft text-xs font-extrabold text-brand" aria-hidden="true">{profile?.name?.trim()?.[0]?.toUpperCase() || profile?.phone?.trim()?.[0] || user?.email?.[0]?.toUpperCase() || "M"}</span>
                : <span className="text-lg" aria-hidden="true">{icon}</span>}
            <span>{label}</span>
          </button>
        ))}
      </nav>}
      {googleAd && ["bottom", "top-bottom"].includes(googleAd.position) && <div className="mx-auto w-full max-w-7xl px-4 pt-4"><AdSenseUnit ad={googleAd} /></div>}
      <Footer />
      {introChecked && introVisible && <IntroScreen settings={siteSettings} onClose={closeIntro} />}
      {introChecked && !introVisible && <TimedPopupAd settings={siteSettings} />}
    </div>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <AuthProvider>
        <Shell />
      </AuthProvider>
    </SettingsProvider>
  );
}
