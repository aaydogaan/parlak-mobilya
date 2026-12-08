import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { Reveal } from "@/components/motion/Reveal";
import { getBlogPostsServerFn } from "@/lib/server/blog";
import { ArrowRight, Calendar, Clock } from "lucide-react";
import { breadcrumbJsonLd, jsonLdScript } from "@/lib/seo";

export const Route = createFileRoute("/blog/")({
  loader: async () => {
    const posts = await getBlogPostsServerFn({ data: { includeDrafts: false } });
    return { posts };
  },
  component: BlogIndexPage,
  head: () => ({
    meta: [
      { title: "Konya Mobilya ve Mutfak Dolabı Rehberi | Parlak Mobilya" },
      {
        name: "description",
        content:
          "Konya mobilya, mutfak dolabı fiyatları, gardırop ve dekorasyon rehberleri. 40 yıllık zanaat tecrübesiyle Ahmet Usta'dan uzman tavsiyeleri.",
      },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Konya Mobilya ve Mutfak Dolabı Rehberi | Parlak Mobilya" },
      {
        property: "og:description",
        content:
          "Konya mobilya, mutfak dolabı fiyatları, gardırop ve dekorasyon rehberleri.",
      },
      { property: "og:image", content: "https://parlakmobilyadekorasyon.com/og.jpg" },
      { property: "og:url", content: "https://parlakmobilyadekorasyon.com/blog" },
    ],
    scripts: [
      jsonLdScript(
        breadcrumbJsonLd([
          { name: "Ana Sayfa", path: "/" },
          { name: "Blog", path: "/blog" },
        ]),
      ),
    ],
    links: [
      { rel: "canonical", href: "https://parlakmobilyadekorasyon.com/blog" },
    ],
  }),
});

function BlogIndexPage() {
  const { posts } = Route.useLoaderData();
  const [selectedCategory, setSelectedCategory] = useState("all");
  const categories = Array.from(new Set(posts.map((p) => p.category).filter(Boolean)));
  const visiblePosts =
    selectedCategory === "all" ? posts : posts.filter((p) => p.category === selectedCategory);

  return (
    <SiteLayout
      title="Blog ve Dekorasyon Rehberi"
      subtitle="Özel ölçü mobilya yaptırmadan önce bilmeniz gerekenler, malzeme seçimleri, trendler ve atölyemizden haberler."
      eyebrow="Uzman Rehberleri & İpuçları"
    >
      <section className="bg-white py-12 md:py-16">
        <div className="container-site max-w-[1140px]">
          {categories.length > 1 && (
            <div className="flex flex-wrap items-center justify-center gap-2 pb-10">
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className={`rounded-lg px-4 py-2 text-[13.5px] font-display font-semibold transition cursor-pointer ${
                  selectedCategory === "all"
                    ? "bg-[#0d0100] text-white"
                    : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                }`}
              >
                Tümü ({posts.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-lg px-4 py-2 text-[13.5px] font-display font-semibold transition cursor-pointer ${
                    selectedCategory === cat
                      ? "bg-[#0d0100] text-white"
                      : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          <div className="grid gap-7 md:grid-cols-2">
            {visiblePosts.map((post, idx) => (
              <Reveal key={post.slug} delay={idx * 50}>
                <Link
                  to="/blog/$slug"
                  params={{ slug: post.slug }}
                  className="group flex h-full flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white transition-colors hover:border-zinc-400 cursor-pointer"
                >
                  {/* Görsel Alanı (Üzerinde yüzen rozet yok) */}
                  <div className="aspect-[16/10] overflow-hidden bg-zinc-100 border-b border-zinc-100">
                    <img
                      src={post.image}
                      alt={post.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  </div>

                  {/* İçerik Alanı */}
                  <div className="flex flex-1 flex-col p-6 sm:p-7">
                    <div className="flex flex-wrap items-center gap-2.5 text-[12px] text-zinc-500">
                      <span className="font-semibold uppercase tracking-wider text-zinc-900">
                        {post.category}
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {post.date}
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {post.readTime}
                      </span>
                    </div>

                    <h2 className="mt-3 font-display text-[20px] sm:text-[22px] font-bold leading-[1.3] tracking-[-0.02em] text-[#0d0100] group-hover:text-zinc-700 transition-colors line-clamp-2">
                      {post.title}
                    </h2>

                    <p className="mt-2.5 text-[14px] leading-relaxed text-[#524e4e] line-clamp-3">
                      {post.metaDesc}
                    </p>

                    <div className="mt-auto pt-5 border-t border-zinc-100 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-display text-[13.5px] font-semibold text-[#0d0100]">
                        <span>Yazıyı Oku</span>
                        <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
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
