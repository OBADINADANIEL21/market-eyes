import { useEffect, useRef } from "react";

export default function AdSenseUnit({ ad, className = "" }) {
  const adRef = useRef(null);

  useEffect(() => {
    const element = adRef.current;
    if (!element || !ad) return;

    const adKey = `${ad.client}:${ad.slot}`;
    if (element.dataset.adsenseKey === adKey) return;

    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
      element.dataset.adsenseKey = adKey;
    } catch (error) {
      console.error("Could not initialize Google AdSense unit:", error);
    }
  }, [ad]);

  if (!ad) return null;

  return (
    <aside className={`w-full rounded-xl ${className}`} aria-label={`Advertisement: ${ad.label}`}>
      <p className="mb-1 text-center text-[10px] font-semibold uppercase tracking-wide text-gray-500">Ad · {ad.label}</p>
      <ins
        ref={adRef}
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client={ad.client}
        data-ad-slot={ad.slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
