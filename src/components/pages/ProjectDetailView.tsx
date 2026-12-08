import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { QuoteForm } from "@/components/sections/QuoteForm";
import { Reveal } from "@/components/motion/Reveal";
import { site } from "@/data/site";
import { allProjectsList, type ProjectDetail } from "@/data/projects";
import { ArrowRight, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, MessageCircle, Phone, X } from "lucide-react";

export interface RelatedPost {
  slug: string;
  title: string;
}

interface Props {
  project: ProjectDetail;
  relatedPosts?: RelatedPost[];
}

export function ProjectDetailView({ project, relatedPosts = [] }: Props) {
  const [activeFaq, setActiveFaq] = useState<number | null>(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const sliderRef = useRef<HTMLDivElement>(null);

  // Karışık görsel sıralaması
  const shuffledGallery = useMemo(() => {
    const list = [...project.gallery];
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(
        (Math.abs(Math.sin(i * 127 + project.slug.length * 31)) % 1) * (i + 1)
      );
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }, [project.gallery, project.slug]);

  const otherProjects = useMemo(
    () => allProjectsList.filter((p) => p.slug !== project.slug).slice(0, 4),
    [project.slug],
  );

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIndex(null);
      else if (e.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % shuffledGallery.length,
        );
      } else if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + shuffledGallery.length) % shuffledGallery.length,
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex, shuffledGallery.length]);

  function scrollSlider(direction: "left" | "right") {
    const el = sliderRef.current;
    if (!el) return;
    const step = Math.max(280, Math.round(el.clientWidth * 0.75));
    el.scrollBy({ left: direction === "right" ? step : -step, behavior: "smooth" });
  }

  const serviceSchema = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: project.title,
    description: project.metaDesc,
    provider: {
      "@type": "LocalBusiness",
      name: "Parlak Mobilya ve Dekorasyon",
      telephone: "+905071721196",
      image: project.heroImage.startsWith("http") ? project.heroImage : `https://parlakmobilyadekorasyon.com${project.heroImage}`,
      address: {
        "@type": "PostalAddress",
        streetAddress: "Horozluhan Mah. Saraycık Sok. No:50",
        addressLocality: "Selçuklu",
        addressRegion: "Konya",
        addressCountry: "TR",
      },
    },
    areaServed: {
      "@type": "City",
      name: "Konya",
    },
    serviceType: project.category,
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Ana Sayfa",
        item: "https://parlakmobilyadekorasyon.com/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Projelerimiz",
        item: "https://parlakmobilyadekorasyon.com/projeler",
      },
      {
        "@type": "ListItem",
        position: 3,
        name: project.title,
        item: `https://parlakmobilyadekorasyon.com/projeler/${project.slug}`,
      },
    ],
  };

  const faqSchema =
    project.faqs && project.faqs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: project.faqs.map((faq) => ({
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: faq.answer,
            },
          })),
        }
      : null;

  return (
    <SiteLayout
      title={project.title}
      subtitle={project.metaDesc}
      eyebrow={`Konya Özel Ölçü İmalat — ${project.category}`}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(serviceSchema).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbSchema).replace(/</g, "\\u003c"),
        }}
      />
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(faqSchema).replace(/</g, "\\u003c"),
          }}
        />
      )}
      {/* Breadcrumb */}
      <section className="border-b border-zinc-200 bg-zinc-50 py-3.5">
        <div className="container-site text-[13px] text-zinc-500">
          <nav className="flex items-center gap-2 overflow-x-auto whitespace-nowrap">
            <Link to="/" className="hover:text-ink transition">Ana Sayfa</Link>
            <span>/</span>
            <Link to="/projeler" className="hover:text-ink transition">Projelerimiz</Link>
            <span>/</span>
            <span className="font-medium text-ink">{project.title}</span>
          </nav>
        </div>
      </section>

      {/* Hero Showcase & Specifications */}
      <section className="bg-white py-10 md:py-14">
        <div className="container-site">
          <div className="grid gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12 items-start">
            {/* Main Featured Photo (No floating pills over image) */}
            <Reveal>
              <div className="overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100">
                <img
                  src={project.heroImage}
                  alt={project.title}
                  className="aspect-[4/3] w-full object-cover"
                  loading="eager"
                />
                <div className="px-5 py-3.5 bg-white border-t border-zinc-200 flex items-center justify-between gap-3 text-[13px]">
                  <span className="font-display font-semibold text-ink">{project.category}</span>
                  <span className="text-zinc-500">Konya Özel İmalat · 1984&apos;ten Bugüne</span>
                </div>
              </div>
            </Reveal>

            {/* Specifications Card */}
            <Reveal delay={80}>
              <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-6 md:p-8">
                <span className="font-display text-[12.5px] font-semibold text-zinc-500 block">
                  Teknik Özellikler &amp; Standartlar
                </span>
                <h2 className="mt-1.5 text-[22px] font-display font-bold text-ink md:text-[26px]">
                  Üretim &amp; Malzeme Standartlarımız
                </h2>
                <p className="mt-2 text-[14px] text-subtle leading-relaxed">
                  Tüm ürünlerimizde kanserojen madde içermeyen E1 sertifikalı malzemeler ve dünya standardında menteşe/ray sistemleri kullanılmaktadır.
                </p>

                <div className="mt-5 divide-y divide-zinc-200 border-y border-zinc-200">
                  {Object.entries(project.specs).map(([key, val]) => (
                    <div key={key} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-[13.5px]">
                      <span className="font-medium text-zinc-600 flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-zinc-900 shrink-0" />
                        {key}
                      </span>
                      <span className="font-semibold text-ink text-left sm:text-right">{val}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-2.5">
                  <a
                    href={`tel:${site.phoneRaw}`}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0d0100] px-5 py-3 text-[14px] font-display font-semibold text-white hover:bg-zinc-800 transition"
                  >
                    <Phone className="h-4 w-4 text-white" />
                    <span>Hemen Fiyat Al: {site.phone}</span>
                  </a>
                  <a
                    href={site.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#128C7E] px-4 py-3 text-[14px] font-display font-medium text-white hover:brightness-110 transition"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Scrollable Rich Content Details & Quote Form */}
      <section className="bg-white py-10 md:py-16 border-t border-zinc-100">
        <div className="container-site grid items-start gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
          {/* Article & Details in clean scrollable box */}
          <div className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
            <div className="px-6 py-5 border-b border-zinc-200 bg-zinc-50 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-[22px] md:text-[26px] font-bold tracking-[-0.025em] text-ink">
                  {project.title} Hakkında Detaylar
                </h2>
                <p className="text-[12.5px] text-zinc-500 mt-0.5">
                  Malzeme, ölçü ve uygulama detayları için aşağı kaydırabilirsiniz
                </p>
              </div>
            </div>

            <div className="p-6 max-h-[460px] overflow-y-auto space-y-5 text-[15px] leading-[1.75] text-subtle">
              {project.paragraphs.slice(0, 8).map((p, i) => (
                <p key={i}>{p}</p>
              ))}

              {project.headings.length > 1 && (
                <div className="pt-4 border-t border-zinc-200 space-y-6">
                  {project.headings.slice(1, 4).map((h, idx) => (
                    <div key={h}>
                      <h3 className="font-display text-[18px] md:text-[20px] font-bold text-ink">
                        {h}
                      </h3>
                      <p className="mt-2 text-[14.5px] leading-relaxed text-subtle">
                        {project.paragraphs[8 + idx] ||
                          `Konya ve çevresinde ${h.toLowerCase()} uygulamalarında 40 yıllık tecrübemizle mekanınıza en uygun mimari tasarımı ve malzeme kalitesini bir araya getiriyoruz.`}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sticky Quote Form */}
          <div className="lg:sticky lg:top-28">
            <QuoteForm compact defaultService={project.slug} />
          </div>
        </div>
      </section>

      {/* Gerçek Proje Galerisi (Sağa-Sola Kaydırılabilir Slider) */}
      {shuffledGallery.length > 0 && (
        <section className="bg-zinc-50/70 py-14 md:py-16 border-t border-zinc-200">
          <div className="container-site">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="max-w-[680px]">
                <h2 className="font-display text-[28px] font-bold tracking-[-0.03em] text-ink md:text-[34px]">
                  Konya&apos;da Tamamlanan Gerçek Uygulamalarımız
                </h2>
                <p className="mt-2.5 text-[15px] text-subtle leading-relaxed">
                  Tüm görseller Konya Selçuklu, Meram ve Karatay&apos;da atölyemizde bizzat üretilip monte edilen gerçek projelerimize aittir.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => scrollSlider("left")}
                  aria-label="Önceki görseller"
                  className="size-10 rounded-lg border border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-100 flex items-center justify-center transition cursor-pointer"
                >
                  <ChevronLeft className="size-5" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollSlider("right")}
                  aria-label="Sonraki görseller"
                  className="size-10 rounded-lg border border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-100 flex items-center justify-center transition cursor-pointer"
                >
                  <ChevronRight className="size-5" />
                </button>
              </div>
            </div>

            <div
              ref={sliderRef}
              className="mt-7 flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-3"
              style={{ scrollbarWidth: "thin" }}
            >
              {shuffledGallery.map((img, idx) => (
                <div
                  key={idx}
                  onClick={() => setLightboxIndex(idx)}
                  className="group relative shrink-0 w-[78%] sm:w-[46%] md:w-[31%] lg:w-[24%] snap-start cursor-pointer overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100 aspect-[4/3]"
                >
                  <img
                    src={img}
                    alt={`${project.title} Konya uygulama ${idx + 1}`}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <span className="rounded-lg bg-white px-3.5 py-1.5 text-[12px] font-display font-semibold text-zinc-900">
                      Büyüt
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Lightbox Modal (Sağ/Sol Oklar + Klavye Desteği) */}
      {lightboxIndex !== null && shuffledGallery[lightboxIndex] && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/92 p-4"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIndex(
                (lightboxIndex - 1 + shuffledGallery.length) % shuffledGallery.length,
              );
            }}
            className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-20 size-11 rounded-full bg-white/15 text-white hover:bg-white/30 flex items-center justify-center transition cursor-pointer"
            aria-label="Önceki fotoğraf"
          >
            <ChevronLeft className="size-6" />
          </button>

          <div className="relative max-h-[88vh] max-w-[88vw] flex flex-col items-center" onClick={(e) => e.stopPropagation()}>
            <div className="w-full flex items-center justify-between text-white/80 text-[13px] mb-3 px-1">
              <span>{lightboxIndex + 1} / {shuffledGallery.length}</span>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                className="rounded-lg bg-white/15 px-2.5 py-1.5 text-white hover:bg-white/30 transition cursor-pointer inline-flex items-center gap-1"
                aria-label="Kapat"
              >
                <X className="h-4 w-4" />
                <span className="text-[12px]">Kapat</span>
              </button>
            </div>
            <img
              src={shuffledGallery[lightboxIndex]}
              alt={`${project.title} ${lightboxIndex + 1}`}
              className="max-h-[78vh] max-w-[85vw] rounded-xl object-contain"
            />
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIndex((lightboxIndex + 1) % shuffledGallery.length);
            }}
            className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-20 size-11 rounded-full bg-white/15 text-white hover:bg-white/30 flex items-center justify-center transition cursor-pointer"
            aria-label="Sonraki fotoğraf"
          >
            <ChevronRight className="size-6" />
          </button>
        </div>
      )}

      {/* FAQ Section */}
      {project.faqs.length > 0 && (
        <section className="bg-white py-14 md:py-16 border-t border-zinc-200">
          <div className="container-site max-w-[880px]">
            <div className="text-center">
              <span className="font-display text-[12.5px] font-semibold text-zinc-500">
                Merak Edilenler
              </span>
              <h2 className="mt-1.5 font-display text-[28px] font-bold tracking-[-0.03em] text-ink md:text-[34px]">
                Sıkça Sorulan Sorular
              </h2>
              <p className="mt-2.5 text-[15px] text-subtle">
                {project.title} hakkında müşterilerimizin en çok sorduğu sorular ve Ahmet Usta&apos;nın yanıtları
              </p>
            </div>

            <div className="mt-8 divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-zinc-50/70 p-5 md:p-7">
              {project.faqs.map((faq, i) => {
                const isOpen = activeFaq === i;
                return (
                  <div key={i} className="py-4 first:pt-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => setActiveFaq(isOpen ? null : i)}
                      className="flex w-full items-center justify-between text-left font-display text-[15.5px] sm:text-[16.5px] font-semibold text-[#0d0100] transition-colors hover:text-zinc-700 cursor-pointer gap-4"
                    >
                      <span>{faq.question}</span>
                      <div className="size-7 rounded-lg bg-white border border-zinc-200 flex items-center justify-center shrink-0">
                        <ChevronDown
                          className={`size-4 text-zinc-600 transition-transform duration-200 ${
                            isOpen ? "rotate-180 text-zinc-900" : ""
                          }`}
                        />
                      </div>
                    </button>
                    {isOpen && (
                      <p className="mt-3 text-[14.5px] leading-relaxed text-[#524e4e] pr-8">
                        {faq.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
      {/* İlgili rehberler (blog ↔ hizmet iç linklemesi) */}
      {relatedPosts.length > 0 && (
        <section className="bg-white py-12 md:py-14 border-t border-zinc-200">
          <div className="container-site">
            <h2 className="font-display text-[22px] md:text-[26px] font-bold tracking-[-0.02em] text-ink">
              {project.title} hakkında rehberler
            </h2>
            <ul className="mt-5 grid gap-3 md:grid-cols-3">
              {relatedPosts.map((rp) => (
                <li key={rp.slug}>
                  <Link
                    to="/blog/$slug"
                    params={{ slug: rp.slug }}
                    className="group flex h-full items-start justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50/60 p-4 hover:border-zinc-400 transition"
                  >
                    <span className="font-display text-[15px] font-semibold leading-snug text-ink group-hover:text-zinc-700">
                      {rp.title}
                    </span>
                    <ArrowRight className="mt-0.5 size-4 shrink-0 text-zinc-400 group-hover:text-ink" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      {/* Diğer Konya Özel İmalat Projelerimiz (İç Linkleme) */}
      {otherProjects.length > 0 && (
        <section className="bg-zinc-50 py-12 md:py-16 border-t border-zinc-200">
          <div className="container-site">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
              <div>
                <h2 className="font-display text-[24px] md:text-[28px] font-bold tracking-[-0.02em] text-ink">
                  Diğer Konya Özel İmalat Projelerimiz
                </h2>
                <p className="mt-1 text-[14px] text-subtle">
                  Atölyemizde ürettiğimiz diğer özel ölçü mobilya ve dekorasyon çözümlerimizi inceleyin.
                </p>
              </div>
              <Link
                to="/projeler"
                className="inline-flex items-center gap-1.5 font-display text-[13.5px] font-semibold text-ink hover:text-zinc-600 transition shrink-0"
              >
                <span>Tüm Projeler</span>
                <ArrowRight className="size-4" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {otherProjects.map((op) => (
                <Link
                  key={op.slug}
                  to="/projeler/$slug"
                  params={{ slug: op.slug }}
                  className="group rounded-xl border border-zinc-200 bg-white overflow-hidden hover:border-zinc-400 transition"
                >
                  <div className="aspect-[16/10] bg-zinc-100 overflow-hidden border-b border-zinc-100">
                    <img
                      src={op.heroImage}
                      alt={op.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-4">
                    <span className="text-[11.5px] font-medium text-zinc-500 block">{op.category}</span>
                    <h3 className="mt-1 font-display text-[15px] font-bold text-ink line-clamp-1 group-hover:text-zinc-700">
                      {op.title}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </SiteLayout>
  );
}
