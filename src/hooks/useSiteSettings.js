import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const defaults = {
  intro_enabled: true,
  intro_video_url: null,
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

export function useSiteSettings() {
  const [settings, setSettings] = useState(defaults);
  const [loading, setLoading] = useState(Boolean(supabase));

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return undefined;
    }
    let active = true;
    const applyLocalSettings = (event) => {
      if (event.detail) setSettings((current) => ({ ...current, ...event.detail }));
    };
    window.addEventListener("market-eye-site-settings-updated", applyLocalSettings);
    supabase.from("site_settings")
      .select("intro_enabled,intro_video_url,intro_image_urls,ads_enabled,brief_enabled,radio_enabled,adsense_enabled,adsense_client,adsense_slot,adsense_label,adsense_position,adsense_show_on,adsense_status")
      .eq("id", true)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          console.warn("Site settings are unavailable until the admin migration is applied:", error);
          return;
        }
        if (data) setSettings({ ...defaults, ...data });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      window.removeEventListener("market-eye-site-settings-updated", applyLocalSettings);
    };
  }, []);

  return { ...settings, loading };
}

export function usePublicAd(placement) {
  const [ad, setAd] = useState(null);

  useEffect(() => {
    if (!supabase || !placement) return undefined;
    let active = true;
    supabase.from("market_ads")
      .select("id,placement,title,body,image_url,destination_url,seller_id")
      .eq("placement", placement)
      .eq("active", true)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          console.warn("Ads are unavailable until the admin migration is applied:", error);
          return;
        }
        setAd(data ?? null);
      });
    return () => { active = false; };
  }, [placement]);

  return ad;
}
