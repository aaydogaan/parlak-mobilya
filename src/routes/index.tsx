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
import { HomeKeywords } from "@/components/home/HomeKeywords";
import { HomeFaq } from "@/components/home/HomeFaq";
import { homeFaqs } from "@/data/homeFaqs";
import { getBlogPostsServerFn } from "@/lib/server/blog";
import { loadServiceCovers } from "@/lib/serviceCovers";
import { jsonLdScript, SITE_NAME, SITE_URL } from "@/lib/seo";

const websiteSchema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  url: `${SITE_URL}/`,
  name: SITE_NAME,
  inLanguage: "tr-TR",
  publisher: { "@id": `${SITE_URL}/#isletme` },
};

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: homeFaqs.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: f.a },
  })),
};

export const Route = createFileRoute("/")({
  loader: async () => {
    const coversPromise = loadServiceCovers();
    try {
      const posts = await getBlogPostsServerFn({ data: { includeDrafts: false } });
      return { posts: posts.slice(0, 3), covers: await coversPromise };
    } catch (err) {
      console.warn("[home] Could not fetch blog posts for homepage:", err);
      return { posts: [], covers: await coversPromise };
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
    scripts: [jsonLdScript(websiteSchema), jsonLdScript(faqSchema)],
  }),
});

function Home() {
  const { posts, covers } = Route.useLoaderData();
  return (
    <SiteLayout variant="transparent">
      <Hero />
      <FeatureRow />
      <AboutSplit />
      <Stats />
      <Ideas />
      <HomeServices covers={covers} />
      <HomeKeywords />
      <HowItWorks showArrows={true} />
      <HomeBlog posts={posts} />
      <HomeFaq />
    </SiteLayout>
  );
}
