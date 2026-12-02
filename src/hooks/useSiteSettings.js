import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const defaults = {
  intro_enabled: true,
  intro_video_url: null,
  intro_image_urls: [],
  ads_enabled: true,
  brief_enabled: true,
  radio_enabled: true,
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
    supabase.from("site_settings")
      .select("intro_enabled,intro_video_url,intro_image_urls,ads_enabled,brief_enabled,radio_enabled")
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
    return () => { active = false; };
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
