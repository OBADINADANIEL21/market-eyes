import { useMemo, useState } from "react";
import { prices } from "../data";

export default function Search() {
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [query, setQuery] = useState("");

  const countries = useMemo(
    () => [...new Set(prices.map((p) => p.country))],
    []
  );
  const cities = useMemo(
    () =>
      [...new Set(prices.filter((p) => !country || p.country === country).map((p) => p.city))],
    [country]
  );

  const filtered = useMemo(() => {
    return prices.filter((p) => {
      const matchCountry = !country || p.country === country;
      const matchCity = !city || p.city === city;
      const matchQuery =
        !query ||
        p.item.toLowerCase().includes(query.toLowerCase()) ||
        p.market.toLowerCase().includes(query.toLowerCase());
      return matchCountry && matchCity && matchQuery;
    });
  }, [country, city, query]);

  // Average per item+city — a price >20% above it gets a cheat alert
  const averages = useMemo(() => {
    const map = {};
    prices.forEach((p) => {
      const key = `${p.item}__${p.city}`;
      if (!map[key]) map[key] = [];
      map[key].push(p.price);
    });
    const avg = {};
    Object.entries(map).forEach(([key, vals]) => {
      avg[key] = vals.reduce((a, b) => a + b, 0) / vals.length;
    });
    return avg;
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-2">
        Check Real Prices 💰
      </h1>
      <p className="text-gray-500 mb-8">
        Filter by location or search an item before you go to market.
      </p>

      {/* Filters */}
      <div className="bg-white rounded-2xl shadow-lg p-5 mb-8 grid md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Country</label>
          <select
            value={country}
            onChange={(e) => { setCountry(e.target.value); setCity(""); }}
            className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:border-[#0a7a42] focus:outline-none font-medium"
          >
            <option value="">All Countries</option>
            {countries.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">City</label>
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:border-[#0a7a42] focus:outline-none font-medium"
          >
            <option value="">All Cities</option>
            {cities.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Search Item</label>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. Rice, Tomatoes..."
            className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:border-[#0a7a42] focus:outline-none font-medium"
          />
        </div>
      </div>

      {/* Results */}
      <div className="text-sm text-gray-500 mb-4">
        {filtered.length} price{filtered.length !== 1 ? "s" : ""} found
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((p, i) => {
          const avg = averages[`${p.item}__${p.city}`];
          const isCheat = avg && p.price > avg * 1.2;
          return (
            <div key={i} className={`price-card bg-white rounded-2xl shadow-lg p-5 border-t-4 ${isCheat ? "border-red-500" : "border-[#0a7a42]"}`}>
              {isCheat && (
                <div className="bg-red-500 text-white text-xs font-bold px-3 py-2 rounded-xl mb-3">
                  ⚠️ CHEAT ALERT — Real price is lower
                </div>
              )}
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-bold text-gray-900">{p.item}</h3>
                <span className={`text-xs font-bold px-2 py-1 rounded-full ${p.trend === "up" ? "bg-red-100 text-red-600" : "bg-green-100 text-green-700"}`}>
                  {p.trend === "up" ? "▲" : "▼"}
                </span>
              </div>
              <div className="text-2xl font-extrabold text-[#0a7a42]">
                {p.price.toLocaleString()} <span className="text-sm font-semibold">{p.currency}</span>
              </div>
              <div className="text-sm text-gray-500 mt-2">{p.market}</div>
              <div className="text-sm text-gray-500">
                {p.city}, {p.country}
              </div>
              <div className="text-xs text-emerald-700 font-semibold mt-3">
                ✅ {p.verifiedCount} verified
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <div className="text-5xl mb-3">🔍</div>
          <p className="font-semibold">No prices found. Try a different search.</p>
        </div>
      )}
    </div>
  );
}
