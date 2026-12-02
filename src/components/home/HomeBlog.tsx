import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { BlogCard } from "@/components/cards/BlogCard";
import { featuredBlogs } from "@/data/site";
import type { BlogPostItem } from "@/data/posts";

export function HomeBlog({ posts }: { posts?: BlogPostItem[] }) {
  const displayPosts = posts && posts.length > 0 ? posts : featuredBlogs;

  return (
    <section className="bg-white py-16 md:py-24 border-t border-zinc-100">
      <div className="container-site">
        <Reveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-[560px]">
              <span className="font-display text-[11.5px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
                Rehber &amp; Yazılar
              </span>
              <h2 className="mt-2 font-display text-[30px] sm:text-[36px] md:text-[42px] font-bold tracking-[-0.03em] text-[#0d0100]">
                Blog &amp; Dekorasyon Notları
              </h2>
              <p className="mt-2.5 text-[15px] sm:text-[16px] leading-relaxed text-[#524e4e]">
                Mobilya seçimi, doğru ölçü alma ve modern ev dekorasyonu hakkında pratik ipuçları.
              </p>
            </div>
            <Link
              to="/blog"
              className="inline-flex items-center gap-1.5 font-display text-[14px] font-semibold text-[#0d0100] hover:text-zinc-600 transition shrink-0"
            >
              <span>Tüm Yazılar</span>
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </Reveal>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {displayPosts.map((p, i) => (
            <Reveal key={p.slug} delay={i * 60}>
              <BlogCard post={p} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
