import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";

const items = [
  "Mekana Özel Ölçü Çözümleri",
  "1. Sınıf Lake & Akrilik Kapak",
  "40 Yıllık Marangoz Ustalığı",
  "Zamanında ve Temiz Montaj",
];

export function AboutSplit() {
  return (
    <section className="bg-white py-16 md:py-24">
      <div className="container-site">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-12 lg:gap-20">
          {/* Sol: Ahmet Usta / Atölye Görseli */}
          <div className="w-full lg:w-1/2 overflow-hidden rounded-xl aspect-[1.09/1] max-w-[560px] border border-zinc-200">
            <img
              src="/images/ahmet-parlak-mobilyaa-1.webp"
              alt="Ahmet Parlak - Parlak Mobilya Kurucusu & Baş Marangoz Ustası"
              width={580}
              height={532}
              className="w-full h-full object-cover object-top"
              loading="lazy"
              decoding="async"
            />
          </div>

          {/* Sağ: İçerik */}
          <div className="w-full lg:w-1/2 max-w-[520px] flex flex-col items-start">
            <h2 className="font-display text-[30px] sm:text-[36px] md:text-[42px] font-bold leading-[1.15] tracking-[-0.03em] text-[#0d0100]">
              Mekanlarınıza değer katan 40 yıllık Konya marangozluk zanaatı
            </h2>
            <p className="mt-4 text-[15.5px] md:text-[16.5px] leading-[1.7] text-[#524e4e]">
              Konya Horozluhan&apos;daki atölyemizde 1984 yılından bu yana birinci sınıf ahşap malzemelerle{" "}
              <Link to="/projeler/$slug" params={{ slug: "ozel-olcu-vestiyer-modelleri" }} className="font-medium text-ink underline underline-offset-4 decoration-zinc-300 hover:decoration-ink">
                özel ölçü vestiyer
              </Link>
              ,{" "}
              <Link to="/projeler/$slug" params={{ slug: "konya-tv-unitesi" }} className="font-medium text-ink underline underline-offset-4 decoration-zinc-300 hover:decoration-ink">
                TV ünitesi
              </Link>{" "}
              ve mutfak dolabı imalatı yapıyoruz.{" "}
              <Link to="/hakkimizda" className="font-medium text-ink underline underline-offset-4 decoration-zinc-300 hover:decoration-ink">
                Hikayemizi inceleyin
              </Link>
              .
            </p>

            <ul className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5 w-full">
              {items.map((item) => (
                <li key={item} className="flex items-center gap-2.5 text-[14.5px] font-medium text-[#0d0100]">
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-zinc-900 text-white">
                    <Check className="size-3.5" strokeWidth={2.5} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
