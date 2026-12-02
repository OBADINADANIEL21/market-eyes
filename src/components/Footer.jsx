import { useSettings } from "../context/SettingsContext";

export default function Footer() {
  const { t, mama } = useSettings();

  return (
    <footer className="mt-8 bg-brand pb-[calc(4rem+env(safe-area-inset-bottom))] text-white md:pb-0">
      <div className="mx-auto grid max-w-7xl gap-3 px-4 py-7 sm:grid-cols-2 sm:items-center md:py-9">
        <div>
          <div className="text-lg font-extrabold">👁 MARKET EYE</div>
          {!mama && <p className="mt-1 max-w-md text-sm text-emerald-100">{t("footer.tagline")}</p>}
        </div>
        {!mama && <p className="text-xs text-emerald-200 sm:text-right">{t("footer.copy")}</p>}
      </div>
    </footer>
  );
}
