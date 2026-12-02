import { useState } from "react";
import Home from "./components/Home";
import Search from "./components/Search";
import Compare from "./components/Compare";
import Report from "./components/Report";

const pages = {
  home: { label: "Home", component: Home },
  search: { label: "Search Prices", component: Search },
  compare: { label: "Compare", component: Compare },
  report: { label: "Report", component: Report },
};

export default function App() {
  const [page, setPage] = useState("home");
  const ActivePage = pages[page].component;

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900">
      {/* ===== NAVBAR ===== */}
      <nav className="bg-white shadow-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <button
            onClick={() => setPage("home")}
            className="flex items-center gap-2 shrink-0"
          >
            <span className="w-10 h-10 bg-[#0a7a42] text-white rounded-xl flex items-center justify-center text-xl font-extrabold">
              👁
            </span>
            <span className="text-xl md:text-2xl font-extrabold text-[#0a7a42]">
              MARKET <span className="text-gray-900">EYE</span>
            </span>
          </button>

          <div className="flex gap-1 md:gap-2 overflow-x-auto">
            {Object.entries(pages).map(([key, { label }]) => (
              <button
                key={key}
                onClick={() => setPage(key)}
                className={`nav-btn px-3 md:px-5 py-2 rounded-xl font-semibold text-sm md:text-base whitespace-nowrap transition-colors duration-200 ${
                  page === key
                    ? "bg-[#0a7a42] text-white shadow"
                    : "text-gray-600 hover:text-[#0a7a42]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* ===== PAGE ===== */}
      <main>
        <ActivePage goTo={setPage} />
      </main>

      {/* ===== FOOTER ===== */}
      <footer className="bg-[#0a7a42] text-white mt-16">
        <div className="max-w-7xl mx-auto px-4 py-10 text-center">
          <div className="text-xl font-extrabold mb-2">MARKET EYE</div>
          <p className="text-emerald-200 text-sm max-w-md mx-auto">
            Know The Real Price Anywhere. Community-verified prices from
            Nigeria, Kenya, India, Philippines and beyond.
          </p>
          <p className="text-emerald-300/60 text-xs mt-6">
            © 2026 MARKET EYE · Built to protect buyers from overpricing.
          </p>
        </div>
      </footer>
    </div>
  );
}
