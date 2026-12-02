import { useState } from "react";
import { prices, formatPrice, toUSD } from "../data";

const compareCities = ["Lagos", "Nairobi", "Mumbai", "Manila"];
const items = [...new Set(prices.map((p) => p.item))];

export default function Compare() {
  const [selectedItem, setSelectedItem] = useState(items[0]);

  const cheapest = Math.min(
    ...compareCities.map(
      (city) =>
        prices.find((p) => p.item === selectedItem && p.city === city)?.price ?? Infinity
    )
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-2">
        Compare Prices Across Cities 🌍
      </h1>
      <p className="text-gray-500 mb-8">
        Same item, different countries — local currency and USD side by side.
      </p>

      <div className="mb-6">
        <label className="block text-sm font-semibold text-gray-700 mb-2">Choose an item</label>
        <select
          value={selectedItem}
          onChange={(e) => setSelectedItem(e.target.value)}
          className="border-2 border-gray-200 rounded-xl px-4 py-3 focus:border-[#0a7a42] focus:outline-none font-medium max-w-xs w-full"
        >
          {items.map((item) => (
            <option key={item} value={item}>{item}</option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className="overflow-x-auto compare-table">
          <table className="w-full text-left min-w-[640px]">
            <thead className="bg-[#0a7a42] text-white">
              <tr>
                <th className="px-6 py-4 font-bold">City</th>
                <th className="px-6 py-4 font-bold">Country</th>
                <th className="px-6 py-4 font-bold">Market</th>
                <th className="px-6 py-4 font-bold">Local Price</th>
                <th className="px-6 py-4 font-bold">USD Equivalent</th>
                <th className="px-6 py-4 font-bold">Trend</th>
              </tr>
            </thead>
            <tbody>
              {compareCities.map((city) => {
                const entry = prices.find((p) => p.item === selectedItem && p.city === city);
                if (!entry) return null;
                const usd = toUSD(entry.price, entry.currency);
                const isCheapest = entry.price === cheapest;
                return (
                  <tr key={city} className="border-b border-gray-100 hover:bg-emerald-50/50">
                    <td className="px-6 py-4 font-bold text-gray-900">
                      {city}
                      {isCheapest && (
                        <span className="ml-2 text-xs bg-[#0a7a42] text-white px-2 py-0.5 rounded-full">
                          CHEAPEST
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-gray-600">{entry.country}</td>
                    <td className="px-6 py-4 text-gray-600">{entry.market}</td>
                    <td className="px-6 py-4 font-extrabold text-[#0a7a42]">
                      {formatPrice(entry.price, entry.currency)}
                    </td>
                    <td className="px-6 py-4 font-bold text-gray-800">
                      ${usd.toFixed(2)}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-xs font-bold px-2 py-1 rounded-full ${entry.trend === "up" ? "bg-red-100 text-red-600" : "bg-green-100 text-green-700"}`}>
                        {entry.trend === "up" ? "▲ Up" : "▼ Down"}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-gray-400 mt-4">
        Fixed conversion rates: 1 USD = ₦1,500 · KSh 130 · ₹83 · ₱58
      </p>
    </div>
  );
}
