import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { Reveal } from "@/components/motion/Reveal";
import { X } from "lucide-react";
import { getGaleriImagesServerFn } from "@/lib/server/galeri";


export const Route = createFileRoute("/galeri")({
  loader: async () => {
    const images = await getGaleriImagesServerFn();
    return { images };
  },
  component: GaleriPage,
  head: () => ({
    meta: [
      { title: "Konya Mobilya Fotoğraf Galerisi | Atölye ve İmalat - Parlak Mobilya" },
      {
        name: "description",
        content:
          "Konya'da üretilen gerçek mutfak dolabı, gardırop, vestiyer ve ahşap mobilya imalat fotoğraflarını inceleyin. 40 yıllık zanaat uygulamaları.",
      },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Konya Mobilya Fotoğraf Galerisi | Atölye ve İmalat - Parlak Mobilya" },
      {
        property: "og:description",
        content:
          "Konya'da üretilen gerçek mutfak dolabı, gardırop, vestiyer ve ahşap mobilya imalat fotoğrafları.",
      },
      { property: "og:image", content: "https://parlakmobilyadekorasyon.com/og.jpg" },
      { property: "og:url", content: "https://parlakmobilyadekorasyon.com/galeri" },
    ],
    links: [
      { rel: "canonical", href: "https://parlakmobilyadekorasyon.com/galeri" },
    ],
  }),
});

function GaleriPage() {
  const { images } = Route.useLoaderData();
  const [selectedImg, setSelectedImg] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedImg) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedImg(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedImg]);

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
              <video
                src="/videos/konya_parlak_mobilya_dekorasyon.mp4"
                loop
                muted
                playsInline
                autoPlay
                preload="none"
                poster="/images/DSCF4566-2-scaled.webp"
                disablePictureInPicture
                disableRemotePlayback
                className="h-full w-full object-cover pointer-events-none"
              >
                <track kind="captions" src="data:text/vtt,WEBVTT" label="Türkçe" default />
              </video>
            </div>
            <div className="p-5 sm:p-7 border-t border-white/10 text-white">
              <h2 className="font-display text-[20px] md:text-[24px] font-bold">
                Parlak Mobilya &amp; Dekorasyon Atölye ve Üretim Hikayesi
              </h2>
              <p className="mt-1.5 text-[14px] text-white/75 leading-relaxed max-w-[720px]">
                Konya Horozluhan Mahallesi&apos;ndeki atölyemizde ahşabın ham halinden son montaj anına kadar her detayda titizlikle çalışıyoruz.
              </p>
            </div>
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
                  onClick={() => setSelectedImg(img)}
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

      {/* Lightbox Modal */}
      {selectedImg && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setSelectedImg(null)}
        >
          <div className="relative max-h-[90vh] max-w-[90vw]" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setSelectedImg(null)}
              className="absolute -top-12 right-0 rounded-full bg-white/20 p-2 text-white hover:bg-white/40 transition cursor-pointer"
              aria-label="Kapat"
            >
              <X className="h-6 w-6" />
            </button>
            <img
              src={selectedImg}
              alt="Konya Parlak Mobilya Fotoğrafı"
              className="max-h-[85vh] max-w-[85vw] rounded-xl object-contain shadow-2xl"
            />
          </div>
        </div>
      )}
    </SiteLayout>
  );
}
