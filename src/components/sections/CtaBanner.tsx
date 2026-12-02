import { Link } from "@tanstack/react-router";
import { ArrowRight, Phone } from "lucide-react";
import { site } from "@/data/site";

export function CtaBanner() {
  return (
    <section className="w-full bg-white py-10 sm:py-14 md:py-16 px-4 sm:px-6">
      <div className="mx-auto max-w-[1280px] rounded-2xl overflow-hidden bg-[#1a1410] border border-zinc-900">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-7 sm:p-12 lg:p-14 flex flex-col justify-center">
            <span className="font-display text-[11.5px] font-semibold uppercase tracking-[0.18em] text-[#fcbe54]">
              Ücretsiz Keşif &amp; 3D Projelendirme
            </span>
            <h2 className="mt-3 font-display text-[28px] sm:text-[36px] md:text-[42px] font-bold leading-[1.15] tracking-[-0.03em] text-white">
              Konya&apos;da hayalinizdeki mobilyayı birlikte tasarlayalım
            </h2>
            <p className="mt-3.5 text-[15px] sm:text-[16px] leading-relaxed text-white/75 max-w-[540px]">
              Selçuklu, Meram ve Karatay başta olmak üzere Konya genelinde yerinde ücretsiz ölçü alıyor, 3D tasarım ve şeffaf fiyat teklifi sunuyoruz.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/iletisim"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-white text-[#0d0100] font-display font-semibold text-[14.5px] hover:bg-zinc-100 transition cursor-pointer"
              >
                <span>Ücretsiz Keşif Planla</span>
                <ArrowRight className="size-4" />
              </Link>
              <a
                href={`tel:${site.phoneRaw}`}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-lg border border-white/25 text-white font-display font-medium text-[14.5px] hover:bg-white/10 transition"
              >
                <Phone className="size-4 text-[#fcbe54]" />
                <span>{site.phone}</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[220px] sm:min-h-[280px] border-t lg:border-t-0 lg:border-l border-white/10">
            <img
              src="/images/DSCF4566-2-scaled.webp"
              alt="Konya Parlak Mobilya ve Dekorasyon İmalatı"
              className="absolute inset-0 w-full h-full object-cover object-center"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#1a1410]/60 lg:to-transparent pointer-events-none" />
          </div>
        </div>
      </div>
    </section>
  );
}
