import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import type { BlogPost } from "@/data/site";
import type { BlogPostItem } from "@/data/posts";

export function BlogCard({ post }: { post: BlogPost | BlogPostItem }) {
  const category = "category" in post ? post.category : "Rehber";
  const date = "date" in post ? post.date : undefined;
  const excerpt = "metaDesc" in post ? post.metaDesc : undefined;

  return (
    <Link
      to="/blog/$slug"
      params={{ slug: post.slug }}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white transition-colors hover:border-zinc-400 cursor-pointer"
    >
      {/* Üst Görsel (Temiz, üzerinde yüzen kutu yok) */}
      <div className="aspect-[16/10] w-full overflow-hidden bg-zinc-100 border-b border-zinc-100">
        {post.image ? (
          <img
            src={post.image}
            alt={post.title}
            width={480}
            height={300}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
            decoding="async"
          />
        ) : null}
      </div>

      {/* Alt Editoryal İçerik */}
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-center gap-2 text-[11.5px] font-medium text-zinc-500 uppercase tracking-wider">
          <span className="text-zinc-800 font-semibold">{category}</span>
          {date && (
            <>
              <span>·</span>
              <span className="normal-case tracking-normal">{date}</span>
            </>
          )}
        </div>

        <h3 className="mt-2.5 font-display text-[17px] sm:text-[18px] font-bold leading-snug tracking-[-0.02em] text-[#0d0100] line-clamp-2 group-hover:text-zinc-700 transition-colors">
          {post.title}
        </h3>

        {excerpt && (
          <p className="mt-2 text-[13.5px] leading-relaxed text-[#524e4e] line-clamp-2">
            {excerpt}
          </p>
        )}

        <span className="mt-auto pt-4 inline-flex items-center gap-1.5 font-display text-[13px] font-semibold text-[#0d0100]">
          <span>Devamını Oku</span>
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
        </span>
      </div>
    </Link>
  );
}
