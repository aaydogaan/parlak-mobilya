import { SiteLayout } from "@/components/layout/SiteLayout";
import { services } from "@/data/site";
import { ServiceCard } from "@/components/cards/ServiceCard";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { QuoteForm } from "@/components/sections/QuoteForm";
import { Reveal } from "@/components/motion/Reveal";
import { Link } from "@tanstack/react-router";


export function ServicesPageView() {
  return (
    <SiteLayout
      title="Mobilya ve Dekorasyon Hizmetlerimiz"
      subtitle="Konya'da 40 yılı aşkın tecrübeyle özel ölçü mutfak dolapları, modern gardıroplar, vestiyerler, TV üniteleri ve anahtar teslim ev yenileme çözümleri."
      eyebrow="Tasarım, Üretim & Kusursuz Montaj"
    >
      <section className="bg-white py-16 md:py-20">
        <div className="container-site">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s, i) => (
              <Reveal key={s.slug} delay={i * 50}>
                <ServiceCard service={s} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <HowItWorks title="Nasıl Çalışıyoruz?" showArrows />

      <section className="bg-white py-16 md:py-20">
        <div className="container-site grid gap-6 lg:grid-cols-2">
          <Reveal>
            <div className="relative overflow-hidden rounded-xl bg-[#1a1410] h-full min-h-[380px] flex flex-col justify-end border border-zinc-800">
              <div className="absolute inset-0">
                <img
                  src="/images/komple-ev.webp"
                  alt="Konya Parlak Mobilya Özel İmalat"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/10" />
              </div>
              <div className="relative p-7 md:p-10 text-white">
                <span className="font-display text-[11.5px] font-semibold text-[#fcbe54] uppercase tracking-[0.16em] block">
                  Ücretsiz Keşif &amp; Ölçülendirme
                </span>
                <h3 className="mt-2 font-display text-[26px] font-bold leading-tight text-white md:text-[32px]">
                  Evinize Özel Ölçü &amp; Mimari Çözümler
                </h3>
                <p className="mt-3 text-[15px] leading-relaxed text-white/80">
                  Konya merkez, Selçuklu, Meram ve Karatay&apos;da evinize gelerek milimetrik ölçü alıyor, 3D çizim ve şeffaf malzeme teklifiyle projenizi başlatıyoruz.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link to="/iletisim" className="rounded-lg bg-white px-5 py-3 text-[14px] font-display font-semibold text-ink hover:bg-zinc-100 transition inline-flex">
                    Hemen İletişime Geçin
                  </Link>
                  <Link to="/projeler" className="rounded-lg border border-white/30 px-5 py-3 text-[14px] font-display font-medium text-white hover:bg-white/10 transition">
                    Projelerimizi Görün
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
          <Reveal delay={80}>
            <QuoteForm className="h-full" />
          </Reveal>
        </div>
      </section>
    </SiteLayout>
  );
}
