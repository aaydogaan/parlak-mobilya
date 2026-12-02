import { Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { site } from "@/data/site";
import { Mail, Phone } from "lucide-react";

interface Props {
  title: string;
  metaDesc: string;
  contentHtml: string;
}

export function LegalPageView({ title, metaDesc, contentHtml }: Props) {
  return (
    <SiteLayout title={title} subtitle={metaDesc} eyebrow="Yasal Bilgilendirme">
      <section className="bg-zinc-50/70 py-12 md:py-16">
        <div className="container-site max-w-[880px]">
          {/* Quick Legal Navigation */}
          <div className="mb-6 flex flex-wrap items-center gap-2 text-[13px]">
            <Link
              to="/kvkk"
              className="rounded-lg border border-zinc-200 bg-white px-3.5 py-1.5 font-display font-medium text-zinc-700 hover:border-zinc-400 hover:text-ink transition"
            >
              KVKK Aydınlatma Metni
            </Link>
            <Link
              to="/gizlilik-politikasi"
              className="rounded-lg border border-zinc-200 bg-white px-3.5 py-1.5 font-display font-medium text-zinc-700 hover:border-zinc-400 hover:text-ink transition"
            >
              Gizlilik Politikası
            </Link>
            <Link
              to="/cerez-politikasi"
              className="rounded-lg border border-zinc-200 bg-white px-3.5 py-1.5 font-display font-medium text-zinc-700 hover:border-zinc-400 hover:text-ink transition"
            >
              Çerez Politikası
            </Link>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-6 sm:p-10">
            <div
              className="legal-content"
              dangerouslySetInnerHTML={{ __html: contentHtml }}
            />
          </div>

          <div className="mt-6 rounded-xl border border-zinc-200 bg-white p-6 text-[14px] text-subtle">
            <h4 className="font-display font-bold text-ink text-[16px]">
              Sorularınız veya Bilgi Talepleriniz İçin
            </h4>
            <p className="mt-1.5 leading-relaxed">
              Kişisel verilerinizin işlenmesi veya politikalarımız hakkında her türlü sorunuz için bizimle doğrudan iletişime geçebilirsiniz.
            </p>
            <div className="mt-4 flex flex-wrap gap-4 text-[14px]">
              <a href={`mailto:${site.email}`} className="flex items-center gap-1.5 font-medium text-ink hover:underline">
                <Mail className="h-4 w-4 text-ink" />
                <span>{site.email}</span>
              </a>
              <a href={`tel:${site.phoneRaw}`} className="flex items-center gap-1.5 font-medium text-ink hover:underline">
                <Phone className="h-4 w-4 text-ink" />
                <span>{site.phone}</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
