import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { LegalAccordion } from "@/components/sections/LegalAccordion";
import { legalIntro, termsSections } from "@/data/site";

export const Route = createFileRoute("/terms-and-conditions")({
  component: TermsPage,
  head: () => ({
    meta: [
      { title: "Kullanım Şartları - Parlak Mobilya ve Dekorasyon" },
      {
        name: "description",
        content:
          "Parlak Mobilya ve Dekorasyon web sitesinin kullanım şartları ve hizmet kapsamına ilişkin bilgiler.",
      },
      { name: "robots", content: "noindex, follow" },
    ],
    links: [
      { rel: "canonical", href: "https://parlakmobilyadekorasyon.com/terms-and-conditions" },
    ],
  }),
});

function TermsPage() {
  return (
    <SiteLayout title="Kullanım Şartları">
      <section className="bg-white py-16 md:py-20">
        <div className="container-site">
          <LegalAccordion items={termsSections} intro={legalIntro} />
        </div>
      </section>
    </SiteLayout>
  );
}
