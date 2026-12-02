import { useEffect, useState } from "react";
﻿import { useSettings } from "../context/SettingsContext";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";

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
function LanguageToggle() {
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
      <label className="sr-only" htmlFor="market-eye-language">Language</label>
      <select
        id="market-eye-language"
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
      <span className="text-lg" aria-hidden="true">
        👩🏾‍🍳
      </span>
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

export default function Navbar({ pages, page, setPage, searchValue, onSearchChange }) {
  const { t, mama } = useSettings();
  const { user, profile } = useAuth();

  return (
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md shadow-md">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-3 py-3">
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
          <button
            onClick={() => setPage("home")}
            className="flex shrink-0 items-center gap-2"
            aria-label="MARKET EYE"
          >
            <span className="logo-eye flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-xl font-extrabold text-white">
              👁
            </span>
            {!mama && (
              <span className="hidden text-lg font-extrabold text-brand sm:inline md:text-xl">
                MARKET <span className="text-gray-900">EYE</span>
              </span>
            )}
          </button>

          <form
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              setPage("search", { query: searchValue });
            }}
            className="col-span-3 order-last flex min-w-0 items-center gap-2 rounded-2xl border-2 border-gray-200 bg-gray-50 p-1.5 transition-colors focus-within:border-brand md:col-span-1 md:col-start-2 md:order-none"
          >
            <span className="pl-2 text-gray-400" aria-hidden="true">⌕</span>
            <input
              type="search"
              value={searchValue}
              onFocus={() => {
                if (page !== "search") setPage("search", { query: searchValue });
              }}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={mama ? "Find a price" : "Search prices, items, markets or stores"}
              aria-label="Search prices, items, markets or stores"
              className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm outline-none placeholder:text-gray-400"
            />
            <button
              type="submit"
              className="shrink-0 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-brand-dark"
            >
              {mama ? "Find" : "Search"}
            </button>
          </form>

          <div className="col-span-2 flex flex-wrap items-center justify-end gap-2 md:col-span-1 md:col-start-3">
            <LanguageToggle />
            <MamaToggle />
            <InstallAppButton />
            {user ? (
              <>
                {profile?.role === "admin" && <span className="rounded-lg bg-red-700 px-2 py-1 text-[10px] font-extrabold tracking-wide text-white">ADMIN MODE</span>}
                <button type="button" onClick={() => setPage("profile")} className="grid h-10 w-10 place-items-center rounded-full border border-gray-200 text-xs font-bold text-brand hover:border-brand" aria-label="Open profile">
                  {profile?.avatar_url
                    ? <img src={profile.avatar_url} alt="" className="h-9 w-9 rounded-full object-cover" />
                    : <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-soft text-sm font-extrabold" aria-hidden="true">{profile?.name?.trim()?.[0]?.toUpperCase() || profile?.phone?.trim()?.[0] || user?.email?.[0]?.toUpperCase() || "M"}</span>}
                </button>
                <button type="button" onClick={async () => {
                  const { error } = await supabase.auth.signOut();
                  if (error) console.error("Could not sign out:", error);
                  else setPage("home");
                }} className="rounded-xl border border-gray-200 px-3 py-2 text-xs font-bold text-gray-700 hover:border-brand hover:text-brand">
                  {mama ? "↪" : t("nav.logout")}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setPage("auth")}
                className="rounded-xl bg-brand px-3 py-2 text-xs font-bold text-white"
              >
                {mama ? "👤" : t("nav.auth")}
              </button>
            )}
          </div>
        </div>

        <nav className="w-full min-w-0 xl:flex-1" aria-label="Main">
          <div className="no-scrollbar flex min-w-0 gap-1 overflow-x-auto xl:justify-center">
            {Object.entries(pages).filter(([key]) => key !== "auth" && key !== "search").map(([key, { labelKey, icon }]) => (
              <button
                key={key}
                onClick={() => setPage(key)}
                aria-current={page === key ? "page" : undefined}
                aria-label={t(labelKey)}
                className={`nav-btn flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold whitespace-nowrap transition-colors duration-200 ${
                  page === key
                    ? "bg-brand text-white shadow"
                    : "text-gray-600 hover:text-brand hover:bg-brand-soft"
                }`}
              >
                <span aria-hidden="true">{icon}</span>
                {!mama && <span>{t(labelKey)}</span>}
              </button>
            ))}
          </div>
        </nav>
      </div>
    </header>
  );
}
