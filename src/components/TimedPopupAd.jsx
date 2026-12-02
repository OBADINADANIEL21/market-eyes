import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { normalizeHttpsUrl } from "../lib/whatsapp";
import { supabase } from "../lib/supabase";

const ACTIVE_USE_MS = 5 * 60_000;

export default function TimedPopupAd({ settings }) {
  const { profile } = useAuth();
  const [ad, setAd] = useState(null);
  const [activeMs, setActiveMs] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);
  const [open, setOpen] = useState(false);
  const [closeIn, setCloseIn] = useState(5);

  useEffect(() => {
    if (!supabase || !settings.ads_enabled || profile?.role === "admin") return undefined;
    let active = true;
    supabase.from("market_ads")
      .select("id,title,body,image_url,destination_url")
      .eq("placement", "popup")
      .eq("active", true)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) console.warn("Popup ads are unavailable until the admin migration is applied:", error);
        else setAd(data ?? null);
      });
    return () => { active = false; };
  }, [profile?.role, settings.ads_enabled]);

  useEffect(() => {
    if (!ad || open || profile?.role === "admin") return undefined;
    const start = () => setHasStarted(true);
    window.addEventListener("pointerdown", start, { once: true });
    window.addEventListener("keydown", start, { once: true });
    return () => {
      window.removeEventListener("pointerdown", start);
      window.removeEventListener("keydown", start);
    };
  }, [ad, open, profile?.role]);

  useEffect(() => {
    if (!hasStarted || !ad || open || profile?.role === "admin") return undefined;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") setActiveMs((current) => current + 1000);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [ad, hasStarted, open, profile?.role]);

  useEffect(() => {
    if (activeMs >= ACTIVE_USE_MS && ad && !open) {
      setOpen(true);
      setCloseIn(5);
    }
  }, [activeMs, ad, open]);

  useEffect(() => {
    if (!open || closeIn <= 0) return undefined;
    const timer = window.setTimeout(() => setCloseIn((current) => current - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [open, closeIn]);

  const close = () => {
    setOpen(false);
    setActiveMs(0);
  };

  if (!open || !ad || profile?.role === "admin") return null;
  const destination = normalizeHttpsUrl(ad.destination_url ?? "");
  return (
    <div className="fixed inset-0 z-[90] grid place-items-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-labelledby="popup-ad-title">
      <section className="relative w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl">
        <span className="absolute left-4 top-4 z-10 rounded bg-amber-300 px-2 py-1 text-[10px] font-extrabold uppercase text-amber-950">Ad</span>
        {closeIn > 0
          ? <p className="absolute right-4 top-4 z-10 rounded-full bg-black/70 px-3 py-1 text-sm font-bold text-white" aria-live="polite">Ad closes in {closeIn}…</p>
          : <button type="button" onClick={close} className="absolute right-3 top-3 z-10 grid h-10 w-10 place-items-center rounded-full bg-black/70 text-xl font-bold text-white" aria-label="Close advertisement">×</button>}
        {ad.image_url && <img src={ad.image_url} alt="" className="max-h-64 w-full object-cover" />}
        <div className="p-6">
          <h2 id="popup-ad-title" className="text-2xl font-extrabold">{ad.title}</h2>
          {ad.body && <p className="mt-2 text-gray-600">{ad.body}</p>}
          {destination && <a href={destination} target="_blank" rel="noopener noreferrer" className="mt-5 inline-block rounded-xl bg-brand px-5 py-3 font-bold text-white">View offer</a>}
        </div>
      </section>
    </div>
  );
}
