import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import Pending from "./Pending";

const tabs = [
  ["overview", "Overview"],
  ["review", "Price review"],
  ["listings", "Listings & sellers"],
  ["intro", "Manage intro"],
  ["ads", "Manage ads"],
  ["google-adsense", "Google AdSense - Daniel"],
];

const emptySiteSettings = {
  intro_enabled: true,
  intro_video_url: "",
  intro_image_urls: [],
  ads_enabled: true,
  brief_enabled: true,
  radio_enabled: true,
  adsense_enabled: false,
  adsense_client: "ca-pub-1435628486359925",
  adsense_slot: "6180842374",
  adsense_label: "Daniel",
  adsense_position: "top",
  adsense_show_on: "home",
  adsense_status: "paused",
};

const adFormDefaults = {
  placement: "popup",
  title: "",
  body: "",
  image_url: "",
  destination_url: "",
  active: true,
};

function Toggle({ label, checked, onChange }) {
  return <label className="flex min-h-12 items-center justify-between gap-4 border-b border-gray-100 py-2 text-sm font-semibold last:border-0">
    {label}
    <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="h-5 w-5 accent-emerald-700" />
  </label>;
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState("overview");
  const [summary, setSummary] = useState(null);
  const [prices, setPrices] = useState([]);
  const [sellers, setSellers] = useState([]);
  const [ads, setAds] = useState([]);
  const [siteSettings, setSiteSettings] = useState(emptySiteSettings);
  const [adForm, setAdForm] = useState(adFormDefaults);
  const [adminSearch, setAdminSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const loadDashboard = useCallback(async () => {
    const searchTerm = appliedSearch.trim().replace(/[^a-zA-Z0-9\s-]/g, "");
    const priceQuery = supabase.from("prices").select("id,item,market,city,price,currency,created_at").order("created_at", { ascending: false });
    const sellerQuery = supabase.from("seller_profiles").select("id,shop_name,market,trust_score,total_posts,verified,sponsored,status,created_at").order("sponsored", { ascending: false }).order("created_at", { ascending: false });
    if (searchTerm) {
      const like = `%${searchTerm}%`;
      const priceId = Number(searchTerm);
      const sellerId = /^[a-f\d]{8}-([a-f\d]{4}-){3}[a-f\d]{12}$/i.test(searchTerm) ? `,id.eq.${searchTerm}` : "";
      priceQuery.or(`item.ilike.${like},market.ilike.${like},city.ilike.${like}${Number.isSafeInteger(priceId) ? `,id.eq.${priceId}` : ""}`);
      sellerQuery.or(`shop_name.ilike.${like},market.ilike.${like}${sellerId}`);
    }
    const [summaryResult, priceResult, sellerResult, adsResult, settingsResult] = await Promise.all([
      supabase.rpc("admin_dashboard_summary"),
      priceQuery.limit(1000),
      sellerQuery.limit(1000),
      supabase.from("market_ads").select("id,placement,title,body,image_url,destination_url,seller_id,active,created_at").order("created_at", { ascending: false }).limit(50),
      supabase.from("site_settings").select("intro_enabled,intro_video_url,intro_image_urls,ads_enabled,brief_enabled,radio_enabled,adsense_enabled,adsense_client,adsense_slot,adsense_label,adsense_position,adsense_show_on,adsense_status").eq("id", true).maybeSingle(),
    ]);
    const failed = [summaryResult, priceResult, sellerResult, adsResult, settingsResult].find((result) => result.error);
    if (failed) throw failed.error;
    setSummary(summaryResult.data);
    setPrices(priceResult.data ?? []);
    setSellers(sellerResult.data ?? []);
    setAds(adsResult.data ?? []);
    setSiteSettings({ ...emptySiteSettings, ...(settingsResult.data ?? {}) });
  }, [appliedSearch]);

  useEffect(() => {
    let active = true;
    loadDashboard().catch((error) => {
      if (!active) return;
      console.error("Could not load admin dashboard:", error);
      setErrorMessage("Admin data could not be loaded. Confirm the new Supabase migration has been run.");
    });
    return () => { active = false; };
  }, [loadDashboard]);

  const runAction = async (label, action) => {
    setBusy(true);
    setNotice("");
    setErrorMessage("");
    try {
      await action();
      await loadDashboard();
      setNotice(label);
    } catch (error) {
      console.error(`Admin action failed (${label}):`, error);
      setErrorMessage(error?.message ?? "The admin action failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const uploadIntroMedia = async (files, type) => {
    if (!files.length || !user) return;
    setBusy(true);
    setNotice("");
    setErrorMessage("");
    try {
      const urls = [];
      for (const file of files) {
        const allowed = type === "video"
          ? ["video/mp4", "video/webm"].includes(file.type)
          : ["image/jpeg", "image/png", "image/webp"].includes(file.type);
        if (!allowed) throw new Error(type === "video" ? "Choose an MP4 or WebM video." : "Choose JPG, PNG or WebP images.");
        if (file.size > 25 * 1024 * 1024) throw new Error("Intro files must be 25 MB or smaller.");
        const extension = file.type.split("/")[1].replace("jpeg", "jpg");
        const path = `${user.id}/admin-intro-${crypto.randomUUID()}.${extension}`;
        const { error } = await supabase.storage.from("profile-media").upload(path, file, {
          upsert: false,
          contentType: file.type,
        });
        if (error) throw error;
        urls.push(supabase.storage.from("profile-media").getPublicUrl(path).data.publicUrl);
      }
      if (type === "video") setSiteSettings((current) => ({ ...current, intro_video_url: urls[0] }));
      else setSiteSettings((current) => ({ ...current, intro_image_urls: [...current.intro_image_urls, ...urls] }));
      setNotice("Intro media uploaded. Save site settings to publish it.");
    } catch (error) {
      console.error("Could not upload admin intro media:", error);
      setErrorMessage(error?.message ?? "Could not upload intro media.");
    } finally {
      setBusy(false);
    }
  };

  const saveSettings = () => runAction("Intro and app controls saved.", async () => {
    const { error } = await supabase.rpc("admin_update_site_settings", {
      p_intro_enabled: siteSettings.intro_enabled,
      p_intro_video_url: siteSettings.intro_video_url || null,
      p_intro_image_urls: siteSettings.intro_image_urls,
      p_ads_enabled: siteSettings.ads_enabled,
      p_brief_enabled: siteSettings.brief_enabled,
      p_radio_enabled: siteSettings.radio_enabled,
    });
    if (error) throw error;
  });

  const saveGoogleAdsSettings = (event) => {
    event.preventDefault();
    const client = siteSettings.adsense_client.trim();
    const slot = siteSettings.adsense_slot.trim();
    const label = siteSettings.adsense_label.trim();

    if (client && !/^ca-pub-\d{16}$/.test(client)) {
      setErrorMessage("Ad Client must use the format ca-pub- followed by 16 digits.");
      return;
    }
    if (slot && !/^\d{1,20}$/.test(slot)) {
      setErrorMessage("Ad Slot must contain digits only.");
      return;
    }
    if (siteSettings.adsense_enabled && (!client || !slot)) {
      setErrorMessage("Enter both an Ad Client and Ad Slot before enabling AdSense.");
      return;
    }
    if (!label || label.length > 80) {
      setErrorMessage("Ad Label must contain 1 to 80 characters.");
      return;
    }

    const settingsToSave = {
      adsense_enabled: siteSettings.adsense_enabled,
      adsense_client: client,
      adsense_slot: slot,
      adsense_label: label,
      adsense_position: siteSettings.adsense_position,
      adsense_show_on: siteSettings.adsense_show_on,
      adsense_status: siteSettings.adsense_status,
      updated_at: new Date().toISOString(),
      updated_by: user?.id ?? null,
    };

    void runAction("Google AdSense settings saved.", async () => {
      const { data, error } = await supabase
        .from("site_settings")
        .update(settingsToSave)
        .eq("id", true)
        .select("id")
        .maybeSingle();
      if (error) throw error;
      if (!data) throw new Error("Settings were not saved. Check the AdSense migration and admin access.");
      window.dispatchEvent(new CustomEvent("market-eye-site-settings-updated", { detail: settingsToSave }));
    });
  };

  const removePrice = (price) => {
    if (!window.confirm(`Delete the ${price.item} price at ${price.market}? This cannot be undone.`)) return;
    void runAction("Price listing deleted.", async () => {
      const { error } = await supabase.rpc("admin_delete_price", { p_price_id: price.id });
      if (error) throw error;
    });
  };

  const removeSeller = (seller) => {
    if (!window.confirm(`Permanently delete ${seller.shop_name}'s seller account and its account data? This cannot be undone.`)) return;
    void runAction("Seller account deleted.", async () => {
      const { error } = await supabase.rpc("admin_delete_seller", { p_seller_id: seller.id });
      if (error) throw error;
    });
  };

  const toggleSponsored = (seller) => {
    void runAction(seller.sponsored ? "Sponsored placement removed." : "Seller marked as sponsored.", async () => {
      const { error } = await supabase.rpc("admin_set_seller_sponsored", {
        p_seller_id: seller.id,
        p_sponsored: !seller.sponsored,
      });
      if (error) throw error;
    });
  };

  const saveAd = (event) => {
    event.preventDefault();
    void runAction("Advertisement saved.", async () => {
      const { error } = await supabase.rpc("admin_save_ad", {
        p_ad_id: null,
        p_placement: adForm.placement,
        p_title: adForm.title,
        p_body: adForm.body,
        p_image_url: adForm.image_url || null,
        p_destination_url: adForm.destination_url || null,
        p_seller_id: null,
        p_active: adForm.active,
      });
      if (error) throw error;
      setAdForm(adFormDefaults);
    });
  };

  const setAdActive = (ad) => {
    void runAction(ad.active ? "Advertisement paused." : "Advertisement enabled.", async () => {
      const { error } = await supabase.rpc("admin_save_ad", {
        p_ad_id: ad.id,
        p_placement: ad.placement,
        p_title: ad.title,
        p_body: ad.body,
        p_image_url: ad.image_url,
        p_destination_url: ad.destination_url,
        p_seller_id: ad.seller_id,
        p_active: !ad.active,
      });
      if (error) throw error;
    });
  };

  const deleteAd = (ad) => {
    void runAction("Advertisement deleted.", async () => {
      const { error } = await supabase.rpc("admin_delete_ad", { p_ad_id: ad.id });
      if (error) throw error;
    });
  };

  const card = "rounded-2xl border border-gray-200 bg-white p-5 shadow-sm";
  const navButton = (key, label) => <button key={key} type="button" onClick={() => setTab(key)} className={`rounded-xl px-4 py-2 text-sm font-bold ${tab === key ? "bg-gray-950 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>{label}</button>;

  return <div className="min-h-full bg-gray-50">
    <header className="bg-gray-950 px-4 py-6 text-white sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        <div><p className="text-xs font-extrabold uppercase tracking-[0.2em] text-red-300">Restricted console</p><h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">MARKET EYE Admin</h1><p className="mt-1 text-sm text-gray-300">{user?.email}</p></div>
        <span className="rounded-full bg-red-700 px-4 py-2 text-xs font-extrabold tracking-wider">ADMIN MODE</span>
      </div>
    </header>
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <nav className="mb-5 flex flex-wrap gap-2" aria-label="Admin dashboard sections">{tabs.map(([key, label]) => navButton(key, label))}</nav>
      {notice && <p role="status" className="mb-4 rounded-xl bg-emerald-100 p-3 font-semibold text-emerald-950">{notice}</p>}
      {errorMessage && <p role="alert" className="mb-4 rounded-xl bg-red-100 p-3 font-semibold text-red-950">{errorMessage}</p>}
      {busy && <p role="status" className="mb-3 text-sm text-gray-500">Saving…</p>}

      {tab === "overview" && <>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[["Users", summary?.users], ["Approved prices", summary?.prices], ["Sellers", summary?.sellers], ["Pending approvals", summary?.pending_prices]].map(([label, value]) => <section key={label} className={card}><p className="text-sm font-semibold text-gray-500">{label}</p><p className="mt-2 text-3xl font-extrabold">{value ?? "—"}</p></section>)}
        </div>
        <section className={`${card} mt-5`}>
          <h2 className="text-xl font-extrabold">Latest price listings</h2>
          <ul className="mt-3 divide-y">{prices.slice(0, 8).map((price) => <li key={price.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span><b>{price.item}</b> · {price.price} {price.currency}<span className="block text-sm text-gray-500">{price.market}, {price.city}</span></span><button type="button" disabled={busy} onClick={() => removePrice(price)} className="rounded-lg border border-red-300 px-3 py-2 text-sm font-bold text-red-700">Delete</button></li>)}</ul>
        </section>
      </>}

      {tab === "review" && <section className={card}>
        <h2 className="text-xl font-extrabold">Pending price moderation</h2>
        <p className="mt-1 text-sm text-gray-600">Every seller post and community price report stays pending until an administrator approves it.</p>
        <div className="mt-4"><Pending /></div>
      </section>}

      {tab === "listings" && <>
        <form onSubmit={(event) => { event.preventDefault(); setAppliedSearch(adminSearch); }} className="mb-5 flex flex-wrap gap-2">
          <label htmlFor="admin-record-search" className="sr-only">Search prices and sellers</label>
          <input id="admin-record-search" value={adminSearch} onChange={(event) => setAdminSearch(event.target.value)} placeholder="Search price item, market, city, seller or price ID" className="min-w-0 flex-1 rounded-xl border border-gray-300 bg-white px-4 py-3" />
          <button className="rounded-xl bg-gray-950 px-5 py-3 font-bold text-white">Search records</button>
          {appliedSearch && <button type="button" onClick={() => { setAdminSearch(""); setAppliedSearch(""); }} className="rounded-xl border px-4 py-3 font-bold">Clear</button>}
        </form>
        <div className="grid gap-5 lg:grid-cols-2">
        <section className={card}>
          <h2 className="text-xl font-extrabold">Price listings</h2>
          <ul className="mt-3 divide-y">{prices.map((price) => <li key={price.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span><b>{price.item}</b> · {price.price} {price.currency}<span className="block text-sm text-gray-500">{price.market}, {price.city}</span></span><button type="button" disabled={busy} onClick={() => removePrice(price)} className="rounded-lg border border-red-300 px-3 py-2 text-sm font-bold text-red-700">Delete</button></li>)}</ul>
          {!prices.length && <p className="mt-3 text-sm text-gray-500">No approved price records.</p>}
        </section>
        <section className={card}>
          <h2 className="text-xl font-extrabold">Seller accounts</h2>
          <ul className="mt-3 divide-y">{sellers.map((seller) => <li key={seller.id} className="py-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span><b>{seller.shop_name}</b>{seller.sponsored && <span className="ml-2 rounded bg-yellow-300 px-2 py-0.5 text-[10px] font-extrabold">SPONSORED</span>}<span className="block text-sm text-gray-500">{seller.market || "Market not set"} · {seller.total_posts} posts · trust {seller.trust_score}/100 · {seller.status}</span></span>
              <div className="flex gap-2"><button type="button" disabled={busy || seller.status !== "approved"} onClick={() => toggleSponsored(seller)} className="rounded-lg border px-3 py-2 text-xs font-bold disabled:opacity-50">{seller.sponsored ? "Unfeature" : "Sponsor"}</button><button type="button" disabled={busy} onClick={() => removeSeller(seller)} className="rounded-lg border border-red-300 px-3 py-2 text-xs font-bold text-red-700">Delete</button></div>
            </div>
          </li>)}</ul>
          {!sellers.length && <p className="mt-3 text-sm text-gray-500">No seller accounts.</p>}
        </section>
        </div>
      </>}

      {tab === "intro" && <section className={card}>
        <h2 className="text-xl font-extrabold">Startup intro and app controls</h2>
        <p className="mt-1 text-sm text-gray-600">The intro is shown once when the app opens, then closes after seven seconds or can be skipped after three seconds.</p>
        <div className="mt-4 divide-y">
          <Toggle label="Enable startup intro" checked={siteSettings.intro_enabled} onChange={(value) => setSiteSettings((current) => ({ ...current, intro_enabled: value }))} />
          <Toggle label="Enable advertising" checked={siteSettings.ads_enabled} onChange={(value) => setSiteSettings((current) => ({ ...current, ads_enabled: value }))} />
          <Toggle label="Enable Daily Price Brief" checked={siteSettings.brief_enabled} onChange={(value) => setSiteSettings((current) => ({ ...current, brief_enabled: value }))} />
          <Toggle label="Enable Price Radio" checked={siteSettings.radio_enabled} onChange={(value) => setSiteSettings((current) => ({ ...current, radio_enabled: value }))} />
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <label className="text-sm font-bold">Intro video (MP4/WebM, max 25 MB)<input type="file" accept="video/mp4,video/webm" disabled={busy} onChange={(event) => void uploadIntroMedia(Array.from(event.target.files ?? []).filter(Boolean), "video")} className="mt-2 block w-full rounded-xl border p-3" /></label>
          <label className="text-sm font-bold">Intro photos (JPG/PNG/WebP, max 25 MB each)<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy} onChange={(event) => void uploadIntroMedia(Array.from(event.target.files ?? []).filter(Boolean), "image")} className="mt-2 block w-full rounded-xl border p-3" /></label>
        </div>
        {siteSettings.intro_video_url && <div className="mt-4"><video src={siteSettings.intro_video_url} controls className="max-h-64 rounded-xl bg-black" /><button type="button" onClick={() => setSiteSettings((current) => ({ ...current, intro_video_url: "" }))} className="mt-2 text-sm font-bold text-red-700">Remove intro video</button></div>}
        {siteSettings.intro_image_urls.length > 0 && <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{siteSettings.intro_image_urls.map((url, index) => <div key={url} className="relative"><img src={url} alt={`Intro slide ${index + 1}`} className="h-28 w-full rounded-xl object-cover" /><button type="button" onClick={() => setSiteSettings((current) => ({ ...current, intro_image_urls: current.intro_image_urls.filter((item) => item !== url) }))} aria-label={`Remove intro slide ${index + 1}`} className="absolute right-1 top-1 rounded-full bg-red-700 px-2 text-white">×</button></div>)}</div>}
        <button type="button" disabled={busy} onClick={() => void saveSettings()} className="mt-5 rounded-xl bg-gray-950 px-5 py-3 font-bold text-white disabled:opacity-50">Save intro settings</button>
      </section>}

      {tab === "google-adsense" && <section className={card}>
        <h2 className="text-xl font-extrabold">Google AdSense - Daniel</h2>
        <p className="mt-1 text-sm text-gray-600">Control the Google publisher, ad slot, pages, and placement. Ads show only when enabled and Active; Google must also approve the site and ad inventory.</p>
        <form onSubmit={saveGoogleAdsSettings} className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="flex items-center justify-between gap-4 rounded-xl border border-gray-200 p-4">
            <div><p className="font-bold">Enable Ads</p><p className="text-xs text-gray-500">OFF means no Google AdSense units or loader are added.</p></div>
            <button type="button" aria-pressed={siteSettings.adsense_enabled} disabled={busy} onClick={() => setSiteSettings((current) => ({ ...current, adsense_enabled: !current.adsense_enabled }))} className={`min-w-20 rounded-full px-4 py-2 text-sm font-extrabold text-white ${siteSettings.adsense_enabled ? "bg-emerald-700" : "bg-gray-500"}`}>{siteSettings.adsense_enabled ? "ON" : "OFF"}</button>
          </div>
          <label className="text-sm font-semibold">Status
            <select value={siteSettings.adsense_status} onChange={(event) => setSiteSettings((current) => ({ ...current, adsense_status: event.target.value }))} className="mt-1 w-full rounded-xl border border-gray-300 bg-white px-3 py-3">
              <option value="active">Active</option><option value="paused">Paused</option>
            </select>
          </label>
          <label className="text-sm font-semibold">Ad Client (ca-pub-)
            <input type="text" inputMode="text" autoComplete="off" value={siteSettings.adsense_client} onChange={(event) => setSiteSettings((current) => ({ ...current, adsense_client: event.target.value }))} placeholder="ca-pub-1435628486359925" className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-3" />
          </label>
          <label className="text-sm font-semibold">Ad Slot
            <input type="text" inputMode="numeric" autoComplete="off" value={siteSettings.adsense_slot} onChange={(event) => setSiteSettings((current) => ({ ...current, adsense_slot: event.target.value }))} placeholder="6180842374" className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-3" />
          </label>
          <label className="text-sm font-semibold">Ad Label
            <input type="text" maxLength={80} value={siteSettings.adsense_label} onChange={(event) => setSiteSettings((current) => ({ ...current, adsense_label: event.target.value }))} placeholder="Daniel" className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-3" />
          </label>
          <label className="text-sm font-semibold">Position
            <select value={siteSettings.adsense_position} onChange={(event) => setSiteSettings((current) => ({ ...current, adsense_position: event.target.value }))} className="mt-1 w-full rounded-xl border border-gray-300 bg-white px-3 py-3">
              <option value="top">Top (under header)</option><option value="middle">Middle (inside market list)</option><option value="bottom">Bottom (before footer)</option><option value="top-bottom">Top + Bottom</option>
            </select>
          </label>
          <label className="text-sm font-semibold">Show On
            <select value={siteSettings.adsense_show_on} onChange={(event) => setSiteSettings((current) => ({ ...current, adsense_show_on: event.target.value }))} className="mt-1 w-full rounded-xl border border-gray-300 bg-white px-3 py-3">
              <option value="home">Homepage only</option><option value="all">All public pages</option>
            </select>
          </label>
          <button type="submit" disabled={busy} className="rounded-xl bg-gray-950 px-5 py-3 font-bold text-white disabled:opacity-50 md:col-span-2">Save Google AdSense settings</button>
        </form>
      </section>}

      {tab === "ads" && <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <section className={card}>
          <h2 className="text-xl font-extrabold">Create an advertisement</h2>
          <form onSubmit={saveAd} className="mt-4 grid gap-3">
            <label className="text-sm font-semibold">Placement<select value={adForm.placement} onChange={(event) => setAdForm((current) => ({ ...current, placement: event.target.value }))} className="mt-1 w-full rounded-xl border px-3 py-3"><option value="popup">Timed popup</option><option value="home">Home banner</option><option value="price">After every six prices</option><option value="seller">Seller store bottom</option></select></label>
            <label className="text-sm font-semibold">Title<input required maxLength={120} value={adForm.title} onChange={(event) => setAdForm((current) => ({ ...current, title: event.target.value }))} className="mt-1 w-full rounded-xl border px-3 py-3" /></label>
            <label className="text-sm font-semibold">Message<input maxLength={300} value={adForm.body} onChange={(event) => setAdForm((current) => ({ ...current, body: event.target.value }))} className="mt-1 w-full rounded-xl border px-3 py-3" /></label>
            <label className="text-sm font-semibold">Image URL (optional)<input type="url" value={adForm.image_url} onChange={(event) => setAdForm((current) => ({ ...current, image_url: event.target.value }))} className="mt-1 w-full rounded-xl border px-3 py-3" /></label>
            <label className="text-sm font-semibold">Destination URL (optional)<input type="url" value={adForm.destination_url} onChange={(event) => setAdForm((current) => ({ ...current, destination_url: event.target.value }))} className="mt-1 w-full rounded-xl border px-3 py-3" /></label>
            <Toggle label="Active" checked={adForm.active} onChange={(value) => setAdForm((current) => ({ ...current, active: value }))} />
            <button disabled={busy} className="rounded-xl bg-gray-950 px-5 py-3 font-bold text-white disabled:opacity-50">Save advertisement</button>
          </form>
          <p className="mt-3 text-xs text-gray-500">Google ads need an approved ad network account and placement code. This manager publishes labeled seller advertisements configured here.</p>
        </section>
        <section className={card}>
          <h2 className="text-xl font-extrabold">Current advertisements</h2>
          <ul className="mt-3 divide-y">{ads.map((ad) => <li key={ad.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <span><b>{ad.title}</b><span className="ml-2 rounded bg-gray-100 px-2 py-1 text-xs capitalize">{ad.placement}</span><span className="block text-sm text-gray-500">{ad.active ? "Active" : "Paused"}{ad.body ? ` · ${ad.body}` : ""}</span></span>
            <div className="flex gap-2"><button type="button" disabled={busy} onClick={() => setAdActive(ad)} className="rounded-lg border px-3 py-2 text-xs font-bold">{ad.active ? "Pause" : "Enable"}</button><button type="button" disabled={busy} onClick={() => deleteAd(ad)} className="rounded-lg border border-red-300 px-3 py-2 text-xs font-bold text-red-700">Delete</button></div>
          </li>)}</ul>
          {!ads.length && <p className="mt-3 text-sm text-gray-500">No advertisements have been created.</p>}
        </section>
      </div>}
    </div>
  </div>;
}
