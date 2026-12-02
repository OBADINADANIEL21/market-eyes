import { useAuth } from "../context/AuthContext";
import { normalizeHttpsUrl } from "../lib/whatsapp";

export default function AdBanner({ ad, enabled = true, className = "" }) {
  const { profile } = useAuth();
  if (!enabled || !ad || profile?.role === "admin") return null;

  const destination = normalizeHttpsUrl(ad.destination_url ?? "");
  const content = (
    <div className={`flex min-h-20 items-center gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 ${className}`}>
      {ad.image_url && <img src={ad.image_url} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-xl object-cover" />}
      <div className="min-w-0 flex-1">
        <span className="inline-block rounded bg-amber-200 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-950">Ad</span>
        <p className="mt-1 font-bold text-gray-900">{ad.title}</p>
        {ad.body && <p className="text-sm text-gray-600">{ad.body}</p>}
      </div>
      {destination && <span aria-hidden="true" className="text-lg font-bold text-brand">›</span>}
    </div>
  );

  return destination
    ? <a href={destination} target="_blank" rel="noopener noreferrer" className="block">{content}</a>
    : content;
}
