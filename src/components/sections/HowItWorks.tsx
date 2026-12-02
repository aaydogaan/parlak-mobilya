import { Reveal } from "@/components/motion/Reveal";
import { howItWorks } from "@/data/site";

type Props = {
  title?: string;
  showArrows?: boolean;
};

export function HowItWorks({ title = "Nasıl Çalışıyoruz?" }: Props) {
  return (
    <section className="bg-zinc-50/70 border-t border-zinc-100 py-16 md:py-24">
      <div className="container-site">
        <Reveal>
          <div className="max-w-[580px]">
            <span className="font-display text-[11.5px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
              Üretim Süreci
            </span>
            <h2 className="mt-2 font-display text-[30px] sm:text-[36px] md:text-[42px] font-bold tracking-[-0.03em] text-[#0d0100]">
              {title}
            </h2>
            <p className="mt-2.5 text-[15px] sm:text-[16px] leading-relaxed text-[#524e4e]">
              İlk keşif ve ölçüden atölye üretimine, anahtar teslim montaja kadar tüm süreci şeffaf ve planlı yönetiyoruz.
            </p>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-5 md:grid-cols-3 md:gap-6">
          {howItWorks.map((step, i) => (
            <Reveal key={step.title} delay={i * 70}>
              <article className="h-full rounded-xl border border-zinc-200 bg-white p-6 sm:p-7">
                <span className="font-display text-[13px] font-bold text-zinc-400 tracking-wider block mb-4">
                  0{i + 1}
                </span>
                <h3 className="font-display text-[19px] font-bold tracking-[-0.02em] text-ink">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-[14.5px] leading-relaxed text-muted">{step.body}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
