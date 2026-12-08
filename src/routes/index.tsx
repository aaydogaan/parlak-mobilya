import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { Hero } from "@/components/home/Hero";
import { FeatureRow } from "@/components/sections/FeatureRow";
import { AboutSplit } from "@/components/sections/AboutSplit";
import { Stats } from "@/components/home/Stats";
import { Ideas } from "@/components/home/Ideas";
import { HomeServices } from "@/components/home/HomeServices";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { HomeBlog } from "@/components/home/HomeBlog";
import { getBlogPostsServerFn } from "@/lib/server/blog";

export const Route = createFileRoute("/")({
  loader: async () => {
    try {
      const posts = await getBlogPostsServerFn({ data: { includeDrafts: false } });
      return { posts: posts.slice(0, 3) };
    } catch (err) {
      console.warn("[home] Could not fetch blog posts for homepage:", err);
      return { posts: [] };
    }
  },
  component: Home,
  head: () => ({
    meta: [
      { title: "Konya Özel Ölçü Mobilya & Mutfak Dolabı | Parlak Mobilya" },
      {
        name: "description",
        content:
          "Konya'da 1984'ten beri özel ölçü mutfak dolabı, gardırop, vestiyer, TV ünitesi ve komple ev yenileme. Selçuklu, Meram ve Karatay'da ücretsiz keşif.",
      },
      { property: "og:title", content: "Konya Özel Ölçü Mobilya & Mutfak Dolabı | Parlak Mobilya" },
      {
        property: "og:description",
        content:
          "Konya'da 1984'ten beri özel ölçü mutfak dolabı, gardırop, vestiyer, TV ünitesi ve komple ev yenileme. Selçuklu, Meram ve Karatay'da ücretsiz keşif.",
      },
      { property: "og:url", content: "https://parlakmobilyadekorasyon.com/" },
    ],
    links: [
      { rel: "canonical", href: "https://parlakmobilyadekorasyon.com/" },
    ],
  }),
});

function Home() {
  const { posts } = Route.useLoaderData();
  return (
    <SiteLayout variant="transparent">
      <Hero />
      <FeatureRow />
      <AboutSplit />
      <Stats />
      <Ideas />
      <HomeServices />
      <HowItWorks showArrows={true} />
      <HomeBlog posts={posts} />
    </SiteLayout>
  );
}
