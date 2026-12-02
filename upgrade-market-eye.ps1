$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

if (-not (Test-Path -LiteralPath '.\package.json' -PathType Leaf) -or -not (Test-Path -LiteralPath '.\src' -PathType Container)) {
  throw 'Run this from the MARKET EYE project root.'
}

$backup = "src.backup-$(Get-Date -Format 'yyyyMMdd-HHmmss')"
Copy-Item -LiteralPath '.\src' -Destination $backup -Recurse
Write-Host "Backup saved to $backup"
New-Item -ItemType Directory -Force -Path '.\src\components', '.\src\context', '.\src\hooks' | Out-Null

Write-Host 'Writing src/App.jsx'
@'
import { useEffect, useState } from "react";
import { SettingsProvider, useSettings } from "./context/SettingsContext";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Home from "./components/Home";
import Search from "./components/Search";
import Compare from "./components/Compare";
import Report from "./components/Report";

// Page registry: labelKey is translated by the Navbar, icon shows on tabs.
const pages = {
  home: { labelKey: "nav.home", icon: "🏠", component: Home },
  search: { labelKey: "nav.search", icon: "🔎", component: Search },
  compare: { labelKey: "nav.compare", icon: "⚖️", component: Compare },
  report: { labelKey: "nav.report", icon: "📝", component: Report },
};

// Inner shell: reads settings, so it must live inside <SettingsProvider>.
function Shell() {
  const { mama } = useSettings();
  const [page, setPage] = useState("home");
  const ActivePage = pages[page].component;

  // Start every page at the top when navigating
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [page]);

  return (
    // `mama-mode` enlarges all text and tap targets (see index.css)
    <div
      className={`min-h-screen bg-gray-50 font-sans text-gray-900 flex flex-col ${
        mama ? "mama-mode" : ""
      }`}
    >
      <Navbar pages={pages} page={page} setPage={setPage} />

      {/* key={page} re-mounts the wrapper so the fade-in plays on every page change */}
      <main key={page} className="page-enter flex-1">
        <ActivePage goTo={setPage} />
      </main>

      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <Shell />
    </SettingsProvider>
  );
}
'@ | Set-Content -LiteralPath '.\src\App.jsx' -Encoding utf8

Write-Host 'Writing src/index.css'
@'
@import "tailwindcss";

/* ===== MARKET EYE - Design tokens =====
   Declared with @theme so Tailwind generates bg-brand, text-brand,
   border-brand, from-brand ... utilities from one source of truth. */
@theme {
  --color-brand: #0a7a42;
  --color-brand-dark: #0b5d35;
  --color-brand-soft: #ecfdf5;
}

/* ===== Base ===== */
@layer base {
  html {
    scroll-behavior: smooth;
  }
  body {
    background-color: #f9fafb;
  }
  /* Visible keyboard focus everywhere */
  :focus-visible {
    outline: 3px solid var(--color-brand);
    outline-offset: 2px;
    border-radius: 0.5rem;
  }
}

/* ===== Components =====
   Custom classes live in @layer components so Tailwind utilities
   (e.g. `hover:scale-105`, `p-6`) can always override them. */
