/**
 * Hedef anahtar kelimeler ve bunların sitedeki "asıl" sayfaları.
 *
 * İç linklemenin tek kaynağı burası: anasayfa bölümleri, blog yazılarındaki
 * "ilgili hizmetler" kutusu ve hizmet sayfalarındaki "ilgili rehberler" listesi
 * bu haritayı kullanır. Böylece her anahtar kelime hep aynı sayfaya ve tutarlı
 * bir bağlantı metniyle (anchor) işaret eder; sayfalar birbiriyle yarışmaz.
 */
export interface KeywordTopic {
  /** /projeler/{slug} — bu anahtar kelimenin asıl sayfası */
  slug: string;
  /** Ana hedef kelime (bağlantı metni olarak kullanılır) */
  keyword: string;
  /** Kısa başlık (kartlarda) */
  title: string;
  /** Anasayfadaki tanıtım paragrafı */
  summary: string;
  /** Blog yazısının başlığında/kategorisinde geçerse bu konuyla ilişkilendirilir */
  matchers: string[];
}

export const keywordTopics: KeywordTopic[] = [
  {
    slug: "konya-mutfak-dolaplari",
    keyword: "Konya mutfak dolabı",
    title: "Mutfak Dolabı",
    summary:
      "Mutfağınızın ölçüsüne göre çizilen, E1 suntalam gövdeli; lake, akrilik veya membran kapaklı mutfak dolapları. Frenli çekmece ve ray sistemleriyle atölyemizde üretip kendi ekibimizle monte ediyoruz.",
    matchers: ["mutfak", "tezgah", "tezgâh"],
  },
  {
    slug: "modern-gardirop-modelleri",
    keyword: "Konya gardırop",
    title: "Gardırop ve Gömme Dolap",
    summary:
      "Sürgülü, kapaklı, aynalı ve LED aydınlatmalı gardırop ile duvara gömme dolap çözümleri. Tavana kadar ölçüye göre üretildiği için hazır gardıropların boş bıraktığı her santimi kullanıyoruz.",
    matchers: ["gardırop", "gardirop", "gömme dolap", "gomme dolap", "giyinme"],
  },
  {
    slug: "komple-ev-yenileme",
    keyword: "Konya anahtar teslim ev yenileme",
    title: "Anahtar Teslim Ev Yenileme",
    summary:
      "Mutfak, gardırop, vestiyer, TV ünitesi ve çocuk odasını tek projede, tek ekiple yeniliyoruz. Keşiften montaja kadar tüm süreci biz yönetiyoruz; size sadece anahtarı teslim almak kalıyor.",
    matchers: ["anahtar teslim", "komple", "yenileme", "tadilat", "dekorasyon"],
  },
  {
    slug: "ozel-olcu-vestiyer-modelleri",
    keyword: "Konya vestiyer",
    title: "Vestiyer ve Portmanto",
    summary:
      "Antrenin ölçüsüne göre boy aynalı, ayakkabılıklı ve oturma bölmeli vestiyer modelleri.",
    matchers: ["vestiyer", "portmanto", "antre", "ayakkabılık"],
  },
  {
    slug: "konya-tv-unitesi",
    keyword: "Konya TV ünitesi",
    title: "TV Ünitesi",
    summary: "Kablo gizlemeli, LED aydınlatmalı, lambri ve raf detaylı özel ölçü TV üniteleri.",
    matchers: ["tv ünitesi", "tv unitesi", "televizyon", "salon"],
  },
  {
    slug: "konya-cocuk-odasi",
    keyword: "Konya çocuk odası",
    title: "Çocuk ve Genç Odası",
    summary:
      "Gardırop, çalışma masası, kitaplık ve yatağı odanın ölçüsüne göre birlikte planladığımız çocuk ve genç odaları.",
    matchers: ["çocuk", "cocuk", "genç odası", "bebek"],
  },
];

/** Konya'da hizmet verdiğimiz ilçeler (anasayfada ve yapısal veride kullanılır). */
export const serviceAreas = ["Selçuklu", "Meram", "Karatay"];

function normalize(text: string): string {
  return text.toLocaleLowerCase("tr-TR");
}

/** Bir metnin (blog başlığı, kategori…) hangi hizmet konularıyla ilgili olduğunu bulur. */
export function topicsForText(text: string): KeywordTopic[] {
  const t = normalize(text);
  return keywordTopics.filter((topic) => topic.matchers.some((m) => t.includes(normalize(m))));
}

/**
 * Blog yazısı için gösterilecek ilgili hizmetler: önce konuyla eşleşenler,
 * yoksa en çok aranan üç ana hizmet.
 */
export function relatedServicesForPost(title: string, category: string, limit = 3): KeywordTopic[] {
  const matched = topicsForText(`${title} ${category}`);
  const fallback = keywordTopics.slice(0, 3);
  const merged = [...matched, ...fallback.filter((f) => !matched.includes(f))];
  return merged.slice(0, limit);
}

/** Bir hizmet sayfası için, başlığı o hizmetle eşleşen blog yazıları. */
export function relatedPostSlugs<T extends { slug: string; title: string; category?: string }>(
  serviceSlug: string,
  posts: T[],
  limit = 3,
): T[] {
  const topic = keywordTopics.find((k) => k.slug === serviceSlug);
  const matched = topic
    ? posts.filter((p) => topicsForText(`${p.title} ${p.category ?? ""}`).includes(topic))
    : [];
  const general = posts.filter(
    (p) => !matched.includes(p) && /özel ölçü|ozel olcu|mobilya/i.test(p.title),
  );
  return [...matched, ...general].slice(0, limit);
}
