import { prices } from "../data";

const featured = [
  { title: "Rice (50kg)", city: "Lagos, Nigeria", entry: prices.find(p => p.item === "Rice (50kg)" && p.city === "Lagos") },
  { title: "Tomatoes (1kg)", city: "Nairobi, Kenya", entry: prices.find(p => p.item === "Tomatoes (1kg)" && p.city === "Nairobi") },
  { title: "Eggs (Crate of 30)", city: "Mumbai, India", entry: prices.find(p => p.item === "Eggs (Crate of 30)" && p.city === "Mumbai") },
];

export default function Home({ goTo }) {
  return (
    <div>
      {/* ===== HERO ===== */}
      <section className="bg-gradient-to-br from-[#0a7a42] via-[#0a7a42] to-[#0b5d35] text-white">
        <div className="max-w-7xl mx-auto px-4 py-20 md:py-28 text-center">
          <span className="inline-block bg-white/15 text-emerald-100 text-xs md:text-sm font-semibold px-4 py-1.5 rounded-full mb-6 tracking-wide">
            🌍 Trusted in 6 cities worldwide
          </span>
          <h1 className="text-4xl md:text-6xl font-extrabold leading-tight mb-5 hero-animate">
            Know The Real Price
            <br />
            Before You Go Market
          </h1>
          <p className="text-lg md:text-2xl text-emerald-100 mb-10 max-w-2xl mx-auto">
            No more cheating. Check, Compare, Report — From Nigeria to the World.
          </p>
          <button
            onClick={() => goTo("search")}
            className="bg-white text-[#0a7a42] font-bold text-lg px-10 py-4 rounded-2xl shadow-xl hover:scale-105 transition-transform duration-200"
          >
            Check Price Now →
          </button>

          <div className="grid grid-cols-3 gap-4 mt-14 max-w-2xl mx-auto text-sm md:text-base">
            <div>
              <div className="text-2xl md:text-3xl font-extrabold">38+</div>
              <div className="text-emerald-200">Markets Covered</div>
            </div>
            <div>
              <div className="text-2xl md:text-3xl font-extrabold">7,900+</div>
              <div className="text-emerald-200">Prices Verified</div>
            </div>
            <div>
              <div className="text-2xl md:text-3xl font-extrabold">6</div>
              <div className="text-emerald-200">Countries</div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== FEATURED PRICES ===== */}
      <section className="max-w-7xl mx-auto px-4 py-14">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900">
              Today's Verified Prices
            </h2>
            <p className="text-gray-500 mt-1">Live updates from the community</p>
          </div>
          <button
            onClick={() => goTo("search")}
            className="hidden md:block text-[#0a7a42] font-semibold hover:underline"
          >
            See all prices →
          </button>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {featured.map(({ title, city, entry }) => (
            <div
              key={title}
              className="price-card bg-white rounded-2xl shadow-lg p-6 border-t-4 border-[#0a7a42]"
            >
              <div className="flex justify-between items-start mb-3">
                <h3 className="font-bold text-lg text-gray-900">{title}</h3>
                <span
                  className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                    entry.trend === "up"
                      ? "bg-red-100 text-red-600"
                      : "bg-green-100 text-green-700"
                  }`}
                >
                  {entry.trend === "up" ? "▲ Rising" : "▼ Falling"}
                </span>
              </div>
              <div className="text-3xl font-extrabold text-[#0a7a42]">
                {entry.price.toLocaleString()} <span className="text-base font-semibold">{entry.currency}</span>
              </div>
              <div className="text-sm text-gray-500 mt-2">{entry.market}</div>
              <div className="text-sm text-gray-500">{city}</div>
              <div className="text-xs text-emerald-700 font-semibold mt-4">
                ✅ {entry.verifiedCount} community verifications
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ===== HOW IT WORKS ===== */}
      <section className="bg-gray-50 py-14">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900 text-center mb-10">
            How MARKET EYE Works
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { step: "1", title: "Check", desc: "Search real prices for food items in your city before leaving home." },
              { step: "2", title: "Compare", desc: "See prices side by side across Lagos, Nairobi, Mumbai and Manila." },
              { step: "3", title: "Report", desc: "Spotted an outrageous price? Report it and protect your community." },
            ].map(({ step, title, desc }) => (
              <div key={step} className="bg-white rounded-2xl shadow p-6 text-center">
                <div className="w-12 h-12 mx-auto bg-[#0a7a42] text-white rounded-full flex items-center justify-center font-extrabold text-xl mb-4">
                  {step}
                </div>
                <h3 className="font-bold text-lg text-gray-900 mb-2">{title}</h3>
                <p className="text-gray-500 text-sm">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
