import { useEffect, useState } from "react";

const STORAGE_KEY = "market-eye-reports";

const emptyForm = { name: "", country: "", city: "", market: "", item: "", price: "" };

export default function Report() {
  const [form, setForm] = useState(emptyForm);
  const [submitted, setSubmitted] = useState(false);
  const [reports, setReports] = useState([]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      setReports(saved);
    } catch {
      setReports([]);
    }
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const newReport = { ...form, price: Number(form.price), date: new Date().toLocaleDateString() };
    const updated = [newReport, ...reports];
    setReports(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setForm(emptyForm);
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 4000);
  };

  const inputCls =
    "w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:border-[#0a7a42] focus:outline-none font-medium";

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-2">
        Report a Price 📝
      </h1>
      <p className="text-gray-500 mb-8">
        Help your community by reporting what you paid at the market.
      </p>

      {submitted && (
        <div className="bg-emerald-100 border-2 border-[#0a7a42] text-[#0a7a42] font-bold rounded-2xl px-5 py-4 mb-6 hero-animate">
          ✅ Thank you! You helped your community.
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl shadow-lg p-6 md:p-8 grid md:grid-cols-2 gap-5 mb-10"
      >
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Your Name</label>
          <input required name="name" value={form.name} onChange={handleChange} placeholder="e.g. Adaeze Okafor" className={inputCls} />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Country</label>
          <input required name="country" value={form.country} onChange={handleChange} placeholder="e.g. Nigeria" className={inputCls} />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">City</label>
          <input required name="city" value={form.city} onChange={handleChange} placeholder="e.g. Lagos" className={inputCls} />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Market</label>
          <input required name="market" value={form.market} onChange={handleChange} placeholder="e.g. Mile 12 Market" className={inputCls} />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Item</label>
          <input required name="item" value={form.item} onChange={handleChange} placeholder="e.g. Rice (50kg)" className={inputCls} />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">Price Paid</label>
          <input required type="number" min="1" name="price" value={form.price} onChange={handleChange} placeholder="e.g. 78000" className={inputCls} />
        </div>
        <button
          type="submit"
          className="md:col-span-2 bg-[#0a7a42] text-white font-bold text-lg py-4 rounded-2xl shadow-lg hover:scale-[1.02] hover:bg-[#0b5d35] transition-all duration-200"
        >
          Submit Report 🚀
        </button>
      </form>

      {reports.length > 0 && (
        <div>
          <h2 className="text-2xl font-extrabold text-gray-900 mb-4">
            Community Reports ({reports.length})
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            {reports.map((r, i) => (
              <div key={i} className="price-card bg-white rounded-2xl shadow p-5 border-l-4 border-[#0a7a42]">
                <div className="font-bold text-gray-900">{r.item}</div>
                <div className="text-xl font-extrabold text-[#0a7a42] mt-1">
                  {Number(r.price).toLocaleString()}
                </div>
                <div className="text-sm text-gray-500 mt-2">
                  {r.market}, {r.city}, {r.country}
                </div>
                <div className="text-xs text-gray-400 mt-3">
                  Reported by {r.name} · {r.date}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
