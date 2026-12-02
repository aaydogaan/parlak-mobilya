import { ArrowRight, Check } from "lucide-react";
import { Link } from "@tanstack/react-router";

export function Ideas() {
  return (
    <section className="w-full bg-white py-10 sm:py-14 md:py-20 px-4 sm:px-6">
      <div className="mx-auto max-w-[1280px] rounded-2xl bg-[#1d1610] text-white overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Sol Kolon: Mimari İçerik */}
          <div className="lg:col-span-6 p-7 sm:p-12 lg:p-16 flex flex-col justify-center">
            <span className="font-display text-[11.5px] font-semibold uppercase tracking-[0.18em] text-white/55">
              Atölye &amp; Özel İmalat
            </span>
            <h2 className="mt-3 font-display text-[30px] sm:text-[38px] md:text-[42px] font-bold leading-[1.14] tracking-[-0.03em] text-white">
              Fikirlerinizi estetik ve kaliteli mekanlara dönüştürüyoruz
            </h2>
            <p className="mt-4 text-[15.5px] md:text-[16.5px] leading-[1.7] text-white/75">
              1984&apos;ten bu yana Konya&apos;da ahşaba hayat veriyor; özel ölçü mutfak, gardırop ve yaşam alanı projelerinizi titizlikle üretiyoruz.
            </p>

            <ul className="mt-7 divide-y divide-white/10 border-y border-white/10">
              <li className="py-3.5 flex items-center gap-3 text-[14.5px] text-white/90">
                <Check className="size-4 shrink-0 text-[#fcbe54]" strokeWidth={2.5} />
                <span>Birinci sınıf E1 MDF gövde, mat lake ve akrilik kapak kalitesi</span>
              </li>
              <li className="py-3.5 flex items-center gap-3 text-[14.5px] text-white/90">
                <Check className="size-4 shrink-0 text-[#fcbe54]" strokeWidth={2.5} />
                <span>3D mimari projelendirme ve 40 yıllık usta montaj işçiliği</span>
              </li>
            </ul>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/hizmetler"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-white text-[#0d0100] font-display font-semibold text-[14.5px] hover:bg-zinc-100 transition cursor-pointer"
              >
                <span>Hizmetlerimizi İnceleyin</span>
                <ArrowRight className="size-4" />
              </Link>
              <Link
                to="/projeler"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg border border-white/20 text-white font-display font-medium text-[14.5px] hover:bg-white/10 transition cursor-pointer"
              >
                <span>Projelerimiz</span>
              </Link>
            </div>
          </div>

          {/* Sağ Kolon: Düz Mimari Görsel + Bütünleşik Alt Bilgi Şeridi (Yüzen Rozet Yok) */}
          <div className="lg:col-span-6 flex flex-col bg-[#140f0b] border-t lg:border-t-0 lg:border-l border-white/10">
            <div className="relative flex-1 min-h-[280px] sm:min-h-[360px] overflow-hidden">
              <img
                src="/images/DSCF4566-2-scaled.webp"
                alt="Parlak Mobilya Atölye ve Özel Ahşap Üretimi"
                width={640}
                height={520}
                className="w-full h-full object-cover"
                loading="lazy"
                decoding="async"
              />
            </div>

            <div className="grid grid-cols-3 divide-x divide-white/10 border-t border-white/10 bg-[#18120d]">
              <div className="p-4 sm:p-5">
                <span className="font-display text-[20px] sm:text-[24px] font-bold text-white block">
                  1984
                </span>
                <span className="text-[11.5px] sm:text-[12px] text-white/60 mt-0.5 block">
                  Kuruluş Yılı
                </span>
              </div>
              <div className="p-4 sm:p-5">
                <span className="font-display text-[20px] sm:text-[24px] font-bold text-white block">
                  5.000+
                </span>
                <span className="text-[11.5px] sm:text-[12px] text-white/60 mt-0.5 block">
                  Tamamlanan Proje
                </span>
              </div>
              <div className="p-4 sm:p-5">
                <span className="font-display text-[20px] sm:text-[24px] font-bold text-white block">
                  %100
                </span>
                <span className="text-[11.5px] sm:text-[12px] text-white/60 mt-0.5 block">
                  Özel Ölçü İmalat
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
