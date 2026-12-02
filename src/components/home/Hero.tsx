import { Link } from "@tanstack/react-router";

export function Hero() {
  return (
    <section className="relative w-full h-[100svh] min-h-[600px] sm:min-h-[680px] p-3 sm:p-5 md:p-6 flex items-center justify-center bg-white overflow-hidden">
      <div className="relative w-full h-full rounded-xl md:rounded-2xl overflow-hidden flex items-center px-5 sm:px-12 md:px-16 lg:px-20">
        {/* LCP Optimize Arka Plan Görseli - Mobilde 23 KB retina, masaüstünde tam boy */}
        <picture className="absolute inset-0 w-full h-full">
          <source media="(max-width: 640px)" srcSet="/images/DSCF4566-hero-mobile.webp" type="image/webp" />
          <img
            src="/images/DSCF4566-2-scaled.webp"
            alt="Parlak Mobilya ve Dekorasyon Konya Atölye"
            fetchPriority="high"
            decoding="async"
            width={800}
            height={450}
            className="w-full h-full object-cover object-center"
          />
        </picture>

        {/* Masaüstünde video arka plan */}
        <video
          autoPlay
          loop
          muted
          playsInline
          preload="none"
          poster="/images/DSCF4566-2-scaled.webp"
          className="absolute inset-0 w-full h-full object-cover object-center hidden md:block"
        >
          <source src="/videos/konya_parlak_mobilya_dekorasyon.mp4" type="video/mp4" />
          <track kind="captions" src="data:text/vtt,WEBVTT" label="Türkçe" default />
        </video>

        {/* Karartma Katmanı */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: "linear-gradient(90deg, rgba(13, 8, 5, 0.90) 0%, rgba(13, 8, 5, 0.62) 55%, rgba(13, 8, 5, 0.25) 100%)",
          }}
        />
        <div className="absolute inset-0 bg-black/35 sm:hidden pointer-events-none" />

        {/* Hero İçerik Alanı */}
        <div className="relative z-10 w-full max-w-[680px] flex flex-col items-start gap-7 md:gap-8 pt-12 sm:pt-0">
          <div className="flex flex-col items-start gap-3.5 md:gap-4">
            <h1 className="font-display text-[34px] sm:text-[46px] md:text-[56px] lg:text-[64px] font-bold leading-[1.08] tracking-[-0.035em] text-white">
              Konya&apos;da 40 yıllık tecrübeyle özel ölçü mobilya
            </h1>
            <p className="text-[15.5px] md:text-[17.5px] font-normal leading-[1.65] text-white/85 max-w-[560px]">
              Konya Selçuklu atölyemizde Ahmet Usta&apos;nın ustalığıyla{" "}
              <Link to="/projeler/$slug" params={{ slug: "konya-mutfak-dolaplari" }} className="underline underline-offset-4 decoration-white/40 hover:text-white">
                özel ölçü mutfak dolapları
              </Link>
              ,{" "}
              <Link to="/projeler/$slug" params={{ slug: "modern-gardirop-modelleri" }} className="underline underline-offset-4 decoration-white/40 hover:text-white">
                modern gardıroplar
              </Link>
              , vestiyer ve{" "}
              <Link to="/projeler/$slug" params={{ slug: "komple-ev-yenileme" }} className="underline underline-offset-4 decoration-white/40 hover:text-white">
                anahtar teslim ev yenileme
              </Link>{" "}
              projeleri üretiyoruz.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full">
            <Link
              to="/iletisim"
              className="inline-flex items-center justify-center px-6 sm:px-7 py-3.5 rounded-lg bg-white text-[#0d0100] font-display font-semibold text-[14.5px] sm:text-[15px] hover:bg-zinc-100 transition cursor-pointer"
            >
              Ücretsiz Keşif Al
            </Link>

            <Link
              to="/hizmetler"
              className="inline-flex items-center justify-center px-6 sm:px-7 py-3.5 rounded-lg border border-white/35 bg-black/30 text-white font-display font-medium text-[14.5px] sm:text-[15px] hover:bg-white/15 transition cursor-pointer"
            >
              Hizmetlerimizi İncele
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
