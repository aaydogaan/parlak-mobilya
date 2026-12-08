export const SITE_URL = "https://parlakmobilyadekorasyon.com";
export const SITE_NAME = "Parlak Mobilya ve Dekorasyon";

const LONG_SUFFIXES = [
  " - Parlak Mobilya ve Dekorasyon",
  " | Parlak Mobilya ve Dekorasyon",
  " - Parlak Mobilya",
  " | Parlak Mobilya",
];
const SHORT_SUFFIX = " | Parlak Mobilya";
const MAX_TITLE = 60;

/**
 * Blog yazısı için varsayılan SEO başlığı: marka eki ancak 60 karaktere sığarsa eklenir.
 */
export function buildBlogMetaTitle(title: string): string {
  const t = oneLine(title);
  const long = ` - ${SITE_NAME}`;
  if (t.length + long.length <= MAX_TITLE) return t + long;
  if (t.length + SHORT_SUFFIX.length <= MAX_TITLE) return t + SHORT_SUFFIX;
  return t;
}

/** Satır sonlarını ve fazla boşlukları tek boşluğa indirir. */
export function oneLine(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

/**
 * Google ~60 karakterden sonrasını keser. Başlık uzunsa marka eki kısaltılır,
 * yine sığmıyorsa çıkarılır; asıl başlık hiçbir zaman kırpılmaz.
 */
export function seoTitle(raw: string): string {
  const title = oneLine(raw);
  if (title.length <= MAX_TITLE) return title;
  let base = title;
  for (const suffix of LONG_SUFFIXES) {
    if (base.endsWith(suffix)) {
      base = base.slice(0, -suffix.length).trim();
      break;
    }
  }
  if (base.length + SHORT_SUFFIX.length <= MAX_TITLE) return base + SHORT_SUFFIX;
  return base;
}

/** Açıklamayı ~160 karakterde, kelime ortasından bölmeden kısaltır. */
export function metaDescription(raw: string, max = 160): string {
  const text = oneLine(raw);
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:.-]+$/, "")}…`;
}

/** Göreli görsel yolunu (/images/x.webp) paylaşım için tam URL'ye çevirir. */
export function absoluteImageUrl(src?: string | null): string {
  if (!src) return `${SITE_URL}/og.jpg`;
  if (/^https?:\/\//i.test(src)) return src;
  return `${SITE_URL}${src.startsWith("/") ? "" : "/"}${src}`;
}

/** BreadcrumbList yapısal verisi (JSON-LD). */
export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  };
}

/** head().scripts içine konacak JSON-LD girdisi. */
export function jsonLdScript(data: unknown) {
  return {
    type: "application/ld+json",
    children: JSON.stringify(data).replace(/</g, "\\u003c"),
  };
}
