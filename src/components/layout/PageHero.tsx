import { cn } from "@/lib/utils";

type Props = {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  className?: string;
};

export function PageHero({ title, subtitle, eyebrow, className }: Props) {
  return (
    <div className={cn("bg-[#161210] border-b border-white/10 px-5 pb-14 pt-8 text-center md:pb-16 md:pt-10", className)}>
      <div className="mx-auto max-w-[820px]">
        {eyebrow ? (
          <p className="mb-3 font-display text-[13px] font-semibold tracking-[0.04em] text-[#fcbe54]">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="font-display text-[34px] sm:text-[44px] md:text-[52px] font-bold leading-[1.12] tracking-[-0.03em] text-white">
          {title}
        </h1>
        {subtitle ? (
          <p className="mx-auto mt-4 max-w-[580px] text-[15px] sm:text-[16px] leading-relaxed text-white/75">
            {subtitle}
          </p>
        ) : null}
      </div>
    </div>
  );
}
