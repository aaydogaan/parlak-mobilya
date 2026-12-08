import { useEffect, useState } from "react";
import { LazyVideo } from "@/components/media/LazyVideo";
import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { Reveal } from "@/components/motion/Reveal";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { getGaleriImagesServerFn } from "@/lib/server/galeri";
import { breadcrumbJsonLd, jsonLdScript } from "@/lib/seo";

export const Route = createFileRoute("/galeri")({
  loader: async () => {
    const images = await getGaleriImagesServerFn();
    return { images };
  },
  component: GaleriPage,
  head: () => ({
    meta: [
      { title: "Konya Mobilya Fotoğraf Galerisi | Parlak Mobilya" },
      {
        name: "description",
        content:
          "Konya'da üretilen gerçek mutfak dolabı, gardırop, vestiyer ve ahşap mobilya imalat fotoğraflarını inceleyin. 40 yıllık zanaat uygulamaları.",
      },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Konya Mobilya Fotoğraf Galerisi | Parlak Mobilya" },
      {
        property: "og:description",
        content:
          "Konya'da üretilen gerçek mutfak dolabı, gardırop, vestiyer ve ahşap mobilya imalat fotoğrafları.",
      },
      { property: "og:image", content: "https://parlakmobilyadekorasyon.com/og.jpg" },
      { property: "og:url", content: "https://parlakmobilyadekorasyon.com/galeri" },
    ],
    scripts: [
      jsonLdScript(
        breadcrumbJsonLd([
          { name: "Ana Sayfa", path: "/" },
          { name: "Galeri", path: "/galeri" },
        ]),
      ),
    ],
    links: [{ rel: "canonical", href: "https://parlakmobilyadekorasyon.com/galeri" }],
  }),
});

function GaleriPage() {
  const { images } = Route.useLoaderData();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  useEffect(() => {
    if (selectedIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedIndex(null);
      else if (e.key === "ArrowRight") {
        setSelectedIndex((prev) => (prev === null ? null : (prev + 1) % images.length));
      } else if (e.key === "ArrowLeft") {
        setSelectedIndex((prev) =>
          prev === null ? null : (prev - 1 + images.length) % images.length,
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedIndex, images.length]);

  return (
    <SiteLayout
      title="Fotoğraf Galerisi"
      subtitle="Konya'da Ahmet Usta ve ekibimiz tarafından üretilen ve montajı gerçekleştirilen mutfak, gardırop, vestiyer ve ahşap dekorasyon uygulamalarımız."
      eyebrow="1984'ten Bugüne Zanaat Kareleri"
    >
      {/* Video Tanıtım Bölümü */}
      <section className="bg-white pt-10 pb-6">
        <div className="container-site max-w-[1140px]">
          <div className="overflow-hidden rounded-xl border border-zinc-200 bg-[#18120e]">
            <div className="aspect-video w-full">
              <LazyVideo
                src="/videos/konya_parlak_mobilya_dekorasyon.mp4"
                poster="/images/DSCF4566-2-scaled.webp"
                className="h-full w-full object-cover pointer-events-none"
              />
            </div>
            <div className="p-5 sm:p-7 border-t border-white/10 text-white">
              <h2 className="font-display text-[20px] md:text-[24px] font-bold">
                Parlak Mobilya &amp; Dekorasyon Atölye ve Üretim Hikayesi
              </h2>
              <p className="mt-1.5 text-[14px] text-white/75 leading-relaxed max-w-[720px]">
                Konya Horozluhan Mahallesi&apos;ndeki atölyemizde ahşabın ham halinden son montaj
                anına kadar her detayda titizlikle çalışıyoruz.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Galeri tanıtım metni */}
      <section className="bg-white pt-4">
        <div className="container-site max-w-[1140px]">
          <div className="grid gap-6 md:grid-cols-2 text-[15px] leading-relaxed text-zinc-700">
            <p>
              Bu galeride Konya&apos;nın Selçuklu, Meram ve Karatay ilçelerinde ürettiğimiz ve
              montajını yaptığımız gerçek işlerin fotoğrafları yer alıyor. Mutfak dolabı, gardırop,
              vestiyer, TV ünitesi ve çocuk odası gibi her mobilya, ölçü alındıktan sonra kendi
              atölyemizde ölçüye özel olarak üretiliyor; fotoğraflardaki her parça stok ürün değil,
              o eve göre tasarlanmış bir çalışma.
            </p>
            <p>
              Beğendiğiniz bir uygulamanın malzeme, kapak ve donanım detaylarını{" "}
              <Link
                to="/projeler"
                className="font-semibold text-zinc-900 underline underline-offset-2"
              >
                projeler
              </Link>{" "}
              sayfamızda inceleyebilir, kendi mekânınız için{" "}
              <Link
                to="/iletisim"
                className="font-semibold text-zinc-900 underline underline-offset-2"
              >
                ücretsiz keşif ve fiyat teklifi
              </Link>{" "}
              isteyebilirsiniz. Fiyatları etkileyen etkenleri merak ediyorsanız{" "}
              <Link to="/blog" className="font-semibold text-zinc-900 underline underline-offset-2">
                blog yazılarımıza
              </Link>{" "}
              göz atabilirsiniz.
            </p>
          </div>
        </div>
      </section>

      {/* Fotoğraf Izgarası */}
      <section className="bg-white py-10 md:py-14">
        <div className="container-site">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 md:gap-6">
            {images.map((img, idx) => (
              <Reveal key={idx} delay={(idx % 6) * 35}>
                <div
                  onClick={() => setSelectedIndex(idx)}
                  className="group relative cursor-pointer overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100 aspect-[4/3]"
                >
                  <img
                    src={img}
                    alt={`Konya Parlak Mobilya Proje Fotoğrafı ${idx + 1}`}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="rounded-lg bg-white px-4 py-2 text-[12.5px] font-display font-semibold text-zinc-900">
                      Büyüt
                    </span>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Lightbox Modal with Left/Right Arrows */}
      {selectedIndex !== null && images[selectedIndex] && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/92 p-4"
          onClick={() => setSelectedIndex(null)}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedIndex((selectedIndex - 1 + images.length) % images.length);
            }}
            className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-20 size-11 rounded-full bg-white/15 text-white hover:bg-white/30 flex items-center justify-center transition cursor-pointer"
            aria-label="Önceki fotoğraf"
          >
            <ChevronLeft className="size-6" />
          </button>

          <div
            className="relative max-h-[88vh] max-w-[88vw] flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-full flex items-center justify-between text-white/80 text-[13px] mb-3 px-1">
              <span>
                {selectedIndex + 1} / {images.length}
              </span>
              <button
                type="button"
                onClick={() => setSelectedIndex(null)}
                className="rounded-lg bg-white/15 px-2.5 py-1.5 text-white hover:bg-white/30 transition cursor-pointer inline-flex items-center gap-1"
                aria-label="Kapat"
              >
                <X className="h-4 w-4" />
                <span className="text-[12px]">Kapat</span>
              </button>
            </div>
            <img
              src={images[selectedIndex]}
              alt={`Konya Parlak Mobilya Fotoğrafı ${selectedIndex + 1}`}
              className="max-h-[78vh] max-w-[85vw] rounded-xl object-contain"
            />
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedIndex((selectedIndex + 1) % images.length);
            }}
            className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-20 size-11 rounded-full bg-white/15 text-white hover:bg-white/30 flex items-center justify-center transition cursor-pointer"
            aria-label="Sonraki fotoğraf"
          >
            <ChevronRight className="size-6" />
          </button>
        </div>
      )}
    </SiteLayout>
  );
}
