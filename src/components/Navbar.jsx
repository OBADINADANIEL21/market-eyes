import { useEffect, useState } from "react";
﻿import { useSettings } from "../context/SettingsContext";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import { listQueuedItems } from "../lib/offlineQueue";
import { ChefHat, CheckCircle2, ChevronRight, Clock3, FileText, Home, LogOut, Menu, MessageCircle, Search, Settings, Shield, ShoppingBag, Scale, UserRound, X } from "lucide-react";

function InstallAppButton() {
  const [installPrompt, setInstallPrompt] = useState(null);
  const [installed, setInstalled] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const onPrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
    };
    setInstalled(window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = async () => {
    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === "accepted") setInstalled(true);
      setInstallPrompt(null);
    } catch (error) {
      console.error("Could not start app installation:", error);
      setMessage("Could not start installation. Use your browser menu to install this app.");
      setInstallPrompt(null);
    }
  };

  return (
    <>
      {installPrompt && !installed && <button
        type="button"
        onClick={() => void install()}
        className="rounded-xl border border-brand px-3 py-2 text-xs font-bold text-brand hover:bg-brand-soft"
      >
        Install app
      </button>}
      {message && <span role="status" className="text-xs text-gray-600">{message}</span>}
    </>
  );
}

/** Interface language selector */
function LanguageToggle({ id = "market-eye-language" }) {
  const { lang, setLang } = useSettings();
  const options = [
    { code: "en", label: "EN" },
    { code: "pn", label: "Pidgin" },
    { code: "yo", label: "Yorùbá" },
    { code: "ig", label: "Igbo" },
    { code: "ha", label: "Hausa" },
  ];

  return (
    <>
      <label className="sr-only" htmlFor={id}>Language</label>
      <select
        id={id}
        value={lang}
        onChange={(event) => setLang(event.target.value)}
        className="min-h-10 rounded-xl border border-gray-200 bg-white px-2 text-xs font-bold text-gray-700"
      >
        {options.map(({ code, label }) => <option key={code} value={code}>{label}</option>)}
      </select>
    </>
  );
}

/** Mama Mode on/off switch */
function MamaToggle() {
  const { mama, toggleMama, t } = useSettings();

  return (
    <button
      role="switch"
      aria-checked={mama}
      onClick={toggleMama}
      className={`flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl text-xs font-bold border-2 transition-colors duration-200 ${
        mama
          ? "bg-amber-100 border-amber-400 text-amber-800"
          : "bg-white border-gray-200 text-gray-600 hover:border-brand hover:text-brand"
      }`}
    >
      <ChefHat size={20} aria-hidden="true" />
      <span>{t("toggle.mama")}</span>
      <span
        aria-hidden="true"
        className={`relative w-9 h-5 rounded-full transition-colors duration-200 ${
          mama ? "bg-amber-500" : "bg-gray-300"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${
            mama ? "translate-x-4" : ""
          }`}
        />
      </span>
    </button>
  );
}

