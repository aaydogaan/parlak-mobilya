import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { ServiceCard } from "@/components/cards/ServiceCard";
import { featuredServices } from "@/data/site";
import { withServiceCovers, type ServiceCovers } from "@/lib/serviceCovers";

export function HomeServices({ covers }: { covers?: ServiceCovers }) {
  const list = withServiceCovers(featuredServices, covers);
  return (
    <section className="bg-white py-16 md:py-24">
      <div className="container-site">
        <Reveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-[600px]">
              <h2 className="font-display text-[30px] sm:text-[36px] md:text-[42px] font-bold tracking-[-0.03em] text-[#0d0100]">
                Konya Mobilya ve Özel İmalat Hizmetlerimiz
              </h2>
              <p className="mt-2.5 text-[15px] sm:text-[16px] leading-relaxed text-[#524e4e]">
                Konya&apos;da 40 yıllık usta tecrübemizle mutfak dolabı, gardırop, vestiyer ve anahtar teslim ev dekorasyonu çözümleri üretiyoruz.
              </p>
            </div>
            <Link
              to="/hizmetler"
              className="inline-flex items-center gap-1.5 font-display text-[14px] font-semibold text-[#0d0100] hover:text-zinc-600 transition shrink-0"
            >
              <span>Tüm Hizmetler</span>
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </Reveal>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((s, i) => (
            <Reveal key={s.slug} delay={i * 50}>
              <ServiceCard service={s} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
