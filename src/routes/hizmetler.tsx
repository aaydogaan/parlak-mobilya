import { createFileRoute } from "@tanstack/react-router";
import { ServicesPageView } from "@/components/pages/ServicesPageView";

export const Route = createFileRoute("/hizmetler")({
  component: HizmetlerPage,
  head: () => ({
    meta: [
      { title: "Konya Mobilya Hizmetleri | Mutfak, Gardırop & Özel İmalat - Parlak Mobilya" },
      {
        name: "description",
        content:
          "Konya mobilya hizmetleri kapsamında özel ölçü mutfak dolapları, gardırop, vestiyer, TV ünitesi ve komple ev yenileme imalatı. 40 yıllık usta işçiliği.",
      },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Konya Mobilya Hizmetleri | Mutfak, Gardırop & Özel İmalat - Parlak Mobilya" },
      {
        property: "og:description",
        content:
          "Konya'da özel ölçü mutfak dolapları, gardırop, vestiyer ve ev mobilyaları tasarımı, imalatı ve montajı.",
      },
      { property: "og:image", content: "https://parlakmobilyadekorasyon.com/og.jpg" },
      { property: "og:url", content: "https://parlakmobilyadekorasyon.com/hizmetler" },
    ],
    links: [
      { rel: "canonical", href: "https://parlakmobilyadekorasyon.com/hizmetler" },
    ],
  }),
});

function HizmetlerPage() {
  return <ServicesPageView />;
}

