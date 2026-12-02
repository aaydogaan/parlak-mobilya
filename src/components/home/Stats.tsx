const stats = [
  { value: "40+", label: "Yıllık Köklü Tecrübe" },
  { value: "5.000+", label: "Tamamlanan Özel Proje" },
  { value: "%100", label: "Müşteri Memnuniyeti" },
];

export function Stats() {
  return (
    <section className="bg-white py-12 md:py-16 border-t border-zinc-100">
      <div className="container-site">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 lg:gap-16">
          <div className="max-w-[380px]">
            <h2 className="font-display text-[28px] sm:text-[34px] md:text-[38px] font-bold leading-[1.15] tracking-[-0.03em] text-[#0d0100]">
              Rakamlarla 40 Yıllık Güven ve Zanaat
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-4 sm:gap-5 w-full lg:w-auto flex-1">
            {stats.map((s) => (
              <div
                key={s.label}
                className="bg-zinc-50 rounded-xl p-4 sm:p-6 flex flex-col justify-between border border-zinc-200"
              >
                <span className="font-display text-[26px] sm:text-[38px] font-bold leading-none tracking-[-0.03em] text-[#0d0100]">
                  {s.value}
                </span>
                <p className="mt-3 text-[12.5px] sm:text-[14px] font-medium text-[#524e4e]">
                  {s.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