function UserIdentity({ user, profile, onClick, mobile = false }) {
  const initial = profile?.name?.trim()?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || "M";
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-left transition hover:border-emerald-300 hover:bg-emerald-50 ${mobile ? "shadow-sm" : ""}`}
    >
      {profile?.avatar_url
        ? <img src={profile.avatar_url} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
        : <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-emerald-100 font-bold text-emerald-800" aria-hidden="true">{profile?.name || user?.email ? initial : <UserRound size={20} />}</span>}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold text-slate-900">{profile?.name || user?.email || "Your profile"}</span>
        {profile?.role === "admin"
          ? <span className="mt-1 inline-flex rounded-md bg-red-700 px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-white">ADMIN MODE</span>
          : <span className="block text-xs capitalize text-slate-500">{profile?.role || "Buyer"}</span>}
      </span>
      <span className="flex items-center gap-1 text-slate-400" aria-hidden="true"><Settings size={16} /><ChevronRight size={18} /></span>
    </button>
  );
}

function NavigationItems({ page, setPage, profile, user, closeDrawer, mobile = false }) {
  const { t } = useSettings();
  const items = [
    ...(mobile ? [] : [
      ["home", Home, "Home"],
      ["markets", ShoppingBag, "Markets"],
      ["compare", Scale, "Compare"],
      ["report", FileText, "Report"],
    ]),
    ...(profile?.role === "admin" ? [["pending", CheckCircle2, "Review"]] : []),
    ...(!mobile ? [["messages", MessageCircle, "Messages"]] : []),
    ...(profile?.role === "admin" ? [["admin", Shield, "Admin"]] : []),
  ];
  return (
    <nav aria-label="Main navigation" className={mobile ? "grid gap-1" : "grid gap-1"}>
      {items.map(([key, Icon, label]) => (
        <button
          key={key}
          type="button"
          onClick={() => { setPage(key); closeDrawer?.(); }}
          aria-current={page === key || (key === "messages" && page === "chat") ? "page" : undefined}
          className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold transition ${page === key || (key === "messages" && page === "chat") ? "bg-emerald-100 text-emerald-800" : "text-slate-600 hover:bg-slate-100 hover:text-emerald-700"}`}
        >
          <Icon size={19} aria-hidden="true" />
          <span>{t(`nav.${key}`) === `nav.${key}` ? label : t(`nav.${key}`)}</span>
        </button>
      ))}
    </nav>
  );
}

async function signOut(setPage) {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) {
    console.error("Could not sign out:", error);
    window.dispatchEvent(new CustomEvent("market-eye-toast", { detail: "Could not log out. Please try again." }));
    return;
  }
  setPage("home");
}

