import { Link } from "@tanstack/react-router";
import type { Service } from "@/data/site";

export function ServiceCard({ service }: { service: Service }) {
  return (
    <Link
      to="/projeler/$slug"
      params={{ slug: service.slug }}
      className="group relative block overflow-hidden rounded-xl aspect-[1.08/1] border border-zinc-200 cursor-pointer"
    >
      {/* Arka plan görseli */}
      {service.image ? (
        <img
          src={service.image}
          alt={service.title}
          width={400}
          height={388}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
          decoding="async"
        />
      ) : (
        <div className="w-full h-full bg-[#271d12]" />
      )}

      {/* Karartma Gradient'i */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />

      {/* Metin İçeriği */}
      <div className="absolute inset-x-0 bottom-0 p-5 md:p-6 flex flex-col justify-end">
        <h3 className="font-display text-[19px] md:text-[21px] font-bold text-white tracking-[-0.02em]">
          {service.title}
        </h3>
        <p className="mt-1.5 text-[13.5px] leading-[1.55] text-white/80 line-clamp-2">
          {service.description}
        </p>
      </div>
    </Link>
  );
}
