import { useEffect, useState } from "react";

export default function IntroScreen({ settings, onClose }) {
  const [canSkip, setCanSkip] = useState(false);
  const [imageIndex, setImageIndex] = useState(0);
  const images = Array.isArray(settings.intro_image_urls) ? settings.intro_image_urls.filter(Boolean) : [];

  useEffect(() => {
    const skipTimer = window.setTimeout(() => setCanSkip(true), 3000);
    const closeTimer = window.setTimeout(onClose, 7000);
    const slideTimer = images.length > 1 ? window.setInterval(() => {
      setImageIndex((index) => (index + 1) % images.length);
    }, 1800) : null;
    return () => {
      window.clearTimeout(skipTimer);
      window.clearTimeout(closeTimer);
      if (slideTimer) window.clearInterval(slideTimer);
    };
  }, [images.length, onClose]);

  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-emerald-950 p-4 text-white" role="dialog" aria-modal="true" aria-labelledby="intro-title">
      {settings.intro_video_url
        ? <video src={settings.intro_video_url} autoPlay muted loop playsInline className="absolute inset-0 h-full w-full object-cover opacity-35" />
        : images.length > 0
          ? <img src={images[imageIndex]} alt="" className="absolute inset-0 h-full w-full object-cover opacity-35 transition-opacity duration-500" />
          : <div className="absolute inset-0 bg-gradient-to-br from-emerald-700 via-emerald-950 to-gray-950" />}
      <div className="relative z-10 max-w-xl text-center">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-white text-4xl text-emerald-800 shadow-xl" aria-hidden="true">👁</div>
        <p className="mt-5 text-xs font-extrabold uppercase tracking-[0.3em] text-emerald-200">MARKET EYE</p>
        <h1 id="intro-title" className="mt-2 text-3xl font-extrabold sm:text-5xl">Welcome to Market Eye</h1>
        <p className="mt-3 text-emerald-100">Compare local prices. Shop with confidence.</p>
        {settings.intro_video_url && images.length > 0 && <img src={images[imageIndex]} alt="Market scene" className="mx-auto mt-5 h-32 w-full max-w-sm rounded-2xl border border-white/30 object-cover shadow-xl" />}
        {canSkip
          ? <button type="button" onClick={onClose} className="mt-8 rounded-xl bg-white px-6 py-3 font-bold text-emerald-900">Skip intro</button>
          : <p className="mt-8 text-sm text-emerald-100">Intro starts…</p>}
        {images.length > 1 && <div className="mt-5 flex justify-center gap-2" aria-label="Intro image slideshow">
          {images.map((image, index) => <span key={image} className={`h-2 w-2 rounded-full ${index === imageIndex ? "bg-white" : "bg-white/40"}`} />)}
        </div>}
      </div>
    </div>
  );
}
