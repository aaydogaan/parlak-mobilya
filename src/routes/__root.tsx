import { useEffect } from "react";
import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
  useRouterState,
} from "@tanstack/react-router";
import { AuthProvider } from "@/lib/auth/provider";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import { NotFoundView } from "@/components/pages/NotFoundView";
import { FloatingChatyWidget } from "@/components/common/FloatingChatyWidget";
import { keywordTopics } from "@/data/seoLinks";
import appCss from "../styles.css?url";

const localBusinessSchema = {
  "@context": "https://schema.org",
  "@type": "FurnitureStore",
  "@id": "https://parlakmobilyadekorasyon.com/#isletme",
  name: "Parlak Mobilya ve Dekorasyon",
  image: "https://parlakmobilyadekorasyon.com/images/gardirop.webp",
  logo: "https://parlakmobilyadekorasyon.com/images/logo.png",
  telephone: "+905071721196",
  email: "info@parlakmobilyadekorasyon.com",
  url: "https://parlakmobilyadekorasyon.com",
  hasMap: "https://maps.google.com/?cid=18396781204646277616",
  foundingDate: "1984",
  priceRange: "₺₺",
  founder: {
    "@type": "Person",
    name: "Ahmet Parlak",
  },
  address: {
    "@type": "PostalAddress",
    streetAddress: "Horozluhan Mah. Saraycık Sok. No:50",
    addressLocality: "Selçuklu",
    addressRegion: "Konya",
    postalCode: "42100",
    addressCountry: "TR",
  },
  geo: {
    "@type": "GeoCoordinates",
    latitude: 37.9097836,
    longitude: 32.5066647,
  },
  areaServed: [
    { "@type": "City", name: "Konya" },
    { "@type": "AdministrativeArea", name: "Selçuklu" },
    { "@type": "AdministrativeArea", name: "Meram" },
    { "@type": "AdministrativeArea", name: "Karatay" },
  ],
  sameAs: [
    "https://www.instagram.com/parlakmobilyadekorasyon",
    "https://maps.google.com/?cid=18396781204646277616",
  ],
  knowsAbout: [
    "Mutfak Dolabı",
    "Özel Ölçü Gardırop",
    "Vestiyer Modelleri",
    "TV Ünitesi",
    "Çocuk Odası",
    "Komple Ev Yenileme",
    "Ahşap Mobilya İmalatı",
  ],
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Konya özel ölçü mobilya hizmetleri",
    itemListElement: keywordTopics.map((topic) => ({
      "@type": "Offer",
      itemOffered: {
        "@type": "Service",
        name: topic.keyword,
        url: `https://parlakmobilyadekorasyon.com/projeler/${topic.slug}`,
        areaServed: { "@type": "City", name: "Konya" },
      },
    })),
  },
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      opens: "08:30",
      closes: "19:00",
    },
  ],
};

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Konya Özel Ölçü Mobilya | Parlak Mobilya ve Dekorasyon" },
      {
        name: "description",
        content:
          "Konya'da 1984'ten bu yana 40 yılı aşkın tecrübeyle özel ölçü mutfak dolabı, gardırop, vestiyer ve ahşap mobilya tasarımı, üretimi ve montajı.",
      },
      { name: "theme-color", content: "#0d0100" },
      { name: "geo.region", content: "TR-42" },
      { name: "geo.placename", content: "Konya" },
      { name: "geo.position", content: "37.909784;32.506665" },
      { name: "ICBM", content: "37.909784, 32.506665" },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Parlak Mobilya ve Dekorasyon" },
      { property: "og:locale", content: "tr_TR" },
      { property: "og:title", content: "Konya Özel Ölçü Mobilya | Parlak Mobilya ve Dekorasyon" },
      {
        property: "og:description",
        content:
          "Konya'da 1984'ten bu yana 40 yılı aşkın tecrübeyle özel ölçü mutfak dolabı, gardırop, vestiyer ve ahşap mobilya imalatı.",
      },
      {
        property: "og:image",
        content: "https://parlakmobilyadekorasyon.com/og.jpg",
      },
      // twitter:title/description/image bilerek yok: X bunlar yoksa sayfanın og:* etiketlerini
      // kullanır. Sabit bir varsayılan, her sayfada ana sayfanın metnini gösterirdi.
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/manifest.webmanifest" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify(localBusinessSchema),
      },
    ],
  }),
  component: RootDocument,
  notFoundComponent: NotFoundView,
});

function RootDocument() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  // İlk açılışta yönlendirmeyi sunucu yapar (server/middleware/seo-redirects.ts).
  // Bu efekt yalnızca uygulama içi geçişlerde admin ↔ site ayrımını korur.
  useEffect(() => {
    const hostname = window.location.hostname;
    const isAdminHost = hostname.startsWith("admin.");
    const isLocal = hostname === "localhost" || hostname === "127.0.0.1";
    const isPathAdmin = pathname.startsWith("/admin");

    if (isAdminHost && !isPathAdmin) {
      window.location.replace(`https://parlakmobilyadekorasyon.com${pathname}`);
    } else if (!isAdminHost && !isLocal && isPathAdmin) {
      window.location.replace("/");
    }
  }, [pathname]);

  return (
    <html lang="tr" className="antialiased" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <PreviewHostBridge />
        <AuthProvider>
          <Outlet />
          <FloatingChatyWidget />
        </AuthProvider>
        <Scripts />
      </body>
    </html>
  );
}
