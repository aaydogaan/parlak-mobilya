import { Reveal } from "@/components/motion/Reveal";
import { homeFaqs } from "@/data/homeFaqs";


export function HomeFaq() {
  return (
    <section className="bg-white py-16 md:py-24 border-t border-zinc-100">
      <div className="container-site">
        <div className="max-w-[820px]">
          <Reveal>
            <h2 className="font-display text-[30px] sm:text-[36px] md:text-[42px] font-bold tracking-[-0.03em] text-[#0d0100]">
              Konya mobilya hakkında sık sorulanlar
            </h2>
          </Reveal>
          <div className="mt-8 divide-y divide-zinc-200 border-y border-zinc-200">
            {homeFaqs.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-4 font-display text-[16.5px] font-semibold text-[#0d0100]">
                  <h3 className="text-[16.5px] font-semibold">{f.q}</h3>
                  <span className="mt-0.5 shrink-0 text-zinc-400 transition group-open:rotate-45 text-[22px] leading-none">+</span>
                </summary>
                <p className="mt-3 text-[14.5px] leading-relaxed text-[#524e4e]">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
