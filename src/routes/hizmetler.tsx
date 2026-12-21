import { createFileRoute } from "@tanstack/react-router";
import { ServicesPageView } from "@/components/pages/ServicesPageView";
import { breadcrumbJsonLd, jsonLdScript } from "@/lib/seo";
import { loadServiceCovers } from "@/lib/serviceCovers";

export const Route = createFileRoute("/hizmetler")({
  loader: async () => ({ covers: await loadServiceCovers() }),
  component: HizmetlerPage,
  head: () => ({
    meta: [
      { title: "Konya Mobilya Hizmetleri: Mutfak, Gardırop | Parlak Mobilya" },
      {
        name: "description",
        content:
          "Konya mobilya hizmetleri kapsamında özel ölçü mutfak dolapları, gardırop, vestiyer, TV ünitesi ve komple ev yenileme imalatı. 40 yıllık usta işçiliği.",
      },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Konya Mobilya Hizmetleri: Mutfak, Gardırop | Parlak Mobilya" },
      {
        property: "og:description",
        content:
          "Konya'da özel ölçü mutfak dolapları, gardırop, vestiyer ve ev mobilyaları tasarımı, imalatı ve montajı.",
      },
      { property: "og:image", content: "https://parlakmobilyadekorasyon.com/og.jpg" },
      { property: "og:url", content: "https://parlakmobilyadekorasyon.com/hizmetler" },
    ],
    scripts: [
      jsonLdScript(
        breadcrumbJsonLd([
          { name: "Ana Sayfa", path: "/" },
          { name: "Hizmetler", path: "/hizmetler" },
        ]),
      ),
    ],
    links: [
      { rel: "canonical", href: "https://parlakmobilyadekorasyon.com/hizmetler" },
    ],
  }),
});

function HizmetlerPage() {
  const { covers } = Route.useLoaderData();
  return <ServicesPageView covers={covers} />;
}

