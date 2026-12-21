import { useState, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { MapPin, Phone, MessageCircle } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { services, site } from "@/data/site";

const kurumsalNav = [
  { label: "Hakkımızda", href: "/hakkimizda" },
  { label: "Projelerimiz", href: "/projeler" },
  { label: "Galeri", href: "/galeri" },
  { label: "Blog & Rehber", href: "/blog" },
  { label: "İletişim", href: "/iletisim" },
];

const legalNav = [
  { label: "KVKK Aydınlatma", href: "/kvkk" },
  { label: "Gizlilik Politikası", href: "/gizlilik-politikasi" },
  { label: "Çerez Politikası", href: "/cerez-politikasi" },
  { label: "Kullanım Şartları", href: "/terms-and-conditions" },
];

export function Footer() {
  const [isAdminSubdomain, setIsAdminSubdomain] = useState(false);

  useEffect(() => {
    setIsAdminSubdomain(window.location.hostname.startsWith("admin."));
  }, []);

  if (isAdminSubdomain) return null;
  return (
    <footer className="w-full bg-[#14110f] text-white pt-14 md:pt-20 pb-8 px-5 sm:px-8 border-t border-white/10">
      <div className="mx-auto w-full max-w-[1280px]">
        {/* Üst Ana Kısım: Logo Sol Tarafta, Menüler ve İletişim Sağda */}
        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-10 lg:gap-16 pb-12 border-b border-white/10">
          {/* Logo Alanı */}
          <div>
            <Logo variant="footer" light={true} />
            <p className="mt-4 text-[13.5px] leading-relaxed text-white/65 max-w-[300px]">
              1984 yılından bu yana Konya'da kaliteli işçilik, sağlam ahşap malzeme ve özel ölçü tasarımı bir araya getiriyoruz.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <a
                href={site.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-[#128C7E] px-4 py-2 text-[13px] font-medium text-white hover:brightness-110 transition"
              >
                <MessageCircle className="h-4 w-4" />
                <span>WhatsApp Danışma</span>
              </a>
              <a
                href={`tel:${site.phoneRaw}`}
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-[13px] font-medium text-white/90 hover:bg-white/10 transition"
              >
                <Phone className="h-3.5 w-3.5" />
                <span>{site.phone}</span>
              </a>
            </div>
          </div>

          {/* Menü Listeleri: Mobilde 2 kolon (Kurumsal + Projelerimiz), altta İletişim */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-8 sm:gap-10">
            {/* Hızlı Menü */}
            <div>
              <h3 className="font-display text-[13px] font-semibold uppercase tracking-wider text-white/50 mb-4">
                Kurumsal
              </h3>
              <ul className="space-y-2.5">
                {kurumsalNav.map((item) => (
                  <li key={item.href}>
                    <Link
                      to={item.href as "/"}
                      className="text-[14px] text-white/80 hover:text-white transition-colors inline-block"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Projelerimiz */}
            <div>
              <h3 className="font-display text-[13px] font-semibold uppercase tracking-wider text-white/50 mb-4">
                Projelerimiz
              </h3>
              <ul className="space-y-2.5">
                {services.map((s) => (
                  <li key={s.slug}>
                    <Link
                      to="/projeler/$slug"
                      params={{ slug: s.slug }}
                      className="text-[14px] text-white/80 hover:text-white transition-colors inline-block"
                    >
                      {s.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* İletişim & Atölye */}
            <div className="col-span-2 md:col-span-1 pt-2 md:pt-0 border-t border-white/10 md:border-t-0">
              <h3 className="font-display text-[13px] font-semibold uppercase tracking-wider text-white/50 mb-4">
                İletişim &amp; Atölye
              </h3>
              <div className="space-y-3.5">
                <a
                  href={site.addressHref}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-start gap-2.5 text-[13.5px] text-white/75 hover:text-white transition-colors"
                >
                  <MapPin className="mt-0.5 size-4 shrink-0 text-white/50" strokeWidth={1.8} />
                  <span>
                    {site.addressLines[0]}
                    <br />
                    {site.addressLines[1]}
                  </span>
                </a>

                <a
                  href={`tel:${site.phoneRaw}`}
                  className="flex items-center gap-2.5 text-[13.5px] text-white/80 hover:text-white transition-colors"
                >
                  <Phone className="size-4 shrink-0 text-white/50" strokeWidth={1.8} />
                  <span className="font-medium">{site.phone}</span>
                </a>
                {/* Cloudflare email obfuscation wrapper to prevent bot 404 /cdn-cgi/ crawling */}
                <div
                  className="contents"
                  dangerouslySetInnerHTML={{
                    __html: `<!--email_off--><a href="mailto:${site.email}" class="flex items-center gap-2.5 text-[13.5px] text-white/75 hover:text-white transition-colors"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="size-4 shrink-0 text-white/50"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg><span class="truncate">${site.email}</span></a><!--/email_off-->`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Alt Satır: Yasal Bağlantılar, Bromak Logo ve Telif Bilgisi */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 pt-6 text-[12.5px] text-white/55">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-5 gap-y-2">
            {legalNav.map((item) => (
              <Link
                key={item.href}
                to={item.href as "/"}
                className="hover:text-white transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <a
            href="https://bromakagency.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center opacity-80 hover:opacity-100 transition-opacity shrink-0"
            title="Bromak Agency — Konya Web Tasarım"
          >
            <img
              src="/images/bromak-agency-konya-web-tasarim.png"
              alt="Bromak Agency - Konya Web Tasarım"
              width={140}
              height={36}
              className="h-7 md:h-8 w-auto object-contain brightness-0 invert"
              loading="lazy"
              decoding="async"
            />
          </a>

          <p className="text-center md:text-right">
            Tüm Hakları Saklıdır © Parlak Mobilya ve Dekorasyon
          </p>
        </div>
      </div>
    </footer>
  );
}
