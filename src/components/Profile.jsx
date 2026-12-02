import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import { listQueuedItems } from "../lib/offlineQueue";
import { normalizeHttpsUrl, normalizeNigerianWhatsApp } from "../lib/whatsapp";
import { uploadImage } from "../lib/uploads";

const initialSettings = { show_intro_on_start: true, data_saver: true, auto_download_vn: false, sync_only_wifi: false, notify_message: true, notify_call: true, notify_brief: false, notify_sound: true, notify_vibrate: true, do_not_disturb: false };

let oneSignalInitPromise;

async function initializeOneSignal(appId) {
  const { default: OneSignal } = await import("react-onesignal");
  if (!oneSignalInitPromise) {
    oneSignalInitPromise = OneSignal.init({
      appId,
      allowLocalhostAsSecureOrigin: true,
      serviceWorkerPath: "/OneSignalSDKWorker.js",
      serviceWorkerParam: { scope: "/" },
    }).catch((error) => {
      oneSignalInitPromise = null;
      throw error;
    });
  }
  await oneSignalInitPromise;
  return OneSignal;
}

function waitForPushSubscription(OneSignal) {
  const subscription = OneSignal.User.PushSubscription;
  if (subscription.optedIn && subscription.id) return Promise.resolve(subscription.id);

  return new Promise((resolve, reject) => {
    let settled = false;
    let timeout;
    const finish = (id, error) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      subscription.removeEventListener("change", onChange);
      if (error) reject(error);
      else resolve(id);
    };
    const onChange = (event) => {
      if (event.current.optedIn && event.current.id) finish(event.current.id);
    };

    subscription.addEventListener("change", onChange);
    timeout = window.setTimeout(
      () => finish(null, new Error("Push subscription did not become active in time.")),
      15000
    );
    try {
      Promise.resolve(subscription.optIn()).catch((error) => finish(null, error));
    } catch (error) {
      finish(null, error);
    }
  });
}

