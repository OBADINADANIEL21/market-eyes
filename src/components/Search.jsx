import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { itemEmoji } from "../data";
import { useSettings } from "../context/SettingsContext";
import { useLivePrices } from "../hooks/useLivePrices";
import PriceCard from "./PriceCard";
import EmptyState from "./EmptyState";
import { usePublicAd, useSiteSettings } from "../hooks/useSiteSettings";
import AdBanner from "./AdBanner";
import AdSenseUnit from "./AdSenseUnit";

const selectCls =
  "w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:border-brand focus:outline-none font-medium bg-white";

export default function Search({ goTo, searchQuery = "", onSearchChange = () => {}, googleAd }) {
  const { t, mama, lang } = useSettings();
  const { prices, rates, loading, loadingMore, hasMore, loadMore, lastUpdated, now, dataSource, dataError } = useLivePrices();
  const priceAd = usePublicAd("price");
  const siteSettings = useSiteSettings();
  const [city, setCity] = useState("");
  const query = searchQuery;
  const setQuery = onSearchChange;
  const [filtersOpen, setFiltersOpen] = useState(true);
  const [searchField, setSearchField] = useState("all");
  const [marketFilter, setMarketFilter] = useState("");
  const [voiceStatus, setVoiceStatus] = useState("");
  const recognitionRef = useRef(null);

  useEffect(() => {
    return () => recognitionRef.current?.abort();
  }, []);

  const cities = useMemo(() => [...new Set(prices.map((p) => p.city))], [prices]);

  const startVoiceSearch = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceStatus(lang === "pn" ? "Voice search no dey for this browser" : "Voice search is not supported in this browser");
      return;
    }

    if (recognitionRef.current) recognitionRef.current.abort();

    const recognition = new SpeechRecognition();
    recognitionRef.current = recognition;
    recognition.lang = lang === "yo" ? "yo-NG" : "en-NG";
    recognition.interimResults = false;
    recognition.continuous = false;

    setVoiceStatus(lang === "pn" ? "Dey listen..." : "Listening...");
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript.trim();
      const normalized = transcript.toLowerCase();
      setSearchField("all");
      const itemMatch = prices.find((price) => normalized.includes(price.item.split(" (")[0].toLowerCase()));
      const marketMatch = prices.find((price) =>
        normalized.includes(price.market.toLowerCase()) ||
        normalized.includes(price.market.replace(/\s+market$/i, "").toLowerCase())
      );
      const itemQuery = itemMatch?.item.split(" (")[0] ?? transcript;
      setQuery(itemQuery);
      if (marketMatch) {
        setMarketFilter(marketMatch.market);
      }
      const matchedPrice = prices.find((price) =>
        price.item.toLowerCase().includes(itemQuery.toLowerCase()) &&
        (!marketMatch || price.market === marketMatch.market)
      );
      const answer = matchedPrice
        ? `${matchedPrice.item} at ${matchedPrice.market} is ${matchedPrice.price.toLocaleString()} ${matchedPrice.currency}. This is a listing; please confirm it at the market.`
        : `We do not have a listing for ${itemQuery}${marketMatch ? ` in ${marketMatch.market}` : ""} yet.`;
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const speech = new SpeechSynthesisUtterance(
          lang === "pn" ? answer.replace("is ", "na ").replace("We do not have", "We no get") : answer
        );
        speech.lang = lang === "yo" ? "yo-NG" : "en-NG";
        window.speechSynthesis.speak(speech);
      }
      setVoiceStatus(lang === "pn" ? `We hear: ${transcript}` : lang === "yo" ? `A gbọ́: ${transcript}` : `Heard: ${transcript}`);
    };
    recognition.onerror = (event) => {
      const message =
        event.error === "not-allowed"
          ? lang === "pn"
            ? "Allow microphone make voice search work"
            : "Allow microphone access to use voice search"
          : lang === "pn"
            ? "We no hear wetin you say"
            : "Could not hear your search";
      setVoiceStatus(message);
    };
    recognition.onend = () => {
      recognitionRef.current = null;
    };
    recognition.start();
  };

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return prices.filter((p) => {
      const matchCity = !city || p.city === city;
      const matchQuery = !q || (searchField === "store"
        ? p.storeName?.toLowerCase().includes(q)
        : p.item.toLowerCase().includes(q) || p.market.toLowerCase().includes(q) || p.storeName?.toLowerCase().includes(q));
      const matchMarket = !marketFilter || p.market === marketFilter;
      return matchCity && matchQuery && matchMarket;
    }).sort((a, b) => Number(b.sellerSponsored) - Number(a.sellerSponsored));
  }, [city, query, searchField, marketFilter, prices]);

  // Average per item+city — a price >20% above it gets a cheat alert
  const averages = useMemo(() => {
    const groups = {};
    prices.forEach((p) => {
      const key = `${p.item}__${p.city}`;
      (groups[key] ||= []).push(p.price);
    });
    const avg = {};
    Object.entries(groups).forEach(([key, vals]) => {
      avg[key] = vals.reduce((a, b) => a + b, 0) / vals.length;
    });
    return avg;
  }, [prices]);

  const hasFilters = Boolean(city || query || marketFilter);
  const clearFilters = () => {
    setCity("");
    setQuery("");
    setSearchField("all");
    setMarketFilter("");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:py-8">
      <header className="mb-6">
        <p className="mb-1 text-xs font-bold uppercase tracking-wider text-brand">MARKET EYE · NIGERIA</p>
        <h1 className="text-2xl font-extrabold text-gray-900 sm:text-3xl">{t("search.title")}</h1>
        {!mama && <p className="mt-1 text-sm text-gray-500">{t("search.subtitle")}</p>}
      </header>
      {dataSource !== "supabase" && !loading && (
        <div role="status" className="mb-6 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          {dataError ? "Price listings could not be loaded. Check your connection and try again." : "No verified market prices are available yet. Estimates are not shown."}
        </div>
      )}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Find prices</h2>
          <p className="text-sm text-gray-500">Search results with filters for market, city and store.</p>
        </div>
        <button
          type="button"
          aria-expanded={filtersOpen}
          aria-controls="price-search-filters"
          onClick={() => setFiltersOpen((open) => !open)}
          className="rounded-xl border-2 border-brand px-4 py-2 font-bold text-brand hover:bg-brand-soft"
        >
          {filtersOpen ? "Hide filters" : "Filters"}
        </button>
      </div>
      {filtersOpen && <div id="price-search-filters" className="mb-5 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor="price-search-field">Search by</label>
        <select
          id="price-search-field"
          value={searchField}
          onChange={(event) => setSearchField(event.target.value)}
          className={`${selectCls} sm:w-44`}
        >
          <option value="all">All results</option>
          <option value="store">By store</option>
        </select>
        <button
          type="button"
          onClick={startVoiceSearch}
          className="shrink-0 w-12 md:w-auto md:px-4 rounded-xl border-2 border-brand bg-brand-soft text-brand text-xl font-bold hover:bg-brand hover:text-white transition-colors"
          aria-label={lang === "pn" ? "Talk make we search" : "Search with voice"}
          title={lang === "pn" ? "Talk make we search" : "Voice search"}
        >
          🎤
        </button>
        <span className="text-sm text-gray-500">Use the search bar at the top; choose “By store” to find a shop.</span>
        {voiceStatus && <p className="w-full text-xs font-semibold text-gray-500" role="status" aria-live="polite">{voiceStatus}</p>}
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Market</label>
          <select value={marketFilter} onChange={(event) => setMarketFilter(event.target.value)} className={selectCls}>
            <option value="">All markets</option>{[...new Set(prices.map((price) => price.market))].map((name) => <option key={name}>{name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">{t("search.country")}</label>
          <div className={`${selectCls} text-gray-700`}>🇳🇬 {t("search.nigeria")}</div>
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">{t("search.city")}</label>
          <select value={city} onChange={(e) => setCity(e.target.value)} className={selectCls}>
            <option value="">{t("search.allCities")}</option>
            {cities.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>
      </div>}

      {/* Quick-pick emoji chips (great for Mama Mode) */}
      <div className="no-scrollbar mb-5 flex gap-2 overflow-x-auto pb-1 lg:flex-wrap lg:overflow-visible" role="group" aria-label={t("search.quick")}>
        {Object.entries(itemEmoji).map(([name, emoji]) => {
          const active = query.toLowerCase() === name.toLowerCase();
          return (
            <button
              key={name}
              onClick={() => {
                setSearchField("all");
                setQuery(active ? "" : name);
              }}
              aria-pressed={active}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border-2 px-4 py-2 text-sm font-semibold transition-colors ${
                active
                  ? "bg-brand text-white border-brand shadow"
                  : "bg-white text-gray-700 border-gray-200 hover:border-brand"
              }`}
            >
              <span aria-hidden="true">{emoji}</span>
              {!mama && name}
              {mama && <span className="sr-only">{name}</span>}
            </button>
          );
        })}
      </div>

      {/* Results */}
      <div className="mb-4 flex items-center justify-between text-sm text-gray-500" aria-live="polite">
        {t(filtered.length === 1 ? "search.foundOne" : "search.foundMany", { n: filtered.length })}
      </div>

      {filtered.length === 0 && loading ? <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((item) => <div key={item} className="h-52 animate-pulse rounded-2xl bg-gray-200" />)}</div> : <div className={`grid gap-5 ${mama ? "grid-cols-1 md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3"}`}>
        {filtered.map((p, i) => {
          const avg = averages[`${p.item}__${p.city}`];
          const isCheat =
            p.priceSource === "supabase" && Boolean(avg) && p.price > avg * 1.2;
          return (
            <Fragment key={p.id}>
              <div className="card-enter" style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}>
                <PriceCard
                  entry={p}
                  isCheat={isCheat}
                  loading={loading}
                  lastUpdated={lastUpdated}
                  now={now}
                  rates={rates}
                  goTo={goTo}
                  prices={prices}
                />
              </div>
              {googleAd && i === Math.min(2, filtered.length - 1) && <AdSenseUnit ad={googleAd} className="md:col-span-2 lg:col-span-3" />}
              {(i + 1) % 6 === 0 && <AdBanner ad={priceAd} enabled={siteSettings.ads_enabled} className="md:col-span-2 lg:col-span-3" />}
            </Fragment>
          );
        })}
      </div>}
      {dataSource === "supabase" && hasMore && <button disabled={loadingMore} onClick={() => void loadMore()} className="mt-5 rounded-xl border px-5 py-3 font-bold">{loadingMore ? "Loading…" : "Load more prices"}</button>}

      {filtered.length === 0 && (
        <>
          <EmptyState
            icon="🔍"
            title={t("search.emptyTitle")}
            message={mama ? undefined : t("search.emptyBody")}
            actionLabel={hasFilters ? t("search.clear") : undefined}
            onAction={clearFilters}
          />
          {query.trim() && (
            <div className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-950">
              <p className="font-semibold">
                {lang === "pn"
                  ? "We never get verified price for this item yet. We no go guess am."
                  : "We don't have a verified price for this item yet, and won't invent one."}
              </p>
              <p className="mt-1 text-sm">
                {lang === "pn"
                  ? "Community reports need review before dem show as approved prices."
                  : "Community reports are reviewed before they appear as approved prices."}
              </p>
              <button
                type="button"
                onClick={() => goTo?.("report")}
                className="mt-3 rounded-xl bg-brand px-4 py-2 font-bold text-white"
              >
                {lang === "pn" ? "Report price" : "Submit a price report"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
