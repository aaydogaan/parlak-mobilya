import { ShieldCheck, Ruler, Sparkles } from "lucide-react";

const items = [
  {
    icon: ShieldCheck,
    title: "Garantili Usta İşçiliği",
    body: "40 yılı aşkın tecrübe, milimetrik montaj hassasiyeti ve birinci sınıf malzeme kalitesi.",
  },
  {
    icon: Ruler,
    title: "Mekana Özel Ölçü",
    body: "Standart kalıplar değil; mekanınızın mimari ölçüsüne ve kullanım alışkanlıklarınıza özel üretim.",
  },
  {
    icon: Sparkles,
    title: "Kişiye Özel Tasarım",
    body: "Mutfak, gardırop, vestiyer ve yaşam alanlarınız için renk, kapak ve mekanizma özgürlüğü.",
  },
];

export function FeatureRow() {
  return (
    <section className="bg-white pt-12 md:pt-16 pb-6 border-b border-zinc-100">
      <div className="container-site">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-0 items-start">
          {items.map((item, i) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className={`flex items-start gap-4 py-4 ${
                  i !== 0 ? "md:border-l md:border-zinc-200 md:pl-8 lg:pl-10" : ""
                } ${i !== items.length - 1 ? "md:pr-8 lg:pr-10" : ""}`}
              >
                <div className="shrink-0 size-10 rounded-lg bg-zinc-100 border border-zinc-200 flex items-center justify-center text-[#0d0100]">
                  <Icon className="size-5" strokeWidth={1.8} />
                </div>
                <div className="flex flex-col gap-1">
                  <h2 className="font-display text-[17px] md:text-[18px] font-bold tracking-[-0.02em] text-[#0d0100]">
                    {item.title}
                  </h2>
                  <p className="text-[13.5px] md:text-[14.5px] leading-[1.6] text-[#524e4e] max-w-[320px]">
                    {item.body}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