@layer components {
  /* Cards: hover lift */
  .price-card {
    transition: transform 0.25s ease, box-shadow 0.25s ease;
  }
  .price-card:hover {
    transform: translateY(-6px);
    box-shadow: 0 20px 35px -10px rgba(10, 122, 66, 0.25);
  }

  /* Navbar buttons */
  .nav-btn {
    transition: transform 0.2s ease, color 0.2s ease, background-color 0.2s ease;
  }
  .nav-btn:hover {
    transform: scale(1.07);
  }

  /* Hide scrollbar on the mobile nav strip but keep it scrollable */
  .no-scrollbar {
    scrollbar-width: none;
  }
  .no-scrollbar::-webkit-scrollbar {
    display: none;
  }

  /* Hero heading float-up */
  .hero-animate {
    animation: floatUp 0.9s ease-out both;
  }

  /* Page change fade */
  .page-enter {
    animation: pageIn 0.45s ease-out both;
  }

  /* Staggered card entrance (set animation-delay inline) */
  .card-enter {
    animation: floatUp 0.55s ease-out both;
  }

  /* 7-day chart bars grow up from the baseline */
  .bar-grow {
    transform-origin: bottom;
    animation: growY 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  /* Compare bars grow from the left */
  .bar-fill {
    transform-origin: left;
    animation: growX 0.9s cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  /* Gentle pulsing "live" dot */
  .live-dot {
    animation: pulseDot 1.8s ease-in-out infinite;
  }

  /* Logo eye blinks now and then */
  .logo-eye {
    animation: blink 6s ease-in-out infinite;
    transform-origin: center;
  }

  /* Compare / table scrollbar */
  .compare-table {
    -webkit-overflow-scrolling: touch;
  }
  .compare-table::-webkit-scrollbar {
    height: 8px;
  }
  .compare-table::-webkit-scrollbar-track {
    background: #ecfdf5;
    border-radius: 999px;
  }
  .compare-table::-webkit-scrollbar-thumb {
    background: var(--color-brand);
    border-radius: 999px;
  }
  .compare-table::-webkit-scrollbar-thumb:hover {
    background: var(--color-brand-dark);
  }

  /* ===== MAMA MODE =====
     Tailwind text sizes read from --text-* variables, so overriding them on
     the .mama-mode wrapper makes every text-* utility inside it bigger.
     xs-2xl are doubled; the very large heading sizes are scaled less so
     they never overflow a phone screen. */
  .mama-mode {
    --text-xs: 1.5rem;
    --text-sm: 1.75rem;
    --text-base: 2rem;
    --text-lg: 2.25rem;
    --text-xl: 2.5rem;
    --text-2xl: 3rem;
    --text-3xl: 3.25rem;
    --text-4xl: 3.5rem;
    --text-5xl: 4rem;
    --text-6xl: 4.5rem;
    overflow-wrap: anywhere;
  }
  /* Bigger tap targets for buttons and form controls */
  .mama-mode :is(button, select, input) {
    min-height: 3.75rem;
  }
}

/* ===== Keyframes ===== */
@keyframes floatUp {
  0% { opacity: 0; transform: translateY(30px); }
  100% { opacity: 1; transform: translateY(0); }
}
@keyframes pageIn {
  0% { opacity: 0; transform: translateY(10px); }
  100% { opacity: 1; transform: translateY(0); }
}
@keyframes growY {
  0% { transform: scaleY(0); }
  100% { transform: scaleY(1); }
}
@keyframes growX {
  0% { transform: scaleX(0); }
  100% { transform: scaleX(1); }
}
@keyframes pulseDot {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.4; transform: scale(1.5); }
}
@keyframes blink {
  0%, 94%, 100% { transform: scaleY(1); }
  97% { transform: scaleY(0.1); }
}

/* Respect users who prefer reduced motion */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
'@ | Set-Content -LiteralPath '.\src\index.css' -Encoding utf8

Write-Host 'Writing src/data.js'
@'
// MARKET EYE - Global Market Price Data
// Realistic mock prices collected from major markets across the world.
// `rawPrices` is the hand-written list; `prices` (exported below) adds an id,
// today's verification count and a 7-day price history to every entry.

const rawPrices = [
  // ===== LAGOS, NIGERIA =====
  { item: "Rice (50kg)", country: "Nigeria", city: "Lagos", market: "Mile 12 Market", price: 78000, currency: "NGN", trend: "up", verifiedCount: 214 },
  { item: "Rice (50kg)", country: "Nigeria", city: "Lagos", market: "Daleko Market", price: 74500, currency: "NGN", trend: "up", verifiedCount: 187 },
  { item: "Rice (50kg)", country: "Nigeria", city: "Lagos", market: "Oyingbo Market", price: 76000, currency: "NGN", trend: "up", verifiedCount: 156 },
  { item: "Tomatoes (1kg)", country: "Nigeria", city: "Lagos", market: "Mile 12 Market", price: 1200, currency: "NGN", trend: "down", verifiedCount: 342 },
  { item: "Tomatoes (1kg)", country: "Nigeria", city: "Lagos", market: "Daleko Market", price: 1050, currency: "NGN", trend: "down", verifiedCount: 189 },
  { item: "Onions (1kg)", country: "Nigeria", city: "Lagos", market: "Mile 12 Market", price: 900, currency: "NGN", trend: "down", verifiedCount: 276 },
  { item: "Eggs (Crate of 30)", country: "Nigeria", city: "Lagos", market: "Oyingbo Market", price: 3800, currency: "NGN", trend: "up", verifiedCount: 401 },
  { item: "Eggs (Crate of 30)", country: "Nigeria", city: "Lagos", market: "Ketu Market", price: 3650, currency: "NGN", trend: "up", verifiedCount: 145 },
  { item: "Bread (Loaf)", country: "Nigeria", city: "Lagos", market: "Ojota Market", price: 1000, currency: "NGN", trend: "up", verifiedCount: 220 },
  { item: "Chicken (1kg)", country: "Nigeria", city: "Lagos", market: "Balogun Market", price: 4500, currency: "NGN", trend: "up", verifiedCount: 198 },
  { item: "Chicken (1kg)", country: "Nigeria", city: "Lagos", market: "Ketu Market", price: 4200, currency: "NGN", trend: "up", verifiedCount: 167 },

  // ===== IBADAN, NIGERIA =====
  { item: "Rice (50kg)", country: "Nigeria", city: "Ibadan", market: "Oja Oba Market", price: 70000, currency: "NGN", trend: "up", verifiedCount: 178 },
  { item: "Rice (50kg)", country: "Nigeria", city: "Ibadan", market: "Bodija Market", price: 71500, currency: "NGN", trend: "up", verifiedCount: 132 },
  { item: "Tomatoes (1kg)", country: "Nigeria", city: "Ibadan", market: "Bodija Market", price: 1000, currency: "NGN", trend: "down", verifiedCount: 211 },
  { item: "Onions (1kg)", country: "Nigeria", city: "Ibadan", market: "Oja Oba Market", price: 700, currency: "NGN", trend: "down", verifiedCount: 245 },
  { item: "Eggs (Crate of 30)", country: "Nigeria", city: "Ibadan", market: "Oje Market", price: 3400, currency: "NGN", trend: "up", verifiedCount: 154 },
  { item: "Bread (Loaf)", country: "Nigeria", city: "Ibadan", market: "Dugbe Market", price: 900, currency: "NGN", trend: "up", verifiedCount: 118 },
  { item: "Chicken (1kg)", country: "Nigeria", city: "Ibadan", market: "Bodija Market", price: 4000, currency: "NGN", trend: "up", verifiedCount: 143 },

  // ===== NAIROBI, KENYA =====
  { item: "Rice (50kg)", country: "Kenya", city: "Nairobi", market: "Marikiti Market", price: 8500, currency: "KES", trend: "up", verifiedCount: 265 },
  { item: "Rice (50kg)", country: "Kenya", city: "Nairobi", market: "City Market", price: 8900, currency: "KES", trend: "up", verifiedCount: 172 },
  { item: "Tomatoes (1kg)", country: "Kenya", city: "Nairobi", market: "Marikiti Market", price: 180, currency: "KES", trend: "down", verifiedCount: 324 },
  { item: "Tomatoes (1kg)", country: "Kenya", city: "Nairobi", market: "Gikomba Market", price: 155, currency: "KES", trend: "down", verifiedCount: 287 },
  { item: "Onions (1kg)", country: "Kenya", city: "Nairobi", market: "Marikiti Market", price: 120, currency: "KES", trend: "down", verifiedCount: 298 },
  { item: "Eggs (Crate of 30)", country: "Kenya", city: "Nairobi", market: "City Market", price: 450, currency: "KES", trend: "up", verifiedCount: 356 },
  { item: "Eggs (Crate of 30)", country: "Kenya", city: "Nairobi", market: "Gikomba Market", price: 420, currency: "KES", trend: "up", verifiedCount: 190 },
  { item: "Bread (Loaf)", country: "Kenya", city: "Nairobi", market: "City Market", price: 70, currency: "KES", trend: "up", verifiedCount: 210 },
  { item: "Chicken (1kg)", country: "Kenya", city: "Nairobi", market: "Gikomba Market", price: 600, currency: "KES", trend: "up", verifiedCount: 233 },

  // ===== MUMBAI, INDIA =====
  { item: "Rice (50kg)", country: "India", city: "Mumbai", market: "APMC Vashi Market", price: 3500, currency: "INR", trend: "down", verifiedCount: 189 },
  { item: "Rice (50kg)", country: "India", city: "Mumbai", market: "Crawford Market", price: 3750, currency: "INR", trend: "down", verifiedCount: 142 },
  { item: "Tomatoes (1kg)", country: "India", city: "Mumbai", market: "APMC Vashi Market", price: 60, currency: "INR", trend: "up", verifiedCount: 405 },
  { item: "Onions (1kg)", country: "India", city: "Mumbai", market: "APMC Vashi Market", price: 40, currency: "INR", trend: "down", verifiedCount: 378 },
  { item: "Onions (1kg)", country: "India", city: "Mumbai", market: "Crawford Market", price: 48, currency: "INR", trend: "down", verifiedCount: 156 },
  { item: "Eggs (Crate of 30)", country: "India", city: "Mumbai", market: "Crawford Market", price: 210, currency: "INR", trend: "up", verifiedCount: 267 },
  { item: "Bread (Loaf)", country: "India", city: "Mumbai", market: "Crawford Market", price: 45, currency: "INR", trend: "up", verifiedCount: 194 },
  { item: "Chicken (1kg)", country: "India", city: "Mumbai", market: "Crawford Market", price: 280, currency: "INR", trend: "up", verifiedCount: 312 },

  // ===== MANILA, PHILIPPINES =====
  { item: "Rice (50kg)", country: "Philippines", city: "Manila", market: "Quiapo Market", price: 2600, currency: "PHP", trend: "up", verifiedCount: 156 },
  { item: "Rice (50kg)", country: "Philippines", city: "Manila", market: "Divisoria Market", price: 2450, currency: "PHP", trend: "up", verifiedCount: 203 },
  { item: "Tomatoes (1kg)", country: "Philippines", city: "Manila", market: "Quiapo Market", price: 120, currency: "PHP", trend: "down", verifiedCount: 178 },
  { item: "Onions (1kg)", country: "Philippines", city: "Manila", market: "Divisoria Market", price: 140, currency: "PHP", trend: "up", verifiedCount: 231 },
  { item: "Eggs (Crate of 30)", country: "Philippines", city: "Manila", market: "Quiapo Market", price: 220, currency: "PHP", trend: "up", verifiedCount: 265 },
  { item: "Bread (Loaf)", country: "Philippines", city: "Manila", market: "Divisoria Market", price: 80, currency: "PHP", trend: "up", verifiedCount: 149 },
  { item: "Chicken (1kg)", country: "Philippines", city: "Manila", market: "Quiapo Market", price: 190, currency: "PHP", trend: "down", verifiedCount: 288 },

  // ===== NEW YORK, USA =====
  { item: "Rice (50kg)", country: "USA", city: "New York", market: "Chinatown Supermarket", price: 65, currency: "USD", trend: "up", verifiedCount: 98 },
  { item: "Rice (50kg)", country: "USA", city: "New York", market: "Essex Street Market", price: 72, currency: "USD", trend: "up", verifiedCount: 76 },
  { item: "Tomatoes (1kg)", country: "USA", city: "New York", market: "Union Square Greenmarket", price: 5, currency: "USD", trend: "down", verifiedCount: 134 },
  { item: "Onions (1kg)", country: "USA", city: "New York", market: "Essex Street Market", price: 3.5, currency: "USD", trend: "down", verifiedCount: 121 },
  { item: "Eggs (Crate of 30)", country: "USA", city: "New York", market: "Essex Street Market", price: 12, currency: "USD", trend: "up", verifiedCount: 187 },
  { item: "Bread (Loaf)", country: "USA", city: "New York", market: "Union Square Greenmarket", price: 4, currency: "USD", trend: "up", verifiedCount: 156 },
  { item: "Chicken (1kg)", country: "USA", city: "New York", market: "Chinatown Supermarket", price: 6, currency: "USD", trend: "down", verifiedCount: 143 },
];

// ===== Helpers: deterministic "random" numbers =====
// Seeded so the history chart and verification counts are the same on every
// render and every reload (no Math.random in the UI).
const hashString = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const seededRandom = (seed) => {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/**
 * Build 7 daily prices (oldest -> newest). The last value is the current
 * price. Walking backwards, rising items start lower and falling items start
 * higher, with a little daily noise so the bars look natural.
 */
const buildHistory = (entry) => {
  const rand = seededRandom(hashString(`${entry.item}|${entry.city}|${entry.market}`));
  const drift = entry.trend === "up" ? 0.012 : -0.012;
  const round = (n) => (n >= 100 ? Math.round(n) : Math.round(n * 100) / 100);

  const days = [entry.price];
  for (let i = 1; i < 7; i++) {
    const step = drift + (rand() - 0.5) * 0.03;
    days.unshift(round(days[0] / (1 + step)));
  }
  return days;
};

// ===== Main export: every price, enriched =====
export const prices = rawPrices.map((p, i) => {
  const seed = hashString(`${p.item}|${p.city}|${p.market}`);
  return {
    ...p,
    id: `${p.city}-${i}`,
    // "Verified by X people today" - roughly 8-18% of all-time verifications
    verifiedToday: Math.max(5, Math.round(p.verifiedCount * (0.08 + (seed % 100) / 1000))),
    history: buildHistory(p),
  };
});

// ===== Item emojis =====
// Keyed by short item name (used for the quick-pick chips in Search).
export const itemEmoji = {
  Rice: "🍚",
  Tomatoes: "🍅",
  Onions: "🧅",
  Eggs: "🥚",
  Bread: "🍞",
  Chicken: "🍗",
};

// Emoji for a full item name such as "Rice (50kg)"
export const getItemEmoji = (item) => {
  const match = Object.keys(itemEmoji).find((name) => item.startsWith(name));
  return match ? itemEmoji[match] : "🛒";
};

export const cityFlags = {
  Lagos: "🇳🇬",
  Ibadan: "🇳🇬",
  Nairobi: "🇰🇪",
  Mumbai: "🇮🇳",
  Manila: "🇵🇭",
  "New York": "🇺🇸",
};

// ===== Leaderboard: "Top Reporters This Week" =====
export const leaderboard = [
  { name: "Mama Nkechi", city: "Lagos", reports: 15 },
  { name: "Raj", city: "Mumbai", reports: 12 },
  { name: "Wanjiru", city: "Nairobi", reports: 10 },
  { name: "Maria", city: "Manila", reports: 9 },
  { name: "Tunde", city: "Ibadan", reports: 7 },
];

// ===== Currency =====
// Fixed USD conversion rates
export const usdRates = {
  NGN: 1500,
  KES: 130,
  INR: 83,
  PHP: 58,
  USD: 1,
};

export const currencySymbols = { NGN: "₦", KES: "KSh", INR: "₹", PHP: "₱", USD: "$" };

export const formatPrice = (price, currency) => {
  const symbol = currencySymbols[currency] || "";
  const formatted =
    price >= 1000
      ? Math.round(price).toLocaleString("en-US")
      : price.toLocaleString("en-US", { maximumFractionDigits: 2 });
  return `${symbol} ${formatted}`;
};

export const toUSD = (price, currency) => {
  const rate = usdRates[currency];
  return rate ? price / rate : price;
};
'@ | Set-Content -LiteralPath '.\src\data.js' -Encoding utf8

Write-Host 'Writing src/i18n.js'
@'
// MARKET EYE - UI translations.
// "en" = English, "pn" = Nigerian Pidgin.
// Use {placeholders} for values; they are filled in by t(key, { name: value }).

export const translations = {
  en: {
    // Navbar
    "nav.home": "Home",
    "nav.search": "Search Prices",
    "nav.compare": "Compare",
    "nav.report": "Report",
    "toggle.mama": "Mama Mode",

    // Hero
    "hero.badge": "🌍 Trusted in 6 cities worldwide",
    "hero.title": "Know The Real Price\nBefore You Go Market",
    "hero.subtitle": "No more cheating. Check, Compare, Report — From Nigeria to the World.",
    "hero.cta": "Check Price Now →",
    "stats.markets": "Markets Covered",
    "stats.prices": "Prices Verified",
    "stats.countries": "Countries",

    // Featured
    "featured.title": "Today's Verified Prices",
    "featured.subtitle": "Live updates from the community",
    "featured.seeAll": "See all prices →",

    // Price card
    "trend.up": "▲ Rising",
    "trend.down": "▼ Falling",
    "card.cheat": "⚠️ CHEAT ALERT — Real price is lower",
    "card.verifiedAll": "{n} verified all-time",
    "trust.today": "Verified by {n} people today ✅",
    "history.title": "Last 7 days",
    "history.today": "Today",

    // How it works
    "how.title": "How MARKET EYE Works",
    "how.check": "Check",
    "how.checkDesc": "Search real prices for food items in your city before leaving home.",
    "how.compare": "Compare",
    "how.compareDesc": "See prices side by side across Lagos, Nairobi, Mumbai and Manila.",
    "how.report": "Report",
    "how.reportDesc": "Spotted an outrageous price? Report it and protect your community.",

    // Leaderboard
    "board.title": "Top Reporters This Week",
    "board.subtitle": "Community heroes keeping market prices honest",
    "board.reports": "{n} reports",

    // Story
    "story.kicker": "Our Story",
    "story.title": "Built by a Nigerian Student to stop market cheating for his parents",
    "story.body":
      "Every market day, honest buyers have no way to tell a fair price from a fake one. MARKET EYE puts the real price in your pocket, checked by people just like you.",
    "story.photo": "Founder photo goes here",

    // Search
    "search.title": "Check Real Prices 💰",
    "search.subtitle": "Filter by location or search an item before you go to market.",
    "search.country": "Country",
    "search.city": "City",
    "search.item": "Search Item",
    "search.allCountries": "All Countries",
    "search.allCities": "All Cities",
    "search.placeholder": "e.g. Rice, Tomatoes...",
    "search.quick": "Quick pick",
    "search.foundOne": "{n} price found",
    "search.foundMany": "{n} prices found",
    "search.emptyTitle": "No prices found",
    "search.emptyBody": "Try a different item or city, or clear your filters to see everything.",
    "search.clear": "Clear filters",

    // Compare
    "compare.title": "Compare Prices Across Cities 🌍",
    "compare.subtitle": "Same item, different countries — local currency and USD side by side.",
    "compare.choose": "Choose an item",
    "compare.cheapest": "CHEAPEST",
    "compare.priciest": "MOST EXPENSIVE",
    "compare.above": "+{n}% vs cheapest",
    "compare.local": "Local Price",
    "compare.usd": "USD Equivalent",
    "compare.trend": "Trend",
    "compare.summary": "Cheapest in {cheap} · Most expensive in {pricey} · {n}% price gap",
    "compare.rates": "Fixed conversion rates:",
    "compare.emptyTitle": "Nothing to compare yet",
    "compare.emptyBody": "No prices are available for this item.",

    // Report
    "report.title": "Report a Price 📝",
    "report.subtitle": "Help your community by reporting what you paid at the market.",
    "report.thanks": "✅ Thank you! You helped your community.",
    "report.name": "Your Name",
    "report.country": "Country",
    "report.city": "City",
    "report.market": "Market",
    "report.item": "Item",
    "report.price": "Price Paid",
    "report.submit": "Submit Report 🚀",
    "report.community": "Community Reports ({n})",
    "report.by": "Reported by {name} · {date}",
    "report.emptyTitle": "No reports yet",
    "report.emptyBody": "Be the first to report a price. Your reports are saved on this device.",
    "report.clear": "Clear all",
    "report.clearConfirm": "Delete all saved reports on this device?",

    // Footer
    "footer.tagline":
      "Know The Real Price Anywhere. Community-verified prices from Nigeria, Kenya, India, Philippines and beyond.",
    "footer.copy": "© 2026 MARKET EYE · Built to protect buyers from overpricing.",
  },

  pn: {
    "nav.home": "Home",
    "nav.search": "Check Price",
    "nav.compare": "Compare Am",
    "nav.report": "Report Am",
    "toggle.mama": "Mama Mode",

    "hero.badge": "🌍 People dey trust us for 6 cities worldwide",
    "hero.title": "Know Price Before You Enter Market,\nNo Make Dem Cheat You",
    "hero.subtitle": "No more cheating o! Check, Compare, Report — From Naija reach the whole world.",
    "hero.cta": "Go Check Price Now →",
    "stats.markets": "Markets Wey We Cover",
    "stats.prices": "Prices Wey Dem Confirm",
    "stats.countries": "Countries",

    "featured.title": "Today Prices Wey Dem Confirm",
    "featured.subtitle": "Fresh gist from the community",
    "featured.seeAll": "See all prices →",

    "trend.up": "▲ E Dey Go Up",
    "trend.down": "▼ E Dey Come Down",
    "card.cheat": "⚠️ NA CHEAT BE THIS — Correct price dey lower",
    "card.verifiedAll": "{n} don confirm am",
    "trust.today": "{n} people confirm am today ✅",
    "history.title": "Last 7 days",
    "history.today": "Today",

    "how.title": "How MARKET EYE Dey Work",
    "how.check": "Check",
    "how.checkDesc": "Check correct price of food for your city before you comot house.",
    "how.compare": "Compare",
    "how.compareDesc": "See price side by side for Lagos, Nairobi, Mumbai and Manila.",
    "how.report": "Report",
    "how.reportDesc": "You see wahala price? Report am make you protect your people.",

    "board.title": "Who Dey Report Pass This Week",
    "board.subtitle": "Community heroes wey dey make market price straight",
    "board.reports": "{n} reports",

    "story.kicker": "Our Story",
    "story.title": "Nigerian student build am so dem no go cheat im parents for market",
    "story.body":
      "Every market day, correct buyer no fit know which price na real and which one na lie. MARKET EYE put the real price for your pocket, people like you don confirm am.",
    "story.photo": "Founder photo go dey here",

    "search.title": "Check Real Prices 💰",
    "search.subtitle": "Pick your place or search item before you enter market.",
    "search.country": "Country",
    "search.city": "City",
    "search.item": "Search Item",
    "search.allCountries": "All Countries",
    "search.allCities": "All Cities",
    "search.placeholder": "e.g. Rice, Tomatoes...",
    "search.quick": "Quick pick",
    "search.foundOne": "{n} price dey",
    "search.foundMany": "{n} prices dey",
    "search.emptyTitle": "We no see any price",
    "search.emptyBody": "Try another item or city, or clear your filters make you see everything.",
    "search.clear": "Clear filters",

    "compare.title": "Compare Prices Across Cities 🌍",
    "compare.subtitle": "Same item, different country — local money and dollar side by side.",
    "compare.choose": "Choose item",
    "compare.cheapest": "NA THE CHEAPEST",
    "compare.priciest": "NA THE COSTLIEST",
    "compare.above": "+{n}% pass the cheapest",
    "compare.local": "Local Price",
    "compare.usd": "Dollar Price",
    "compare.trend": "Trend",
    "compare.summary": "Cheapest for {cheap} · Costliest for {pricey} · {n}% price gap",
    "compare.rates": "Fixed exchange rate:",
    "compare.emptyTitle": "Nothing to compare yet",
    "compare.emptyBody": "No price dey for this item.",

    "report.title": "Report a Price 📝",
    "report.subtitle": "Help your people by telling dem wetin you pay for market.",
    "report.thanks": "✅ Thank you! You don help your community.",
    "report.name": "Your Name",
    "report.country": "Country",
    "report.city": "City",
    "report.market": "Market",
    "report.item": "Item",
    "report.price": "Price Wey You Pay",
    "report.submit": "Send Report 🚀",
    "report.community": "Community Reports ({n})",
    "report.by": "{name} report am · {date}",
    "report.emptyTitle": "Nobody don report yet",
    "report.emptyBody": "Be the first person to report price. We go save your report for this phone.",
    "report.clear": "Clear all",
    "report.clearConfirm": "Delete all the reports wey dey this device?",

    "footer.tagline":
      "Know The Real Price Anywhere. Prices wey community don confirm from Nigeria, Kenya, India, Philippines and beyond.",
    "footer.copy": "© 2026 MARKET EYE · We build am to protect buyers from overpricing.",
  },
};
'@ | Set-Content -LiteralPath '.\src\i18n.js' -Encoding utf8

Write-Host 'Writing src/context/SettingsContext.jsx'
@'
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { translations } from "../i18n";

/**
 * Global UI settings: Mama Mode + language (English / Pidgin).
 * Persisted in localStorage so they survive a page reload.
 */
const STORAGE_KEY = "market-eye-settings";
const SettingsContext = createContext(null);

const loadSettings = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return { mama: Boolean(saved.mama), lang: saved.lang === "pn" ? "pn" : "en" };
  } catch {
    return { mama: false, lang: "en" };
  }
};

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(loadSettings);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      /* storage may be unavailable (private mode) - ignore */
    }
  }, [settings]);

  // Translate a key, falling back to English, then to the key itself.
  const t = useCallback(
    (key, vars = {}) => {
      const text = translations[settings.lang]?.[key] ?? translations.en[key] ?? key;
      return text.replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? `{${name}}`);
    },
    [settings.lang]
  );

  const value = useMemo(
    () => ({
      mama: settings.mama,
      lang: settings.lang,
      toggleMama: () => setSettings((s) => ({ ...s, mama: !s.mama })),
      setLang: (lang) => setSettings((s) => ({ ...s, lang })),
      t,
    }),
    [settings, t]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used inside <SettingsProvider>");
  return ctx;
}
'@ | Set-Content -LiteralPath '.\src\context\SettingsContext.jsx' -Encoding utf8