export default function Profile({ goTo, section = "profile" }) {
  const { user, profile, refreshProfile } = useAuth();
  const [settings, setSettings] = useState(initialSettings);
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("success");
  const [queueLength, setQueueLength] = useState(listQueuedItems().length);
  const [pushLoading, setPushLoading] = useState(false);
  const [storeBusy, setStoreBusy] = useState(false);
  const [editingStore, setEditingStore] = useState(false);
  const [storeForm, setStoreForm] = useState({ store_name: "", whatsapp_number: "", show_whatsapp: true, group_link: "" });
  const [profileName, setProfileName] = useState("");
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [profileBusy, setProfileBusy] = useState(false);

  useEffect(() => {
    if (profile) setSettings((current) => ({ ...current, ...profile }));
  }, [profile]);
  useEffect(() => {
    setProfileName(profile?.name ?? "");
  }, [profile?.name]);
  useEffect(() => {
    if (!avatarFile) {
      setAvatarPreview(profile?.avatar_url ?? "");
      return undefined;
    }
    const objectUrl = URL.createObjectURL(avatarFile);
    setAvatarPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [avatarFile, profile?.avatar_url]);
  useEffect(() => {
    if (profile) setStoreForm({
      store_name: profile.store_name ?? "",
      whatsapp_number: profile.whatsapp_number ?? "",
      show_whatsapp: profile.show_whatsapp ?? true,
      group_link: profile.group_link ?? "",
    });
  }, [profile]);
  useEffect(() => {
    const update = () => setQueueLength(listQueuedItems().length);
    window.addEventListener("market-eye-queue-change", update);
    return () => window.removeEventListener("market-eye-queue-change", update);
  }, []);

  const saveSettings = async (event) => {
    const { name, checked } = event.target;
    setNotice("");
    setNoticeType("success");
    if (!supabase || !user) {
      setNotice("Settings are unavailable. Check your connection and sign in again.");
      setNoticeType("error");
      return;
    }
    const { error } = await supabase.from("profiles").update({ [name]: checked }).eq("id", user.id);
    if (error) {
      console.error("Could not update profile settings:", error);
      setNotice("Could not save this setting. Please try again.");
      setNoticeType("error");
    } else {
      setSettings((current) => ({ ...current, [name]: checked }));
      await refreshProfile();
      setNotice("Settings saved.");
    }
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    const name = profileName.trim();
    if (!name) {
      setNotice("Enter your name.");
      setNoticeType("error");
      return;
    }
    if (!supabase || !user) {
      setNotice("Profile updates are unavailable. Check your connection and sign in again.");
      setNoticeType("error");
      return;
    }
    setProfileBusy(true);
    setNotice("");
    try {
      let avatarUrl = profile?.avatar_url ?? null;
      if (avatarFile) {
        if (!["image/jpeg", "image/png", "image/webp"].includes(avatarFile.type)) {
          throw new Error("Choose a JPG, PNG or WebP profile photo.");
        }
        const extension = avatarFile.type === "image/png" ? "png" : avatarFile.type === "image/webp" ? "webp" : "jpg";
        avatarUrl = await uploadImage(avatarFile, "profile-media", `${user.id}/avatar-${crypto.randomUUID()}.${extension}`);
      }
      const { error } = await supabase.from("profiles").update({ name, avatar_url: avatarUrl }).eq("id", user.id);
      if (error) throw error;
      await refreshProfile();
      setAvatarFile(null);
      setNotice("Profile saved.");
      setNoticeType("success");
    } catch (error) {
      console.error("Could not save profile:", error);
      setNotice(error instanceof Error ? error.message : "Could not save your profile. Please try again.");
      setNoticeType("error");
    } finally {
      setProfileBusy(false);
    }
  };

  const saveStore = async (event) => {
    event.preventDefault();
    const storeName = storeForm.store_name.trim();
    const whatsappNumber = normalizeNigerianWhatsApp(storeForm.whatsapp_number);
    const groupLink = normalizeHttpsUrl(storeForm.group_link);
    if (!storeName) {
      setNotice("Enter your store name.");
      setNoticeType("error");
      return;
    }
    if (!whatsappNumber) {
      setNotice("Enter a WhatsApp number beginning with +234 and followed by 10 digits.");
      setNoticeType("error");
      return;
    }
    if (groupLink === null) {
      setNotice("Enter a secure group link beginning with https://.");
      setNoticeType("error");
      return;
    }
    setStoreBusy(true);
    setNotice("");
    try {
      const { error } = await supabase.from("profiles").update({
        store_name: storeName,
        whatsapp_number: whatsappNumber,
        show_whatsapp: storeForm.show_whatsapp,
        group_link: groupLink,
      }).eq("id", user.id);
      if (error) throw error;
      await refreshProfile();
      setEditingStore(false);
      setNotice("Store details saved.");
      setNoticeType("success");
    } catch (error) {
      console.error("Could not save seller store details:", error);
      setNotice("Could not save store details. Please try again.");
      setNoticeType("error");
    } finally {
      setStoreBusy(false);
    }
  };

  const enableNotifications = async () => {
    const appId = import.meta.env.VITE_ONESIGNAL_APP_ID;
    if (!appId) {
      setNotice("Push notifications are not configured for this site.");
      setNoticeType("error");
      return;
    }
    if (!user || !("Notification" in window) || !("serviceWorker" in navigator)) {
      setNotice("Push notifications are not supported in this browser session.");
      setNoticeType("error");
      return;
    }
    if (Notification.permission === "denied") {
      setNotice("Notifications are blocked for this site. Open the site settings beside the address bar, allow Notifications, reload, then try again.");
      setNoticeType("error");
      return;
    }
    setPushLoading(true);
    try {
      setNotice("");
      setNoticeType("success");
      const OneSignal = await initializeOneSignal(appId);
      await OneSignal.login(user.id);
      await OneSignal.User.addTag("user_id", user.id);
      await OneSignal.Notifications.requestPermission();
      if (Notification.permission !== "granted") {
        setNotice("Notification permission was not granted. Choose Allow in the browser prompt to enable push.");
        setNoticeType("error");
        return;
      }
      await waitForPushSubscription(OneSignal);
      setNotice("Push is enabled on this browser. Test it with a new message or call while the receiving account is away from MARKET EYE.");
      setNoticeType("success");
    } catch (error) {
      console.error("Could not enable push notifications:", error);
      setNotice(error instanceof Error ? `Could not enable notifications: ${error.message}` : "Could not enable notifications. Check browser permission and try again.");
      setNoticeType("error");
    } finally {
      setPushLoading(false);
    }
  };

  const clearCache = () => {
    localStorage.removeItem("market-eye-price-cache");
    setNotice("Cached prices cleared. Your queued messages and reports were kept.");
    setNoticeType("success");
  };
  const toggles = [
    ["show_intro_on_start", "Show intro on start"],
    ["data_saver", "Data Saver"],
    ["auto_download_vn", "Auto-download voice notes"],
    ["sync_only_wifi", "Sync only on Wi-Fi"],
    ["notify_message", "Message notifications"],
    ["notify_call", "Call notifications"],
    ["notify_brief", "Daily price brief at 7am"],
    ["notify_sound", "Notification sound"],
    ["notify_vibrate", "Vibration"],
    ["do_not_disturb", "Do Not Disturb (10pm–6am)"],
  ];

  const navItems = [
    ["profile", "Profile", "👤"],
    ["settings", "Settings", "⚙️"],
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:py-8">
      <header className="mb-5">
        <p className="text-xs font-bold uppercase tracking-wider text-brand">MARKET EYE · ACCOUNT</p>
        <h1 className="mt-1 text-2xl font-extrabold text-gray-900 sm:text-3xl">{section === "settings" ? "Settings" : "Profile"}</h1>
      </header>
      <div className="grid gap-5 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="h-fit overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-gray-100 p-4">
            {profile?.avatar_url
              ? <img src={profile.avatar_url} alt="" className="h-12 w-12 rounded-full object-cover" />
              : <div className="grid h-12 w-12 place-items-center rounded-full bg-brand-soft text-xl" aria-hidden="true">👤</div>}
            <div className="min-w-0">
              <p className="truncate font-bold text-gray-900">{profile?.name || user?.email}</p>
              <p className="text-sm capitalize text-gray-500">{profile?.role || "Buyer"}</p>
            </div>
          </div>
          <nav className="grid grid-cols-2 p-2 lg:grid-cols-1" aria-label="Account navigation">
            {navItems.map(([key, label, icon]) => (
              <button
                key={key}
                type="button"
                onClick={() => goTo(key)}
                aria-current={section === key ? "page" : undefined}
                className={`flex min-h-12 items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold ${section === key ? "bg-brand-soft text-brand" : "text-gray-600 hover:bg-gray-50 hover:text-brand"}`}
              >
                <span aria-hidden="true">{icon}</span>{label}
              </button>
            ))}
          </nav>
        </aside>

        <main className="min-w-0">
          {notice && <p role={noticeType === "error" ? "alert" : "status"} className={`mb-4 rounded-xl p-3 text-sm ${noticeType === "error" ? "bg-red-50 text-red-900" : "bg-emerald-50 text-emerald-900"}`}>{notice}</p>}

          {section === "settings" ? (
            <div className="space-y-5">
              <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
                <h2 className="text-lg font-extrabold">Profile display</h2>
                <p className="mt-1 text-sm text-gray-500">Choose whether the MARKET EYE intro appears when you open the app.</p>
                <div className="mt-3 divide-y">
                  {toggles.slice(0, 1).map(([name, label]) => (
                    <label key={name} className="flex min-h-14 items-center justify-between gap-4 py-3">
                      <span className="text-sm font-medium">{label}</span>
                      <input type="checkbox" name={name} checked={Boolean(settings[name])} onChange={saveSettings} className="h-5 w-5 accent-emerald-700" />
                    </label>
                  ))}
                </div>
              </section>

              {profile?.role === "seller" && <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold">Store details</h2>
                    <p className="mt-1 text-sm text-gray-500">{profile.store_name || "Your store"} · WhatsApp {profile.whatsapp_number || "not set"}</p>
                    <p className="mt-1 text-xs text-gray-500">These details appear with your approved price listings.</p>
                  </div>
                  <button type="button" onClick={() => setEditingStore((current) => !current)} className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold hover:border-brand hover:text-brand">{editingStore ? "Cancel" : "Edit Store"}</button>
                </div>
                {editingStore && <form onSubmit={saveStore} className="mt-4 grid gap-4 sm:grid-cols-2">
                  <label className="text-sm font-semibold">Store name<input required value={storeForm.store_name} onChange={(event) => setStoreForm((current) => ({ ...current, store_name: event.target.value }))} className="mt-1 w-full rounded-xl border-2 border-gray-200 px-4 py-3" placeholder="e.g. Mama Nkechi Stores" /></label>
                  <label className="text-sm font-semibold">WhatsApp number<input required type="tel" value={storeForm.whatsapp_number} onChange={(event) => setStoreForm((current) => ({ ...current, whatsapp_number: event.target.value }))} className="mt-1 w-full rounded-xl border-2 border-gray-200 px-4 py-3" placeholder="+234 801 234 5678" /></label>
                  <label className="text-sm font-semibold sm:col-span-2">WhatsApp group link (optional)<input type="url" value={storeForm.group_link} onChange={(event) => setStoreForm((current) => ({ ...current, group_link: event.target.value }))} className="mt-1 w-full rounded-xl border-2 border-gray-200 px-4 py-3" placeholder="https://chat.whatsapp.com/..." /></label>
                  <label className="flex items-center gap-3 text-sm font-semibold sm:col-span-2"><input type="checkbox" checked={storeForm.show_whatsapp} onChange={(event) => setStoreForm((current) => ({ ...current, show_whatsapp: event.target.checked }))} className="h-5 w-5 accent-emerald-700" />Show my WhatsApp contact on my price listings</label>
                  <button disabled={storeBusy} className="rounded-xl bg-brand px-5 py-3 font-bold text-white disabled:opacity-60 sm:col-span-2">{storeBusy ? "Saving…" : "Save store details"}</button>
                </form>}
              </section>}

              <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
                <h2 className="text-lg font-extrabold">Privacy, notifications and data</h2>
                <div className="mt-2 divide-y">{toggles.slice(1).map(([name, label]) => <label key={name} className="flex min-h-14 items-center justify-between gap-4 py-3"><span className="text-sm font-medium">{label}</span><input type="checkbox" name={name} checked={Boolean(settings[name])} onChange={saveSettings} className="h-5 w-5 accent-emerald-700" /></label>)}</div>
                <p className="my-3 text-sm text-gray-500">Profile photos are compressed before upload. Voice recording and network quality depend on your browser and device.</p>
                <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-4">
                  <div className="w-full">
                    <p className="mb-2 text-sm text-gray-600">Allow MARKET EYE to send message, call and daily price brief alerts.</p>
                    <button type="button" onClick={() => void enableNotifications()} disabled={pushLoading} className="rounded-xl bg-brand px-4 py-3 text-sm font-bold text-white">{pushLoading ? "Enabling…" : "Enable push notifications"}</button>
                  </div>
                  <button type="button" onClick={clearCache} className="rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold">Clear cached prices</button>
                  <button type="button" onClick={() => goTo("pending-sync")} className="rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold">Pending sync ({queueLength})</button>
                </div>
              </section>

              <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
                <h2 className="text-lg font-extrabold">Data usage</h2>
                <p className="mt-2 text-sm text-gray-600">Usage is estimated by your browser; MARKET EYE does not receive a precise network-byte counter.</p>
                <div className="mt-3 h-3 overflow-hidden rounded-full bg-gray-100"><div className="h-full w-1/4 rounded-full bg-brand" /></div>
                <p className="mt-2 text-xs text-gray-500">Price cache: {localStorage.getItem("market-eye-price-cache") ? "available" : "empty"} · Pending offline items: {queueLength}</p>
              </section>
            </div>
          ) : (
            <div className="space-y-5">
              <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
                <div className="mb-5">
                  <h2 className="text-lg font-extrabold">Profile details</h2>
                  <p className="mt-1 text-sm text-gray-500">Add your name and a clear photo so people can recognize your account.</p>
                </div>
                <form onSubmit={saveProfile} className="flex flex-col gap-5 sm:flex-row sm:items-center">
                  <div className="flex shrink-0 flex-col items-center gap-2">
                    {avatarPreview
                      ? <img src={avatarPreview} alt="Profile preview" className="h-28 w-28 rounded-full border-4 border-white object-cover shadow" />
                      : <div className="grid h-28 w-28 place-items-center rounded-full bg-brand-soft text-4xl" aria-label="No profile photo">👤</div>}
                    <label htmlFor="profile-avatar-file" className="cursor-pointer rounded-lg px-3 py-2 text-sm font-bold text-brand hover:bg-brand-soft">Change photo</label>
                    <input id="profile-avatar-file" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => setAvatarFile(event.target.files?.[0] ?? null)} />
                    {avatarFile && <span className="max-w-40 truncate text-xs text-gray-500">{avatarFile.name}</span>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <label htmlFor="profile-display-name" className="text-sm font-semibold text-gray-700">Name</label>
                    <input id="profile-display-name" value={profileName} onChange={(event) => setProfileName(event.target.value)} required maxLength={80} className="mt-1 w-full rounded-xl border-2 border-gray-200 px-4 py-3 focus:border-brand focus:outline-none" />
                    <p className="mt-3 text-sm text-gray-500">{profile?.role || "Buyer"}{profile?.market ? ` · ${profile.market}` : ""}{profile?.phone ? ` · ${profile.phone}` : ""}</p>
                    <button disabled={profileBusy} className="mt-4 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white disabled:opacity-60">{profileBusy ? "Saving…" : "Save profile"}</button>
                  </div>
                </form>
              </section>

            </div>
          )}
        </main>
      </div>
    </div>
  );
}
