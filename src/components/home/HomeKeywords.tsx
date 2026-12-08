import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { keywordTopics, serviceAreas } from "@/data/seoLinks";

/**
 * Anasayfanın anahtar kelime odaklı içerik bölümü: "Konya mobilya",
 * "Konya mutfak dolabı", "Konya gardırop" ve "Konya anahtar teslim" aramaları
 * için her konuyu kendi hizmet sayfasına bağlar.
 */
export function HomeKeywords() {
  const main = keywordTopics.slice(0, 3);
  const more = keywordTopics.slice(3);

  return (
    <section className="bg-white py-16 md:py-24 border-t border-zinc-100">
      <div className="container-site">
        <Reveal>
          <div className="max-w-[720px]">
            <h2 className="font-display text-[30px] sm:text-[36px] md:text-[42px] font-bold tracking-[-0.03em] text-[#0d0100]">
              Konya mobilya üretiminde 40 yıllık atölye
            </h2>
            <p className="mt-3 text-[15px] sm:text-[16px] leading-relaxed text-[#524e4e]">
              Parlak Mobilya ve Dekorasyon, 1984&apos;ten beri Konya&apos;da özel ölçü mobilya üreten bir aile
              atölyesi. Hazır ölçüler yerine evinizin duvarını, tavan yüksekliğini ve kullanım alışkanlığınızı
              ölçüp ona göre üretiyoruz. Keşif, çizim, atölye üretimi ve montaj aynı ekipte kaldığı için
              işin her aşamasından tek muhatap sorumlu.
            </p>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {main.map((topic, i) => (
            <Reveal key={topic.slug} delay={i * 60}>
              <article className="h-full flex flex-col rounded-xl border border-zinc-200 bg-zinc-50/60 p-6 sm:p-7">
                <h3 className="font-display text-[20px] font-bold tracking-[-0.02em] text-[#0d0100]">
                  {topic.keyword}
                </h3>
                <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#524e4e] flex-1">{topic.summary}</p>
                <Link
                  to="/projeler/$slug"
                  params={{ slug: topic.slug }}
                  className="mt-5 inline-flex items-center gap-1.5 font-display text-[14px] font-semibold text-[#0d0100] hover:text-zinc-600 transition"
                >
                  <span>{topic.keyword} modelleri</span>
                  <ArrowRight className="size-4" />
                </Link>
              </article>
            </Reveal>
          ))}
        </div>

        <Reveal>
          <div className="mt-10 grid gap-8 md:grid-cols-2">
            <div>
              <h3 className="font-display text-[19px] font-bold tracking-[-0.02em] text-[#0d0100]">
                Vestiyer, TV ünitesi ve çocuk odası
              </h3>
              <ul className="mt-3 space-y-2.5">
                {more.map((topic) => (
                  <li key={topic.slug} className="text-[14.5px] leading-relaxed text-[#524e4e]">
                    <Link
                      to="/projeler/$slug"
                      params={{ slug: topic.slug }}
                      className="font-semibold text-[#0d0100] underline underline-offset-4 decoration-zinc-300 hover:decoration-[#0d0100]"
                    >
                      {topic.keyword}
                    </Link>
                    : {topic.summary}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-display text-[19px] font-bold tracking-[-0.02em] text-[#0d0100]">
                Konya&apos;nın her ilçesine keşif ve montaj
              </h3>
              <p className="mt-3 text-[14.5px] leading-relaxed text-[#524e4e]">
                Atölyemiz Selçuklu Horozluhan&apos;da. {serviceAreas.join(", ")} başta olmak üzere Konya
                merkezdeki tüm mahallelere ücretsiz keşfe geliyor, ölçüyü yerinde alıyoruz. Daha önce
                yaptığımız işleri{" "}
                <Link to="/projeler" className="font-semibold text-[#0d0100] underline underline-offset-4 decoration-zinc-300 hover:decoration-[#0d0100]">
                  projelerimiz
                </Link>{" "}
                ve{" "}
                <Link to="/galeri" className="font-semibold text-[#0d0100] underline underline-offset-4 decoration-zinc-300 hover:decoration-[#0d0100]">
                  galerimizde
                </Link>{" "}
                görebilir, fiyat ve malzeme seçimi için{" "}
                <Link to="/blog" className="font-semibold text-[#0d0100] underline underline-offset-4 decoration-zinc-300 hover:decoration-[#0d0100]">
                  blog rehberlerimize
                </Link>{" "}
                göz atabilirsiniz.
              </p>
              <Link
                to="/iletisim"
                className="mt-5 inline-flex items-center justify-center px-6 py-3 rounded-lg bg-[#0d0100] text-white font-display font-semibold text-[14.5px] hover:bg-zinc-800 transition"
              >
                Ücretsiz keşif randevusu al
              </Link>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
