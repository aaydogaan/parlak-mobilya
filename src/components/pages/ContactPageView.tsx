import { useState, type FormEvent } from "react";
import {
  Mail,
  MapPin,
  Phone,
  MessageCircle,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { Reveal } from "@/components/motion/Reveal";
import { services, site } from "@/data/site";
import { submitTalepServerFn } from "@/lib/server/talepler";
import { useAdminStore } from "@/lib/admin/adminStore";

export function ContactPageView() {
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [startedAt] = useState(() => Date.now());
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const addTalep = useAdminStore((s) => s.addTalep);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    setErrorMessage(null);

    const fd = new FormData(formEl);
    const name = ((fd.get("name") as string) ?? "").trim();
    const phone = ((fd.get("phone") as string) ?? "").trim();
    const email = ((fd.get("email") as string) ?? "").trim();
    const district = ((fd.get("district") as string) ?? "").trim() || "Konya / Selçuklu";
    const serviceSlug = fd.get("service") as string;
    const message = ((fd.get("message") as string) ?? "").trim();

    if (name.length < 2 || phone.length < 8) {
      setErrorMessage("Lütfen adınızı (en az 2 karakter) ve geçerli telefon numaranızı girin.");
      return;
    }

    setLoading(true);
    const matchedService = services.find((s) => s.slug === serviceSlug);
    const category = matchedService?.title || "Özel Mobilya Keşif Talebi";

    try {
      await submitTalepServerFn({
        data: {
          website: ((fd.get("website") as string) ?? "").trim() || undefined,
          elapsedMs: Date.now() - startedAt,
          name,
          phone,
          email: email || undefined,
          district,
          category,
          message: message || `${name} iletişim sayfasından keşif ve bilgi talebinde bulundu.`,
        },
      });

      // Local store'a da senkronize et
      addTalep({
        name,
        phone,
        email: email || undefined,
        district,
        category,
        message: message || `${name} iletişim sayfasından keşif ve bilgi talebinde bulundu.`,
      });

      formEl.reset();
      setSent(true);
    } catch (err: any) {
      console.error("İletişim formu gönderim hatası:", err);
      setErrorMessage(
        err?.message ||
          "Mesajınız iletilirken bir hata oluştu. Lütfen tekrar deneyiniz veya doğrudan bizi arayınız.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <SiteLayout
      title="Bize Ulaşın"
      subtitle="Hayalinizdeki yaşam alanını birlikte tasarlamak ve Ahmet Usta'nın 40 yıllık tecrübesiyle tanışmak için sizi Konya Selçuklu'daki atölyemize bekliyoruz."
    >
      <section className="bg-white py-16 md:py-20">
        <div className="container-site grid items-start gap-10 lg:grid-cols-[1fr_1fr] lg:gap-14">
          {/* Sol Taraf: Modern, Minimalist & Şık Mimari İletişim Bilgileri */}
          <Reveal>
            <div className="flex flex-col gap-6">
              <div>
                <h2 className="font-display text-[26px] sm:text-[32px] font-bold text-ink tracking-[-0.025em]">
                  Konya&apos;daki Atölyemize Bekleriz
                </h2>
                <p className="mt-2.5 text-[15px] text-muted leading-relaxed">
                  Tasarım aşamasından ahşabın işlenişine kadar tüm süreci atölyemizde yerinde
                  görebilir, mekana özel projeniz için Ahmet Usta ile yüz yüze görüşebilirsiniz.
                </p>
              </div>

              {/* Minimalist İletişim Listesi */}
              <div className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 sm:p-6 divide-y divide-zinc-200 w-full max-w-full overflow-hidden">
                {/* 1. Atölye & Adres */}
                <a
                  href={site.addressHref}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center sm:items-start justify-between gap-3 pb-4 pt-1 transition-colors min-w-0 w-full"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="size-9 rounded-xl bg-white border border-black/8 flex items-center justify-center text-ink shrink-0 group-hover:border-black/30 transition-colors shadow-xs mt-0.5">
                      <MapPin className="size-4.5 text-ink" strokeWidth={2} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted/80 block">
                        Atölye &amp; Üretim Merkezi
                      </span>
                      <p className="mt-1 font-display text-[14.5px] sm:text-[15px] font-medium text-ink leading-snug break-words">
                        {site.addressLines[0]}
                      </p>
                      <p className="text-[13px] sm:text-[13.5px] text-muted font-light">
                        {site.addressLines[1]}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-[13px] font-medium text-ink shrink-0 opacity-80 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all pl-2">
                    <span className="hidden sm:inline">Harita</span>
                    <ArrowUpRight className="size-4" />
                  </div>
                </a>

                {/* 2. Telefon & Danışma */}
                <a
                  href={`tel:${site.phoneRaw}`}
                  className="group flex items-center sm:items-start justify-between gap-3 py-4 transition-colors min-w-0 w-full"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="size-9 rounded-xl bg-white border border-black/8 flex items-center justify-center text-ink shrink-0 group-hover:border-black/30 transition-colors shadow-xs mt-0.5">
                      <Phone className="size-4.5 text-ink" strokeWidth={2} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted/80 block">
                        Telefon &amp; Danışma Hattı
                      </span>
                      <p className="mt-1 font-display text-[15px] sm:text-[16px] font-semibold text-ink tracking-tight">
                        {site.phone}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[12px] sm:text-[12.5px] text-muted font-light">
                        <Clock className="size-3 text-muted/70 shrink-0" />
                        <span>Pazartesi – Cumartesi: 08:00 – 18:00, Pazar: Kapalı</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-[13px] font-medium text-ink shrink-0 opacity-80 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all pl-2">
                    <span className="hidden sm:inline">Hemen Ara</span>
                    <ArrowUpRight className="size-4" />
                  </div>
                </a>

                {/* 3. WhatsApp Hattı */}
                <a
                  href={site.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center sm:items-start justify-between gap-3 py-4 transition-colors min-w-0 w-full"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="size-9 rounded-xl bg-white border border-black/8 flex items-center justify-center text-[#25D366] shrink-0 group-hover:border-[#25D366]/60 transition-colors shadow-xs mt-0.5">
                      <MessageCircle className="size-4.5 text-[#25D366]" strokeWidth={2} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted/80 block">
                        WhatsApp Hızlı İletişim
                      </span>
                      <p className="mt-1 font-display text-[14.5px] sm:text-[15.5px] font-medium text-ink">
                        Ölçü &amp; Fotoğraf Paylaşımı
                      </p>
                      <p className="text-[12.5px] sm:text-[13px] text-muted font-light leading-snug">
                        Mekanınızın görselini göndererek ön fiyat alabilirsiniz
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-[13px] font-medium text-[#25D366] shrink-0 opacity-80 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all pl-2">
                    <span className="hidden sm:inline">Mesaj Yaz</span>
                    <ArrowUpRight className="size-4" />
                  </div>
                </a>

                {/* 4. E-posta */}
                <a
                  href={`mailto:${site.email}`}
                  className="group flex items-center sm:items-start justify-between gap-3 pt-4 pb-1 transition-colors min-w-0 w-full"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="size-9 rounded-xl bg-white border border-black/8 flex items-center justify-center text-ink shrink-0 group-hover:border-black/30 transition-colors shadow-xs mt-0.5">
                      <Mail className="size-4.5 text-ink" strokeWidth={2} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted/80 block">
                        Kurumsal &amp; Teklif
                      </span>
                      <p className="mt-1 font-display text-[14px] sm:text-[15px] font-medium text-ink break-all">
                        {site.email}
                      </p>
                      <p className="text-[12.5px] sm:text-[13px] text-muted font-light">
                        Mimari proje dosyalarınız için
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-[13px] font-medium text-ink shrink-0 opacity-80 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all pl-2">
                    <span className="hidden sm:inline">E-posta Gönder</span>
                    <ArrowUpRight className="size-4" />
                  </div>
                </a>
              </div>
            </div>
          </Reveal>

          {/* Sağ Taraf: İletişim ve Teklif Formu */}
          <Reveal delay={80}>
            <div className="rounded-xl bg-[#161210] border border-zinc-800 p-6 text-white md:p-8">
              <h3 className="font-display text-[24px] sm:text-[26px] font-bold leading-tight">
                Mesaj Bırakın, Biz Sizi Arayalım
              </h3>
              <p className="mt-2 text-[14.5px] text-white/75 leading-relaxed">
                Mobilya ihtiyacınızı kısaca belirtin, Ahmet Usta projeniz için en uygun çözümü
                sunsun.
              </p>

              <form onSubmit={onSubmit} className="relative mt-7 space-y-4">
                {/* Bot tuzağı: insanlar görmez, botlar doldurur */}
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="absolute -left-[9999px] h-px w-px opacity-0"
                />
                {sent && (
                  <div className="rounded-xl bg-emerald-500/20 border border-emerald-500/30 p-4 text-[14.5px] text-emerald-100 flex items-center gap-2.5 animate-in fade-in duration-200">
                    <CheckCircle2 className="size-5 text-emerald-400 shrink-0" />
                    <span className="font-medium text-white">Mesajınız başarıyla iletildi.</span>
                  </div>
                )}

                {errorMessage && (
                  <div className="rounded-xl bg-red-500/20 border border-red-500/30 p-3.5 text-[13.5px] text-red-100 flex items-start gap-2.5">
                    <AlertCircle className="size-4.5 text-red-300 shrink-0 mt-0.5" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <label className="block">
                  <span className="mb-2 block text-[13.5px] text-white/90">Adınız Soyadınız *</span>
                  <input
                    required
                    name="name"
                    placeholder="Örn: Mehmet Yılmaz"
                    className="c-field"
                    autoComplete="name"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <label className="block">
                    <span className="mb-2 block text-[13.5px] text-white/90">
                      Telefon Numaranız *
                    </span>
                    <input
                      required
                      type="tel"
                      name="phone"
                      placeholder="05XX XXX XX XX"
                      className="c-field"
                      autoComplete="tel"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-[13.5px] text-white/90">Konya / İlçe</span>
                    <select name="district" className="c-field" defaultValue="Selçuklu">
                      <option value="Selçuklu">Selçuklu</option>
                      <option value="Meram">Meram</option>
                      <option value="Karatay">Karatay</option>
                      <option value="Diğer Konya İlçesi">Diğer Konya İlçesi</option>
                      <option value="Konya Dışı">Konya Dışı</option>
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <label className="block">
                    <span className="mb-2 block text-[13.5px] text-white/90">
                      İlgilendiğiniz Hizmet *
                    </span>
                    <select required name="service" className="c-field" defaultValue="">
                      <option value="" disabled>
                        Lütfen bir hizmet seçiniz
                      </option>
                      {services.map((s) => (
                        <option key={s.slug} value={s.slug}>
                          {s.title}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-2 block text-[13.5px] text-white/90">
                      E-Posta (Opsiyonel)
                    </span>
                    <input
                      type="email"
                      name="email"
                      placeholder="ornek@email.com"
                      className="c-field"
                      autoComplete="email"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="mb-2 block text-[13.5px] text-white/90">
                    Mesajınız / Notunuz (Opsiyonel)
                  </span>
                  <textarea
                    rows={3}
                    name="message"
                    placeholder="Mekanınızın yaklaşık ölçüleri veya istediğiniz model detayları..."
                    className="c-field resize-none"
                  />
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-2 w-full justify-center inline-flex items-center gap-2 rounded-lg bg-white px-6 py-3.5 text-[14.5px] font-display font-semibold text-ink hover:bg-zinc-100 transition cursor-pointer disabled:opacity-60"
                >
                  {loading ? (
                    <>
                      <RefreshCw className="size-4 animate-spin text-ink" />
                      <span>Talebiniz Gönderiliyor...</span>
                    </>
                  ) : (
                    <span>Mesajı Gönder (Ücretsiz Keşif İste)</span>
                  )}
                </button>
              </form>
              <style>{`
                .c-field {
                  width: 100%;
                  border-radius: 12px;
                  border: 1px solid rgba(255,255,255,0.16);
                  background: transparent;
                  color: #fff;
                  padding: 13px 16px;
                  font-size: 14.5px;
                  outline: none;
                }
                .c-field::placeholder { color: rgba(255,255,255,0.45); }
                .c-field:focus { border-color: rgba(255,255,255,0.6); }
                .c-field option { color: #0d0100; }
              `}</style>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Google Harita Bölümü */}
      <section className="bg-white pb-16 md:pb-24 border-t border-black/5 pt-10">
        <div className="container-site">
          <div className="mb-6">
            <h3 className="font-display text-[24px] font-semibold text-ink md:text-[28px]">
              Konya Selçuklu'daki Atölyemizi Ziyaret Edin
            </h3>
          </div>
          <Reveal>
            <div className="w-full overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3147.883588439275!2d32.5066647!3d37.9097836!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x14d08f102bd1f767%3A0xff4e508c71eb11f0!2sParlak%20Mobilya%20%26%20Dekorasyon!5e0!3m2!1str!2str!4v1790861914337!5m2!1str!2str"
                width="100%"
                height="450"
                style={{ border: 0 }}
                allowFullScreen={true}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Parlak Mobilya ve Dekorasyon Google Harita Konumu"
              />
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[14px] text-[#524e4e]">
              <p className="flex items-center gap-1.5 font-medium">
                <MapPin className="size-4 text-zinc-900 shrink-0" />
                <span>Horozluhan Mah. Saraycık Sok. No:50, Selçuklu / Konya</span>
              </p>
              <a
                href="https://maps.google.com/?q=Parlak+Mobilya+ve+Dekorasyon+Horozluhan+Mah.+Sarayc%C4%B1k+Sok.+No:50+Sel%C3%A7uklu+Konya"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0d0100] text-white text-[13px] font-display font-medium hover:bg-zinc-800 transition-colors"
              >
                <span>Google Haritalar&apos;da Aç / Yol Tarifi</span>
                <ArrowUpRight className="size-3.5" />
              </a>
            </div>
          </Reveal>
        </div>
      </section>
    </SiteLayout>
  );
}