export default function Navbar({ page, setPage, searchValue, onSearchChange }) {
  const { t, mama } = useSettings();
  const { user, profile } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [queueLength, setQueueLength] = useState(() => listQueuedItems().length);
  const [online, setOnline] = useState(() => navigator.onLine);

  useEffect(() => {
    const updateQueue = () => setQueueLength(listQueuedItems().length);
    const updateOnline = () => setOnline(navigator.onLine);
    window.addEventListener("market-eye-queue-change", updateQueue);
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);
    return () => {
      window.removeEventListener("market-eye-queue-change", updateQueue);
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
    };
  }, []);

  useEffect(() => {
    setDrawerOpen(false);
    setMobileSearchOpen(false);
  }, [page]);

  const submitSearch = (event) => {
    event.preventDefault();
    setPage("search", { query: searchValue });
  };
  const closeDrawer = () => setDrawerOpen(false);
  const openProfile = () => {
    setPage("profile");
    closeDrawer();
  };
  const statusLink = (
    <button type="button" onClick={() => { setPage("pending-sync"); closeDrawer(); }} className="flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 hover:border-emerald-300 hover:text-emerald-700">
      <Clock3 size={16} aria-hidden="true" />
      <span>{online ? "Pending sync" : "Offline"}{queueLength ? ` · ${queueLength}` : ""}</span>
    </button>
  );

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto grid min-h-16 max-w-7xl grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 px-3 py-2 md:pl-64">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setDrawerOpen(true)} className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-700 md:hidden" aria-label="Open navigation menu" aria-expanded={drawerOpen}><Menu size={20} /></button>
            <button type="button" onClick={() => setPage("home")} className="flex shrink-0 items-center gap-2" aria-label="MARKET EYE home">
              <span className="logo-eye grid h-10 w-10 place-items-center rounded-xl bg-emerald-600 text-xl font-extrabold text-white">👁</span>
              <span className="text-xs font-extrabold tracking-tight text-slate-900 sm:text-sm md:text-base">MARKET <span className="text-emerald-700">EYE</span></span>
            </button>
          </div>

          <form role="search" onSubmit={submitSearch} className="hidden min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1 focus-within:border-emerald-500 md:flex">
            <span className="pl-2 text-lg text-slate-400" aria-hidden="true">⌕</span>
            <input type="search" value={searchValue} onChange={(event) => onSearchChange(event.target.value)} placeholder="Search prices, items, markets or stores" aria-label="Search prices, items, markets or stores" className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm outline-none" />
            <button type="submit" className="min-h-10 rounded-lg bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700">Search</button>
          </form>

          <div className="flex items-center justify-end gap-1.5">
            <button type="button" onClick={() => setMobileSearchOpen((open) => !open)} className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-slate-700 md:hidden" aria-label="Search prices" aria-expanded={mobileSearchOpen}><Search size={20} /></button>
            <button type="button" onClick={() => setPage("pending-sync")} className="grid h-10 min-w-10 place-items-center rounded-xl border border-slate-200 px-2 text-xs font-semibold text-slate-600 lg:hidden" aria-label={`${online ? "Pending sync" : "Offline"}${queueLength ? `, ${queueLength} items` : ""}`}><Clock3 size={17} />{queueLength ? <span>{queueLength}</span> : null}</button>
            <span className="hidden lg:block">{statusLink}</span>
            <span className="hidden sm:block"><LanguageToggle id="market-eye-language-desktop" /></span>
            <div className="hidden sm:block"><MamaToggle /></div>
            <span className="hidden md:block"><InstallAppButton /></span>
          </div>
        </div>
        {mobileSearchOpen && <form role="search" onSubmit={submitSearch} className="flex items-center gap-2 border-t border-slate-100 bg-white px-3 py-2 md:hidden">
          <input autoFocus type="search" value={searchValue} onChange={(event) => onSearchChange(event.target.value)} placeholder="Search prices, items, markets or stores" aria-label="Search prices, items, markets or stores" className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-base" />
          <button type="submit" className="min-h-11 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white">Search</button>
        </form>}
      </header>

      <aside className="fixed inset-y-16 left-0 z-40 hidden w-64 flex-col border-r border-slate-200 bg-white px-4 pb-4 pt-5 md:flex">
        <NavigationItems page={page} setPage={setPage} profile={profile} user={user} />
        <div className="mt-auto space-y-3 border-t border-slate-100 pt-4">
          {user ? <UserIdentity user={user} profile={profile} onClick={openProfile} /> : <button type="button" onClick={() => setPage("auth")} className="w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white">Log in</button>}
          {user && <button type="button" onClick={() => void signOut(setPage)} className="min-h-10 w-full rounded-xl px-3 text-left text-sm font-semibold text-slate-600 hover:bg-slate-100">{t("nav.logout") || "Log out"}</button>}
        </div>
      </aside>

      {drawerOpen && <div className="fixed inset-0 z-[60] md:hidden">
        <button type="button" aria-label="Close navigation menu" onClick={closeDrawer} className="absolute inset-0 bg-slate-950/40" />
        <aside className="relative flex h-full w-[min(21rem,88vw)] flex-col overflow-y-auto bg-slate-50 p-4 shadow-2xl">
          <div className="mb-4 flex items-center justify-between">
            <span className="font-extrabold text-slate-900">MARKET <span className="text-emerald-700">EYE</span></span>
            <button type="button" onClick={closeDrawer} className="grid h-10 w-10 place-items-center rounded-xl text-slate-600" aria-label="Close menu"><X size={20} /></button>
          </div>
          {user ? <div className="mb-4"><UserIdentity user={user} profile={profile} onClick={openProfile} mobile /></div> : <button type="button" onClick={() => { setPage("auth"); closeDrawer(); }} className="mb-4 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white">Log in</button>}
          <NavigationItems page={page} setPage={setPage} profile={profile} user={user} closeDrawer={closeDrawer} mobile />
          <div className="mt-4 space-y-3 border-t border-slate-200 pt-4">
            <MamaToggle />
            <LanguageToggle id="market-eye-language-mobile" />
            {statusLink}
            <InstallAppButton />
          </div>
          {user && <button type="button" onClick={() => void signOut(setPage)} className="mt-auto flex min-h-12 items-center gap-2 rounded-xl px-3 pt-5 text-left text-sm font-bold text-slate-600 hover:text-red-700"><LogOut size={17} />{t("nav.logout") || "Log out"}</button>}
        </aside>
      </div>}
    </>
  );
}
