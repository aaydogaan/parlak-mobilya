import { createFileRoute } from "@tanstack/react-router";
import { AboutPageView } from "@/components/pages/AboutPageView";

export const Route = createFileRoute("/hakkimizda")({
  component: AboutPageView,
  head: () => ({
    meta: [
      { title: "Hakkımızda | 40 Yıllık Zanaat & Marangoz Ustası - Parlak Mobilya Konya" },
      {
        name: "description",
        content:
          "1984'ten bu yana Konya Selçuklu'da 40 yıllık tecrübeyle özel ölçü mutfak dolabı ve mobilya üreten Ahmet Usta ve Parlak Mobilya hikayesi.",
      },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Hakkımızda | 40 Yıllık Zanaat & Marangoz Ustası - Parlak Mobilya Konya" },
      {
        property: "og:description",
        content:
          "1984'ten bu yana Konya'da 40 yılı aşkın tecrübeyle özel ölçü ahşap mobilya imalatı yapan Ahmet Usta ve ekibimiz.",
      },
      { property: "og:image", content: "https://parlakmobilyadekorasyon.com/og.jpg" },
      { property: "og:url", content: "https://parlakmobilyadekorasyon.com/hakkimizda" },
    ],
    links: [
      { rel: "canonical", href: "https://parlakmobilyadekorasyon.com/hakkimizda" },
    ],
  }),
});