Write-Host 'Writing src/hooks/useLocalStorage.js'
@'
import { useEffect, useState } from "react";

/**
 * useState that persists to localStorage.
 * - Reads the saved value once on first render (survives page reloads).
 * - Writes whenever the value changes.
 * - Stays in sync across browser tabs via the "storage" event.
 * All storage access is wrapped in try/catch so private mode or a full
 * quota never crashes the app.
 */
export default function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw !== null ? JSON.parse(raw) : initialValue;
    } catch {
      return initialValue;
    }
  });

  // Save on every change
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage unavailable - keep working in memory */
    }
  }, [key, value]);

  // Pick up changes made in another tab
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== key || e.newValue === null) return;
      try {
        setValue(JSON.parse(e.newValue));
      } catch {
        /* ignore malformed data */
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [key]);

  return [value, setValue];
}
'@ | Set-Content -LiteralPath '.\src\hooks\useLocalStorage.js' -Encoding utf8

Write-Host 'Writing src/components/Compare.jsx'
@'
import { useMemo, useState } from "react";
import { cityFlags, currencySymbols, formatPrice, getItemEmoji, prices, toUSD, usdRates } from "../data";
import { useSettings } from "../context/SettingsContext";
import TrendBadge from "./TrendBadge";
import EmptyState from "./EmptyState";

