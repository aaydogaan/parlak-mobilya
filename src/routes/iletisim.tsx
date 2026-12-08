import { createFileRoute } from "@tanstack/react-router";
import { ContactPageView } from "@/components/pages/ContactPageView";
import { breadcrumbJsonLd, jsonLdScript } from "@/lib/seo";

export const Route = createFileRoute("/iletisim")({
  component: ContactPageView,
  head: () => ({
    meta: [
      { title: "İletişim ve Konum | Selçuklu, Konya - Parlak Mobilya" },
      {
        name: "description",
        content:
          "Konya Selçuklu Horozluhan Mahallesi'ndeki atölyemize gelin veya WhatsApp hattımızdan ücretsiz keşif ve fiyat teklifi alın. Parlak Mobilya İletişim.",
      },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "İletişim ve Konum | Selçuklu, Konya - Parlak Mobilya" },
      {
        property: "og:description",
        content:
          "Konya Selçuklu'da özel ölçü mobilya ve mutfak dolabı keşif ve teklif hattı: 0507 172 11 96.",
      },
      { property: "og:image", content: "https://parlakmobilyadekorasyon.com/og.jpg" },
      { property: "og:url", content: "https://parlakmobilyadekorasyon.com/iletisim" },
    ],
    scripts: [
      jsonLdScript(
        breadcrumbJsonLd([
          { name: "Ana Sayfa", path: "/" },
          { name: "İletişim", path: "/iletisim" },
        ]),
      ),
    ],
    links: [
      { rel: "canonical", href: "https://parlakmobilyadekorasyon.com/iletisim" },
    ],
  }),
});
