import { Fragment } from "react";
import { useSettings } from "../context/SettingsContext";
import { useLivePrices } from "../hooks/useLivePrices";
import { getItemEmoji } from "../data";
import PriceCard from "./PriceCard";
import Leaderboard from "./Leaderboard";
import ReporterLive from "./ReporterLive";
import { usePublicAd, useSiteSettings } from "../hooks/useSiteSettings";
import AdBanner from "./AdBanner";
import AdSenseUnit from "./AdSenseUnit";

// Steps for comparing community-submitted prices.
const steps = [
  { step: "1", icon: "🔎", key: "check" },
  { step: "2", icon: "⚖️", key: "compare" },
  { step: "3", icon: "📝", key: "report" },
];

const categories = [
  { name: "Rice", item: "Rice" },
  { name: "Tomatoes", item: "Tomatoes" },
  { name: "Garri", item: "Garri" },
  { name: "Beans", item: "Beans" },
  { name: "Plantain", item: "Plantain" },
  { name: "Cooking oil", item: "Cooking oil" },
];

export default function Home({ goTo, googleAd }) {
  const { t, mama, lang } = useSettings();
  const { prices, rates, loading, lastUpdated, now, dataSource, dataError } = useLivePrices();
  const homeAd = usePublicAd("home");
  const siteSettings = useSiteSettings();
  const featuredCandidates = [
    ["Rice (50kg)", "Lagos"],
    ["Tomatoes (1kg)", "Lagos"],
    ["Garri (1kg)", "Lagos"],
  ]
    .map(([item, city]) => prices.find((p) => p.item === item && p.city === city))
    .filter(Boolean);
  const featured = (featuredCandidates.length ? featuredCandidates : prices.slice(0, 3))
    .slice()
    .sort((a, b) => Number(b.sellerSponsored) - Number(a.sellerSponsored));
  const countryCount = new Set(prices.map((entry) => entry.country)).size;
  const marketCount = new Set(prices.map((entry) => entry.market)).size;

  const searchFor = (item) => goTo("search", { query: item });

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 md:py-8">
      <AdBanner ad={homeAd} enabled={siteSettings.ads_enabled} className="mb-4" />
      <div className="grid gap-4 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="hidden rounded-2xl border border-gray-200 bg-white p-4 shadow-sm lg:block">
          <h2 className="mb-3 text-sm font-extrabold uppercase tracking-wide text-gray-500">Browse popular items</h2>
          <ul className="divide-y divide-gray-100">
            {categories.map(({ name, item }) => (
              <li key={name}>
                <button type="button" onClick={() => searchFor(item)} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-2 text-left text-sm font-semibold text-gray-700 hover:bg-brand-soft hover:text-brand">
                  <span className="text-lg" aria-hidden="true">{getItemEmoji(item)}</span>{name}<span className="ml-auto text-gray-400" aria-hidden="true">›</span>
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => goTo("search")} className="mt-3 w-full rounded-xl bg-gray-50 px-3 py-2 text-left text-sm font-bold text-brand hover:bg-brand-soft">Browse all listings →</button>
        </aside>

        <section className="relative isolate flex min-h-[300px] flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-brand to-brand-dark p-6 text-white shadow-sm sm:p-9 md:min-h-[350px] md:p-12">
          <div className="pointer-events-none absolute -right-10 -top-14 -z-10 h-64 w-64 rounded-full border-[36px] border-white/10" />
          <div className="pointer-events-none absolute bottom-[-90px] right-28 -z-10 h-52 w-52 rounded-full bg-white/5" />
          <div className="max-w-2xl">
            {!mama && <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-bold tracking-wide text-emerald-50">{t("hero.badge")}</span>}
            <h1 className="mt-4 whitespace-pre-line text-3xl font-extrabold leading-tight sm:text-4xl md:text-5xl">{t("hero.title")}</h1>
            {!mama && <p className="mt-3 max-w-xl text-sm leading-6 text-emerald-50 sm:text-base">{t("hero.subtitle")}</p>}
            <button type="button" onClick={() => goTo("search")} className="mt-6 rounded-xl bg-white px-5 py-3 font-extrabold text-brand shadow-sm transition hover:bg-emerald-50">
              {lang === "pn" ? "Find Cheap Market" : t("hero.cta")}
            </button>
          </div>
          {!mama && <div className="mt-8 grid max-w-lg grid-cols-3 gap-3 border-t border-white/20 pt-5">
            {[[marketCount, t("stats.markets")], [prices.length, t("stats.prices")], [countryCount, t("stats.countries")]].map(([value, label]) => (
              <div key={label}><div className="text-2xl font-extrabold">{value}</div><div className="text-xs text-emerald-100 sm:text-sm">{label}</div></div>
            ))}
          </div>}
        </section>
      </div>

      <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:hidden" aria-label="Popular price searches">
        {categories.map(({ name, item }) => (
          <button key={name} type="button" onClick={() => searchFor(item)} className="flex shrink-0 items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow-sm">
            <span aria-hidden="true">{getItemEmoji(item)}</span>{name}
          </button>
        ))}
      </div>

      <section className="my-6 rounded-3xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5" aria-labelledby="market-tools-heading">
        <h2 id="market-tools-heading" className="mb-3 text-lg font-extrabold text-gray-900">Market tools</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["markets", "🛍️", "Browse markets", "See available local listings"],
            ["compare", "⚖️", "Compare prices", "Compare by city and market"],
            ["report", "📝", "Report a price", "Share a price you saw"],
            ["brief", "📰", "Daily price brief", "Review recent price changes"],
          ].map(([page, icon, title, description]) => (
            <button key={page} type="button" onClick={() => goTo(page)} className="flex min-h-20 items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 text-left shadow-sm transition hover:border-brand hover:shadow">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-xl" aria-hidden="true">{icon}</span>
              <span><span className="block font-bold text-gray-900">{title}</span><span className="mt-0.5 block text-xs text-gray-500">{description}</span></span>
            </button>
          ))}
        </div>
        <div className="mt-4 border-t border-gray-100 pt-4">
          <div className="mb-2">
            <h3 className="font-bold text-gray-900">Explore more</h3>
            <p className="text-sm text-gray-500">Useful tools for planning your next market visit.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[["heatmap", "Market heat map"], ["seasons", "Season calendar"], ["sellers", "Browse sellers"], ["bulk", "Bulk compare & budget"]].map(([key, label]) => (
              <button key={key} type="button" onClick={() => goTo(key)} className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-bold text-gray-700 hover:border-brand hover:bg-brand-soft hover:text-brand">{label} →</button>
            ))}
          </div>
        </div>
      </section>

      <ReporterLive prices={prices} now={now} />

      {dataSource !== "supabase" && !loading && (
        <div className="my-5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950" role="status">
          {dataError ? "Price listings could not be loaded. Check your connection and try again." : "No approved price listings are available yet. We don’t display guessed prices."}
        </div>
      )}

      <section className="my-8 rounded-3xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-gray-900 sm:text-2xl">{t("featured.title")}</h2>
            {!mama && <p className="mt-1 text-sm text-gray-500">{t("featured.subtitle")}</p>}
          </div>
          <button type="button" onClick={() => goTo("search")} className="rounded-lg px-3 py-2 text-sm font-bold text-brand hover:bg-brand-soft">
            {lang === "pn" ? "Na Here Cheap Pass" : t("featured.seeAll")}
          </button>
        </div>
        {featured.length > 0 ? <div className={`grid gap-4 ${mama ? "grid-cols-1" : "sm:grid-cols-2 xl:grid-cols-3"}`}>
          {featured.map((entry, index) => (
            <Fragment key={entry.id}>
              <div className="card-enter" style={{ animationDelay: `${index * 80}ms` }}>
                <PriceCard entry={entry} showChart={false} loading={loading} lastUpdated={lastUpdated} now={now} rates={rates} goTo={goTo} />
              </div>
              {googleAd && index === Math.min(2, featured.length - 1) && <AdSenseUnit ad={googleAd} className="sm:col-span-2 xl:col-span-3" />}
            </Fragment>
          ))}
        </div> : loading ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((item) => <div key={item} className="h-52 animate-pulse rounded-2xl bg-gray-100" />)}</div> : <p className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center text-gray-600">No approved price listings yet. Check back later or report a local price.</p>}
      </section>

      <section className="my-8">
        <div className="mb-4">
          <h2 className="text-xl font-extrabold text-gray-900 sm:text-2xl">{t("how.title")}</h2>
          {!mama && <p className="mt-1 text-sm text-gray-500">A simple way to compare what people are seeing at local markets.</p>}
        </div>
        <div className={`grid gap-3 ${mama ? "grid-cols-1" : "sm:grid-cols-3"}`}>
          {steps.map(({ step, icon, key }) => (
            <article key={step} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-brand-soft font-extrabold text-brand">{mama ? icon : step}</div>
              <h3 className="font-bold text-gray-900">{t(`how.${key}`)}</h3>
              {!mama && <p className="mt-1 text-sm leading-5 text-gray-500">{t(`how.${key}Desc`)}</p>}
            </article>
          ))}
        </div>
      </section>

      <Leaderboard prices={prices} dataSource={dataSource} />

    </div>
  );
}