const compareCities = [...new Set(prices.map((p) => p.city))];
const items = [...new Set(prices.map((p) => p.item))];

// Full class names (no string-building) so Tailwind can detect them
const tones = {
  cheapest: { border: "border-emerald-500", bar: "bg-emerald-500", badge: "bg-emerald-500 text-white" },
  priciest: { border: "border-red-500", bar: "bg-red-500", badge: "bg-red-500 text-white" },
  middle: { border: "border-gray-200", bar: "bg-amber-400", badge: "bg-amber-100 text-amber-800" },
};

export default function Compare() {
  const { t, mama } = useSettings();
  const [selectedItem, setSelectedItem] = useState(items[0]);

  // One row per city for the chosen item, ranked by USD price (cheapest first).
  // Ranking uses USD so currencies are compared fairly.
  const rows = useMemo(() => {
    const list = compareCities
      .map((city) => {
        const entry = prices.find((p) => p.item === selectedItem && p.city === city);
        return entry ? { city, entry, usd: toUSD(entry.price, entry.currency) } : null;
      })
      .filter(Boolean)
      .sort((a, b) => a.usd - b.usd);

    const cheapest = list[0]?.usd ?? 0;
    const priciest = list[list.length - 1]?.usd ?? 0;
    return { list, cheapest, priciest };
  }, [selectedItem]);

  const { list, cheapest, priciest } = rows;
  const gap = cheapest ? Math.round(((priciest - cheapest) / cheapest) * 100) : 0;

  const rateNote = Object.entries(usdRates)
    .filter(([cur]) => cur !== "USD")
    .map(([cur, rate]) => `${currencySymbols[cur]} ${rate.toLocaleString("en-US")}`)
    .join(" · ");

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-2">{t("compare.title")}</h1>
      {!mama && <p className="text-gray-500 mb-8">{t("compare.subtitle")}</p>}

      <div className="mb-6">
        <label className="block text-sm font-semibold text-gray-700 mb-2">{t("compare.choose")}</label>
        <select
          value={selectedItem}
          onChange={(e) => setSelectedItem(e.target.value)}
          className="border-2 border-gray-200 rounded-xl px-4 py-3 focus:border-brand focus:outline-none font-medium max-w-xs w-full bg-white"
        >
          {items.map((item) => (
            <option key={item} value={item}>
              {getItemEmoji(item)} {item}
            </option>
          ))}
        </select>
      </div>

      {list.length === 0 ? (
        <EmptyState icon="⚖️" title={t("compare.emptyTitle")} message={t("compare.emptyBody")} />
      ) : (
        <>
          {/* Summary strip */}
          {!mama && (
            <div className="bg-brand-soft border-2 border-emerald-200 text-emerald-900 rounded-2xl px-5 py-4 mb-6 font-semibold text-sm md:text-base">
              💡{" "}
              {t("compare.summary", {
                cheap: list[0].city,
                pricey: list[list.length - 1].city,
                n: gap,
              })}
            </div>
          )}

          <ul className="space-y-4">
            {list.map(({ city, entry, usd }, i) => {
              const rank = i === 0 ? "cheapest" : i === list.length - 1 ? "priciest" : "middle";
              const tone = tones[rank];
              const above = cheapest ? Math.round(((usd - cheapest) / cheapest) * 100) : 0;
              const width = priciest ? Math.max(6, (usd / priciest) * 100) : 0;

              return (
                <li
                  key={`${selectedItem}-${city}`}
                  className={`price-card card-enter bg-white rounded-2xl shadow-lg p-5 border-l-8 ${tone.border}`}
                  style={{ animationDelay: `${i * 70}ms` }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-extrabold text-lg text-gray-900">
                        <span aria-hidden="true">{cityFlags[city] ?? "🌍"}</span> {city}
                      </h3>
                      {!mama && (
                        <p className="text-sm text-gray-500">
                          {entry.country} · {entry.market}
                        </p>
                      )}
                    </div>
                    <span className={`text-xs font-bold px-3 py-1 rounded-full ${tone.badge}`}>
                      {rank === "cheapest"
                        ? `✅ ${t("compare.cheapest")}`
                        : rank === "priciest"
                          ? `🔺 ${t("compare.priciest")}`
                          : t("compare.above", { n: above })}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 md:grid-cols-3 gap-4 items-end">
                    <div>
                      {!mama && <div className="text-xs text-gray-400 font-semibold">{t("compare.local")}</div>}
                      <div className="text-xl font-extrabold text-brand">
                        {formatPrice(entry.price, entry.currency)}
                      </div>
                    </div>
                    {!mama && (
                      <>
                        <div>
                          <div className="text-xs text-gray-400 font-semibold">{t("compare.usd")}</div>
                          <div className="text-xl font-bold text-gray-800">${usd.toFixed(2)}</div>
                        </div>
                        <div className="col-span-2 md:col-span-1">
                          <div className="text-xs text-gray-400 font-semibold mb-1">{t("compare.trend")}</div>
                          <TrendBadge trend={entry.trend} />
                        </div>
                      </>
                    )}
                  </div>

                  {/* Relative USD price bar */}
                  <div className="mt-4 h-3 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`bar-fill h-full rounded-full ${tone.bar}`}
                      style={{ width: `${width}%`, animationDelay: `${i * 70 + 150}ms` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {!mama && (
        <p className="text-xs text-gray-400 mt-4">
          {t("compare.rates")} 1 USD = {rateNote}
        </p>
      )}
    </div>
  );
}
'@ | Set-Content -LiteralPath '.\src\components\Compare.jsx' -Encoding utf8

Write-Host 'Writing src/components/EmptyState.jsx'
@'
/**
 * Friendly empty state used when a list has nothing to show.
 * Props: icon (emoji), title, message, actionLabel + onAction (optional button).
 */
export default function EmptyState({ icon = "🔍", title, message, actionLabel, onAction }) {
  return (
    <div className="card-enter text-center py-14 px-6 bg-white rounded-3xl border-2 border-dashed border-emerald-200 max-w-xl mx-auto">
      <div className="text-6xl mb-4" aria-hidden="true">
        {icon}
      </div>
      <h3 className="text-xl font-extrabold text-gray-900">{title}</h3>
      {message && <p className="text-gray-500 mt-2 max-w-sm mx-auto">{message}</p>}
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-6 bg-brand text-white font-bold px-6 py-3 rounded-2xl shadow hover:bg-brand-dark hover:scale-105 transition-all duration-200"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
'@ | Set-Content -LiteralPath '.\src\components\EmptyState.jsx' -Encoding utf8

Write-Host 'Writing src/components/Footer.jsx'
@'
import { useSettings } from "../context/SettingsContext";

export default function Footer() {
  const { t, mama } = useSettings();

  return (
    <footer className="bg-brand text-white mt-16">
      <div className="max-w-7xl mx-auto px-4 py-10 text-center">
        <div className="text-xl font-extrabold mb-2">👁 MARKET EYE</div>
        {!mama && (
          <>
            <p className="text-emerald-200 text-sm max-w-md mx-auto">{t("footer.tagline")}</p>
            <p className="text-emerald-300/60 text-xs mt-6">{t("footer.copy")}</p>
          </>
        )}
      </div>
    </footer>
  );
}
'@ | Set-Content -LiteralPath '.\src\components\Footer.jsx' -Encoding utf8

Write-Host 'Writing src/components/Home.jsx'
@'
import { prices } from "../data";
import { useSettings } from "../context/SettingsContext";
import PriceCard from "./PriceCard";
import Leaderboard from "./Leaderboard";
import StorySection from "./StorySection";

// Entries highlighted in "Today's Verified Prices" ([item, city])
const featured = [
  ["Rice (50kg)", "Lagos"],
  ["Tomatoes (1kg)", "Nairobi"],
  ["Eggs (Crate of 30)", "Mumbai"],
]
  .map(([item, city]) => prices.find((p) => p.item === item && p.city === city))
  .filter(Boolean);

const steps = [
  { step: "1", icon: "🔎", key: "check" },
  { step: "2", icon: "⚖️", key: "compare" },
  { step: "3", icon: "📝", key: "report" },
];

export default function Home({ goTo }) {
  const { t, mama } = useSettings();

  return (
    <div>
      {/* ===== HERO ===== */}
      <section className="bg-gradient-to-br from-brand via-brand to-brand-dark text-white">
        <div className="max-w-7xl mx-auto px-4 py-16 md:py-28 text-center">
          {!mama && (
            <span className="inline-block bg-white/15 text-emerald-100 text-xs md:text-sm font-semibold px-4 py-1.5 rounded-full mb-6 tracking-wide">
              {t("hero.badge")}
            </span>
          )}
          {/* whitespace-pre-line turns the \n in the translation into a line break */}
          <h1 className="text-4xl md:text-6xl font-extrabold leading-tight mb-5 hero-animate whitespace-pre-line">
            {t("hero.title")}
          </h1>
          {!mama && (
            <p className="text-lg md:text-2xl text-emerald-100 mb-10 max-w-2xl mx-auto">
              {t("hero.subtitle")}
            </p>
          )}
          <button
            onClick={() => goTo("search")}
            className={`bg-white text-brand font-bold text-lg px-10 py-4 rounded-2xl shadow-xl hover:scale-105 transition-transform duration-200 ${
              mama ? "mt-6" : ""
            }`}
          >
            {t("hero.cta")}
          </button>

          {!mama && (
            <div className="grid grid-cols-3 gap-4 mt-14 max-w-2xl mx-auto text-sm md:text-base">
              <div>
                <div className="text-2xl md:text-3xl font-extrabold">38+</div>
                <div className="text-emerald-200">{t("stats.markets")}</div>
              </div>
              <div>
                <div className="text-2xl md:text-3xl font-extrabold">7,900+</div>
                <div className="text-emerald-200">{t("stats.prices")}</div>
              </div>
              <div>
                <div className="text-2xl md:text-3xl font-extrabold">6</div>
                <div className="text-emerald-200">{t("stats.countries")}</div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ===== FEATURED PRICES ===== */}
      <section className="max-w-7xl mx-auto px-4 py-14">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900">
              {t("featured.title")}
            </h2>
            {!mama && <p className="text-gray-500 mt-1">{t("featured.subtitle")}</p>}
          </div>
          {!mama && (
            <button
              onClick={() => goTo("search")}
              className="hidden md:block text-brand font-semibold hover:underline"
            >
              {t("featured.seeAll")}
            </button>
          )}
        </div>

        <div className={`grid gap-6 ${mama ? "grid-cols-1" : "md:grid-cols-3"}`}>
          {featured.map((entry, i) => (
            <div key={entry.id} className="card-enter" style={{ animationDelay: `${i * 100}ms` }}>
              <PriceCard entry={entry} showChart={false} />
            </div>
          ))}
        </div>
      </section>

      {/* ===== HOW IT WORKS ===== */}
      <section className="bg-gray-50 py-14">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900 text-center mb-10">
            {t("how.title")}
          </h2>
          <div className={`grid gap-6 ${mama ? "grid-cols-1" : "md:grid-cols-3"}`}>
            {steps.map(({ step, icon, key }) => (
              <div
                key={step}
                className="price-card bg-white rounded-2xl shadow p-6 text-center"
              >
                <div className="w-12 h-12 mx-auto bg-brand text-white rounded-full flex items-center justify-center font-extrabold text-xl mb-4">
                  {mama ? icon : step}
                </div>
                <h3 className="font-bold text-lg text-gray-900 mb-2">{t(`how.${key}`)}</h3>
                {!mama && <p className="text-gray-500 text-sm">{t(`how.${key}Desc`)}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== LEADERBOARD ===== */}
      <Leaderboard />

      {/* ===== STORY ===== */}
      <StorySection />
    </div>
  );
}
'@ | Set-Content -LiteralPath '.\src\components\Home.jsx' -Encoding utf8

Write-Host 'Writing src/components/Leaderboard.jsx'
@'
import { useSettings } from "../context/SettingsContext";
import { leaderboard } from "../data";

const medals = ["🥇", "🥈", "🥉"];

/** "Top Reporters This Week" - ranked list with proportional bars. */
export default function Leaderboard() {
  const { t } = useSettings();
  const top = Math.max(...leaderboard.map((r) => r.reports));

  return (
    <section className="max-w-3xl mx-auto px-4 py-14">
      <div className="text-center mb-8">
        <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900">🏆 {t("board.title")}</h2>
        <p className="text-gray-500 mt-1">{t("board.subtitle")}</p>
      </div>

      <ol className="bg-white rounded-3xl shadow-lg divide-y divide-gray-100 overflow-hidden">
        {leaderboard.map((r, i) => (
          <li key={r.name} className="px-5 py-4 hover:bg-emerald-50/60 transition-colors">
            <div className="flex items-center gap-3">
              <span className="w-9 text-center text-2xl shrink-0" aria-label={`#${i + 1}`}>
                {medals[i] ?? <span className="text-base font-bold text-gray-400">{i + 1}</span>}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-bold text-gray-900 truncate">
                    {r.name} <span className="font-medium text-gray-500">· {r.city}</span>
                  </span>
                  <span className="text-sm font-extrabold text-brand whitespace-nowrap">
                    {t("board.reports", { n: r.reports })}
                  </span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full mt-2 overflow-hidden">
                  <div
                    className="bar-fill h-full rounded-full bg-brand"
                    style={{ width: `${(r.reports / top) * 100}%`, animationDelay: `${i * 90}ms` }}
                  />
                </div>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
'@ | Set-Content -LiteralPath '.\src\components\Leaderboard.jsx' -Encoding utf8

Write-Host 'Writing src/components/Navbar.jsx'
@'
import { useSettings } from "../context/SettingsContext";

/** English / Pidgin segmented toggle */
function LanguageToggle() {
  const { lang, setLang } = useSettings();
  const options = [
    { code: "en", label: "EN" },
    { code: "pn", label: "Pidgin" },
  ];

  return (
    <div className="flex bg-gray-100 rounded-xl p-1" role="group" aria-label="Language">
      {options.map(({ code, label }) => (
        <button
          key={code}
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors duration-200 ${
            lang === code ? "bg-brand text-white shadow" : "text-gray-600 hover:text-brand"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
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

/**
 * Sticky top navigation.
 * Mobile: logo + toggles on the first row, scrollable tabs below.
 * In Mama Mode the tabs show only big emoji icons.
 */
export default function Navbar({ pages, page, setPage }) {
  const { t, mama } = useSettings();

  return (
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md shadow-md">
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        {/* Logo */}
        <button
          onClick={() => setPage("home")}
          className="order-1 flex items-center gap-2 shrink-0"
          aria-label="MARKET EYE"
        >
          <span className="logo-eye w-10 h-10 bg-brand text-white rounded-xl flex items-center justify-center text-xl font-extrabold">
            👁
          </span>
          {!mama && (
            <span className="text-xl md:text-2xl font-extrabold text-brand">
              MARKET <span className="text-gray-900">EYE</span>
            </span>
          )}
        </button>

        {/* Page tabs */}
        <nav className="order-3 md:order-2 w-full md:w-auto" aria-label="Main">
          <div className="flex gap-1 md:gap-2 overflow-x-auto no-scrollbar justify-between md:justify-start">
            {Object.entries(pages).map(([key, { labelKey, icon }]) => (
              <button
                key={key}
                onClick={() => setPage(key)}
                aria-current={page === key ? "page" : undefined}
                aria-label={t(labelKey)}
                className={`nav-btn flex items-center gap-1.5 px-3 md:px-5 py-2 rounded-xl font-semibold text-sm md:text-base whitespace-nowrap transition-colors duration-200 ${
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

        {/* Toggles */}
        <div className="order-2 md:order-3 flex items-center gap-2">
          <LanguageToggle />
          <MamaToggle />
        </div>
      </div>
    </header>
  );
}
'@ | Set-Content -LiteralPath '.\src\components\Navbar.jsx' -Encoding utf8

Write-Host 'Writing src/components/PriceCard.jsx'
@'
import { useSettings } from "../context/SettingsContext";
import { formatPrice, getItemEmoji } from "../data";
import PriceHistory from "./PriceHistory";
import TrendBadge from "./TrendBadge";
import TrustBadge from "./TrustBadge";

/**
 * One price entry. Used on Home (featured) and Search.
 * - isCheat:   price is >20% above the local average -> red alert styling
 * - showChart: show the 7-day bar chart (Search shows it, Home does not)
 * In Mama Mode only the item emoji + price are shown.
 */
export default function PriceCard({ entry, isCheat = false, showChart = true }) {
  const { mama, t } = useSettings();
  const price = formatPrice(entry.price, entry.currency);
  const emoji = getItemEmoji(entry.item);

  // ----- Mama Mode: emoji + price only -----
  if (mama) {
    return (
      <article
        className={`price-card bg-white rounded-3xl shadow-lg p-5 flex items-center justify-between gap-4 border-l-8 ${
          isCheat ? "border-red-500" : "border-brand"
        }`}
      >
        <span className="text-6xl leading-none" role="img" aria-label={entry.item}>
          {emoji}
        </span>
        <span className="text-right font-extrabold text-brand">
          {price}
          {isCheat && (
            <span className="block text-red-500" role="img" aria-label={t("card.cheat")}>
              ⚠️
            </span>
          )}
        </span>
      </article>
    );
  }

  // ----- Full card -----
  return (
    <article
      className={`price-card bg-white rounded-2xl shadow-lg p-5 border-t-4 ${
        isCheat ? "border-red-500" : "border-brand"
      }`}
    >
      {isCheat && (
        <div className="bg-red-500 text-white text-xs font-bold px-3 py-2 rounded-xl mb-3">
          {t("card.cheat")}
        </div>
      )}

      <div className="flex justify-between items-start gap-3 mb-2">
        <h3 className="font-bold text-lg text-gray-900 flex items-center gap-2">
          <span aria-hidden="true">{emoji}</span>
          {entry.item}
        </h3>
        <TrendBadge trend={entry.trend} />
      </div>

      <div className="text-2xl md:text-3xl font-extrabold text-brand">
        {entry.price.toLocaleString()} <span className="text-sm font-semibold">{entry.currency}</span>
      </div>
      <div className="text-sm text-gray-500 mt-2">{entry.market}</div>
      <div className="text-sm text-gray-500">
        {entry.city}, {entry.country}
      </div>

      <TrustBadge today={entry.verifiedToday} total={entry.verifiedCount} />
      {showChart && <PriceHistory history={entry.history} currency={entry.currency} />}
    </article>
  );
}
'@ | Set-Content -LiteralPath '.\src\components\PriceCard.jsx' -Encoding utf8

Write-Host 'Writing src/components/PriceHistory.jsx'
@'
import { useMemo } from "react";
import { useSettings } from "../context/SettingsContext";
import { formatPrice } from "../data";

/**
 * 7-day price bar chart built only with divs + Tailwind (no chart library).
 * Bar colour compares each day with the day before:
 *   red = price went up (worse for buyers), green = went down, grey = same / first day.
 * `history` is oldest -> newest, the last value is today's price.
 */
export default function PriceHistory({ history, currency }) {
  const { t } = useSettings();

  const min = Math.min(...history);
  const max = Math.max(...history);
  const range = max - min || 1;

  // Short weekday labels ending with today
  const labels = useMemo(
    () =>
      history.map((_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (history.length - 1 - i));
        return d.toLocaleDateString("en-US", { weekday: "short" }).slice(0, 2);
      }),
    [history.length]
  );

  const first = history[0];
  const last = history[history.length - 1];
  const change = ((last - first) / first) * 100;
  const rising = change > 0;

  return (
    <div className="mt-4 pt-4 border-t border-gray-100">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold text-gray-500">{t("history.title")}</span>
        <span className={`text-xs font-bold ${rising ? "text-red-600" : "text-green-700"}`}>
          {rising ? "▲" : "▼"} {Math.abs(change).toFixed(1)}%
        </span>
      </div>

      <div
        className="flex items-end gap-1.5 h-20"
        role="img"
        aria-label={`${t("history.title")}: ${history.map((v) => formatPrice(v, currency)).join(", ")}`}
      >
        {history.map((value, i) => {
          const prev = history[i - 1];
          const tone =
            i === 0 || value === prev ? "bg-gray-300" : value > prev ? "bg-red-400" : "bg-emerald-500";
          const isToday = i === history.length - 1;
          // Keep a minimum height so the lowest day is still visible
          const height = 22 + 78 * ((value - min) / range);

          return (
            <div
              key={i}
              className="flex-1 h-full flex items-end"
              title={`${labels[i]}: ${formatPrice(value, currency)}`}
            >
              <div
                className={`bar-grow w-full rounded-t-md ${tone} ${isToday ? "ring-2 ring-brand/40" : ""}`}
                style={{ height: `${height}%`, animationDelay: `${i * 60}ms` }}
              />
            </div>
          );
        })}
      </div>

      <div className="flex gap-1.5 mt-1">
        {labels.map((label, i) => (
          <span
            key={i}
            className={`flex-1 text-center text-[10px] ${
              i === labels.length - 1 ? "font-bold text-brand" : "text-gray-400"
            }`}
          >
            {i === labels.length - 1 ? t("history.today").slice(0, 3) : label}
          </span>
        ))}
      </div>
    </div>
  );
}
'@ | Set-Content -LiteralPath '.\src\components\PriceHistory.jsx' -Encoding utf8

Write-Host 'Writing src/components/Report.jsx'
@'
import { useEffect, useMemo, useRef, useState } from "react";
import { getItemEmoji, prices } from "../data";
import { useSettings } from "../context/SettingsContext";
import useLocalStorage from "../hooks/useLocalStorage";
import EmptyState from "./EmptyState";

// Same key as the original app, so reports saved before the upgrade still show up.
const STORAGE_KEY = "market-eye-reports";

const emptyForm = { name: "", country: "", city: "", market: "", item: "", price: "" };

// Form fields: `list` links an input to a <datalist> of suggestions.
const fields = [
  { name: "name", labelKey: "report.name", placeholder: "e.g. Adaeze Okafor" },
  { name: "country", labelKey: "report.country", placeholder: "e.g. Nigeria", list: "me-countries" },
  { name: "city", labelKey: "report.city", placeholder: "e.g. Lagos", list: "me-cities" },
  { name: "market", labelKey: "report.market", placeholder: "e.g. Mile 12 Market", list: "me-markets" },
  { name: "item", labelKey: "report.item", placeholder: "e.g. Rice (50kg)", list: "me-items" },
  { name: "price", labelKey: "report.price", placeholder: "e.g. 78000", type: "number" },
];

const unique = (key) => [...new Set(prices.map((p) => p[key]))];

export default function Report() {
  const { t, mama } = useSettings();
  const [form, setForm] = useState(emptyForm);
  const [submitted, setSubmitted] = useState(false);
  // Saved on this device and restored after a reload
  const [reports, setReports] = useLocalStorage(STORAGE_KEY, []);
  const timer = useRef(null);

  // Suggestions for the form inputs
  const suggestions = useMemo(
    () => ({
      "me-countries": unique("country"),
      "me-cities": unique("city"),
      "me-markets": unique("market"),
      "me-items": unique("item"),
    }),
    []
  );

  // Clear the "thank you" timer if the page is left early
  useEffect(() => () => clearTimeout(timer.current), []);

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const newReport = {
      id: Date.now(),
      name: form.name.trim(),
      country: form.country.trim(),
      city: form.city.trim(),
      market: form.market.trim(),
      item: form.item.trim(),
      price: Number(form.price),
      date: new Date().toLocaleDateString(),
    };
    setReports((prev) => [newReport, ...prev]);
    setForm(emptyForm);
    setSubmitted(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSubmitted(false), 4000);
  };

  const clearAll = () => {
    if (window.confirm(t("report.clearConfirm"))) setReports([]);
  };

  const inputCls =
    "w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:border-brand focus:outline-none font-medium bg-white";

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-2">{t("report.title")}</h1>
      {!mama && <p className="text-gray-500 mb-8">{t("report.subtitle")}</p>}

      {submitted && (
        <div
          role="status"
          className="bg-emerald-100 border-2 border-brand text-brand font-bold rounded-2xl px-5 py-4 mb-6 hero-animate"
        >
          {t("report.thanks")}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl shadow-lg p-6 md:p-8 grid md:grid-cols-2 gap-5 mb-10"
      >
        {fields.map(({ name, labelKey, placeholder, list, type }) => (
          <div key={name}>
            <label htmlFor={`f-${name}`} className="block text-sm font-semibold text-gray-700 mb-1">
              {t(labelKey)}
            </label>
            <input
              id={`f-${name}`}
              required
              name={name}
              type={type || "text"}
              min={type === "number" ? "0.01" : undefined}
              step={type === "number" ? "any" : undefined}
              list={list}
              value={form[name]}
              onChange={handleChange}
              placeholder={placeholder}
              className={inputCls}
            />
          </div>
        ))}

        {/* Autocomplete suggestions built from the existing price data */}
        {Object.entries(suggestions).map(([id, values]) => (
          <datalist key={id} id={id}>
            {values.map((v) => (
              <option key={v} value={v} />
            ))}
          </datalist>
        ))}

        <button
          type="submit"
          className="md:col-span-2 bg-brand text-white font-bold text-lg py-4 rounded-2xl shadow-lg hover:scale-[1.02] hover:bg-brand-dark active:scale-95 transition-all duration-200"
        >
          {t("report.submit")}
        </button>
      </form>

      {reports.length === 0 ? (
        <EmptyState
          icon="📝"
          title={t("report.emptyTitle")}
          message={mama ? undefined : t("report.emptyBody")}
        />
      ) : (
        <div>
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="text-2xl font-extrabold text-gray-900">
              {t("report.community", { n: reports.length })}
            </h2>
            <button
              onClick={clearAll}
              className="text-sm font-semibold text-gray-400 hover:text-red-600 transition-colors"
            >
              {t("report.clear")}
            </button>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {reports.map((r, i) => (
              // Older saved reports have no id, so fall back to the index
              <div
                key={r.id ?? i}
                className="price-card card-enter bg-white rounded-2xl shadow p-5 border-l-4 border-brand"
              >
                <div className="font-bold text-gray-900">
                  <span aria-hidden="true">{getItemEmoji(r.item)}</span> {r.item}
                </div>
                <div className="text-xl font-extrabold text-brand mt-1">
                  {Number(r.price).toLocaleString()}
                </div>
                {!mama && (
                  <>
                    <div className="text-sm text-gray-500 mt-2">
                      {r.market}, {r.city}, {r.country}
                    </div>
                    <div className="text-xs text-gray-400 mt-3">
                      {t("report.by", { name: r.name, date: r.date })}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
'@ | Set-Content -LiteralPath '.\src\components\Report.jsx' -Encoding utf8

Write-Host 'Writing src/components/Search.jsx'
@'
import { useMemo, useState } from "react";
import { itemEmoji, prices } from "../data";
import { useSettings } from "../context/SettingsContext";
import PriceCard from "./PriceCard";
import EmptyState from "./EmptyState";

const selectCls =
  "w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:border-brand focus:outline-none font-medium bg-white";

export default function Search() {
  const { t, mama } = useSettings();
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [query, setQuery] = useState("");

  const countries = useMemo(() => [...new Set(prices.map((p) => p.country))], []);
  const cities = useMemo(
    () => [...new Set(prices.filter((p) => !country || p.country === country).map((p) => p.city))],
    [country]
  );

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return prices.filter((p) => {
      const matchCountry = !country || p.country === country;
      const matchCity = !city || p.city === city;
      const matchQuery = !q || p.item.toLowerCase().includes(q) || p.market.toLowerCase().includes(q);
      return matchCountry && matchCity && matchQuery;
    });
  }, [country, city, query]);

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
  }, []);

  const hasFilters = Boolean(country || city || query);
  const clearFilters = () => {
    setCountry("");
    setCity("");
    setQuery("");
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-2">{t("search.title")}</h1>
      {!mama && <p className="text-gray-500 mb-8">{t("search.subtitle")}</p>}

      {/* Filters */}
      <div className="bg-white rounded-2xl shadow-lg p-5 mb-6 grid md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">{t("search.country")}</label>
          <select
            value={country}
            onChange={(e) => {
              setCountry(e.target.value);
              setCity("");
            }}
            className={selectCls}
          >
            <option value="">{t("search.allCountries")}</option>
            {countries.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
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
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">{t("search.item")}</label>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("search.placeholder")}
            className={selectCls}
          />
        </div>
      </div>

      {/* Quick-pick emoji chips (great for Mama Mode) */}
      <div className="flex flex-wrap items-center gap-2 mb-6" role="group" aria-label={t("search.quick")}>
        {Object.entries(itemEmoji).map(([name, emoji]) => {
          const active = query.toLowerCase() === name.toLowerCase();
          return (
            <button
              key={name}
              onClick={() => setQuery(active ? "" : name)}
              aria-pressed={active}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-full font-semibold text-sm border-2 transition-all duration-200 hover:scale-105 ${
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
      <div className="text-sm text-gray-500 mb-4" aria-live="polite">
        {t(filtered.length === 1 ? "search.foundOne" : "search.foundMany", { n: filtered.length })}
      </div>

      <div className={`grid gap-5 ${mama ? "grid-cols-1 md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3"}`}>
        {filtered.map((p, i) => {
          const avg = averages[`${p.item}__${p.city}`];
          const isCheat = Boolean(avg) && p.price > avg * 1.2;
          return (
            <div key={p.id} className="card-enter" style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}>
              <PriceCard entry={p} isCheat={isCheat} />
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <EmptyState
          icon="🔍"
          title={t("search.emptyTitle")}
          message={mama ? undefined : t("search.emptyBody")}
          actionLabel={hasFilters ? t("search.clear") : undefined}
          onAction={clearFilters}
        />
      )}
    </div>
  );
}
'@ | Set-Content -LiteralPath '.\src\components\Search.jsx' -Encoding utf8

Write-Host 'Writing src/components/StorySection.jsx'
@'
import { useSettings } from "../context/SettingsContext";

/** Home page story block with an image placeholder. Hidden in Mama Mode (long text). */
export default function StorySection() {
  const { t, mama } = useSettings();
  if (mama) return null;

  return (
    <section className="max-w-5xl mx-auto px-4 py-14">
      <div className="bg-white rounded-3xl shadow-lg overflow-hidden grid md:grid-cols-2">
        {/* Image placeholder - replace with:
            <img src="/founder.jpg" alt="Founder" className="w-full h-full object-cover" /> */}
        <div className="relative min-h-64 bg-gradient-to-br from-emerald-100 via-emerald-50 to-white flex flex-col items-center justify-center gap-3 p-8 border-b-2 md:border-b-0 md:border-r-2 border-dashed border-emerald-300">
          <span className="text-8xl" aria-hidden="true">
            👨🏾‍🎓
          </span>
          <span className="text-xs font-semibold text-emerald-700 bg-white/80 px-3 py-1 rounded-full">
            📷 {t("story.photo")}
          </span>
        </div>

        <div className="p-8 md:p-10 flex flex-col justify-center">
          <span className="text-xs font-bold tracking-wide text-brand uppercase mb-3">
            {t("story.kicker")}
          </span>
          <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900 leading-tight mb-4">
            {t("story.title")}
          </h2>
          <p className="text-gray-600">{t("story.body")}</p>
        </div>
      </div>
    </section>
  );
}
'@ | Set-Content -LiteralPath '.\src\components\StorySection.jsx' -Encoding utf8

Write-Host 'Writing src/components/TrendBadge.jsx'
@'
import { useSettings } from "../context/SettingsContext";

/** Small pill showing whether a price is rising (bad, red) or falling (good, green). */
export default function TrendBadge({ trend, compact = false }) {
  const { t } = useSettings();
  const up = trend === "up";
  const label = compact ? (up ? "▲" : "▼") : t(up ? "trend.up" : "trend.down");

  return (
    <span
      className={`text-xs font-bold px-2.5 py-1 rounded-full whitespace-nowrap ${
        up ? "bg-red-100 text-red-600" : "bg-green-100 text-green-700"
      }`}
    >
      {label}
    </span>
  );
}
'@ | Set-Content -LiteralPath '.\src\components\TrendBadge.jsx' -Encoding utf8

Write-Host 'Writing src/components/TrustBadge.jsx'
@'
import { useSettings } from "../context/SettingsContext";

/** Trust score line: "Verified by X people today ✅" plus the all-time count. */
export default function TrustBadge({ today, total }) {
  const { t } = useSettings();

  return (
    <div className="mt-4">
      <div className="text-xs text-emerald-700 font-semibold flex items-center gap-1.5">
        <span className="live-dot inline-block w-2 h-2 rounded-full bg-brand" aria-hidden="true" />
        {t("trust.today", { n: today })}
      </div>
      {total != null && (
        <div className="text-[11px] text-gray-400 mt-0.5">{t("card.verifiedAll", { n: total })}</div>
      )}
    </div>
  );
}
'@ | Set-Content -LiteralPath '.\src\components\TrustBadge.jsx' -Encoding utf8

Write-Host
