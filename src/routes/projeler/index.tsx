import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { Reveal } from "@/components/motion/Reveal";
import { getProjelerServerFn } from "@/lib/server/projeler";
import { ArrowRight } from "lucide-react";
import { breadcrumbJsonLd, jsonLdScript } from "@/lib/seo";

export const Route = createFileRoute("/projeler/")({
  loader: async () => {
    const projects = await getProjelerServerFn();
    return { projects };
  },
  component: ProjectsIndexPage,
  head: () => ({
    meta: [
      { title: "Konya Mobilya Projeleri ve Uygulamalar | Parlak Mobilya" },
      {
        name: "description",
        content:
          "Konya mobilya projeleri: Özel ölçü mutfak dolabı, gardırop, vestiyer, TV ünitesi ve komple ev yenileme uygulamalarımızı inceleyin. Gerçek usta işçiliği.",
      },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Konya Mobilya Projeleri ve Uygulamalar | Parlak Mobilya" },
      {
        property: "og:description",
        content:
          "Konya'da tamamladığımız özel ölçü mutfak dolabı, gardırop, vestiyer ve anahtar teslim daire mobilyası projeleri.",
      },
      { property: "og:image", content: "https://parlakmobilyadekorasyon.com/og.jpg" },
      { property: "og:url", content: "https://parlakmobilyadekorasyon.com/projeler" },
    ],
    scripts: [
      jsonLdScript(
        breadcrumbJsonLd([
          { name: "Ana Sayfa", path: "/" },
          { name: "Projeler", path: "/projeler" },
        ]),
      ),
    ],
    links: [
      { rel: "canonical", href: "https://parlakmobilyadekorasyon.com/projeler" },
    ],
  }),
});

function ProjectsIndexPage() {
  const { projects } = Route.useLoaderData();
  const [selectedCategory, setSelectedCategory] = useState("all");

  const categories = [
    { id: "all", label: "Tüm Projeler" },
    { id: "Mutfak Dolapları", label: "Mutfak Dolapları" },
    { id: "Yatak Odası & Gardırop", label: "Gardırop Modelleri" },
    { id: "Antre & Vestiyer", label: "Vestiyer Modelleri" },
    { id: "Salon & Yaşam Alanı", label: "TV Üniteleri" },
    { id: "Genç & Çocuk Odası", label: "Çocuk Odası" },
    { id: "Anahtar Teslim Yenileme", label: "Komple Ev Yenileme" },
  ];

  const filteredProjects =
    selectedCategory === "all"
      ? projects
      : projects.filter((p) => p.category === selectedCategory);

  return (
    <SiteLayout
      title="Tamamlanan Projelerimiz"
      subtitle="Konya genelinde 40 yılı aşkın süredir hayata geçirdiğimiz özel ölçü mutfak, gardırop, vestiyer ve komple dekorasyon projelerinden seçkiler."
      eyebrow="1984'ten Bugüne Konya'da Zanaat"
    >
      <section className="bg-white py-12 md:py-16">
        <div className="container-site">
          {/* Kategori Filtre */}
          <div className="flex flex-wrap items-center justify-center gap-2 pb-10">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`rounded-lg px-4 py-2 text-[13.5px] font-display font-semibold transition cursor-pointer ${
                  selectedCategory === cat.id
                    ? "bg-[#0d0100] text-white"
                    : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 hover:text-zinc-900"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Proje Kartları (2'li Mimari Portfolyo Dizilimi) */}
          <div className="grid gap-7 md:grid-cols-2 lg:gap-8">
            {filteredProjects.map((project, idx) => (
              <Reveal key={project.slug} delay={idx * 45}>
                <Link
                  to="/projeler/$slug"
                  params={{ slug: project.slug }}
                  className="group flex h-full flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white transition-colors hover:border-zinc-400 cursor-pointer"
                >
                  {/* Görsel (Üzerinde yüzen rozet yok) */}
                  <div className="aspect-[16/10] overflow-hidden bg-zinc-100 border-b border-zinc-100">
                    <img
                      src={project.heroImage}
                      alt={project.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  </div>

                  {/* İçerik */}
                  <div className="flex flex-1 flex-col p-6 sm:p-7">
                    <span className="font-display text-[12px] font-semibold text-zinc-500 tracking-wide">
                      {project.category}
                    </span>

                    <div className="mt-2 flex items-start justify-between gap-4">
                      <h3 className="font-display text-[20px] sm:text-[22px] font-bold text-[#0d0100] group-hover:text-zinc-700 transition-colors leading-snug">
                        {project.title}
                      </h3>
                      <ArrowRight className="mt-1.5 size-4 text-zinc-400 shrink-0 group-hover:text-zinc-900 group-hover:translate-x-1 transition-all" />
                    </div>

                    <p className="mt-2.5 text-[14px] leading-relaxed text-[#524e4e] line-clamp-2">
                      {project.metaDesc}
                    </p>

                    <div className="mt-auto pt-5 border-t border-zinc-100 flex items-center justify-between text-[13px] font-display font-semibold text-[#0d0100]">
                      <span>Projeyi &amp; Galeriyi İncele</span>
                      <span className="text-zinc-400 font-normal">
                        {project.gallery?.length || 1} Fotoğraf
                      </span>
                    </div>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
