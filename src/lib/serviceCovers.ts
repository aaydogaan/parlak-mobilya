import type { Service } from "@/data/site";
import { getProjelerServerFn } from "@/lib/server/projeler";

/** Hizmet slug'ı -> admin panelindeki proje kapak görseli. */
export type ServiceCovers = Record<string, string>;

/**
 * Her hizmet kartı aynı slug'lı projeye bağlanır; kartın görseli de o projenin
 * admin panelinden yönetilen kapağından (hero_image) gelir. Veritabanına
 * ulaşılamazsa boş döner ve kartlar koddaki varsayılan görsellerde kalır.
 */
export async function loadServiceCovers(): Promise<ServiceCovers> {
  try {
    const projects = await getProjelerServerFn();
    const covers: ServiceCovers = {};
    for (const p of projects) {
      if (p.slug && p.heroImage) covers[p.slug] = p.heroImage;
    }
    return covers;
  } catch (err) {
    console.warn("[hizmetler] Proje kapakları alınamadı, varsayılan görseller kullanılıyor:", err);
    return {};
  }
}

export function withServiceCovers(list: Service[], covers?: ServiceCovers): Service[] {
  if (!covers) return list;
  return list.map((s) => (covers[s.slug] ? { ...s, image: covers[s.slug] } : s));
}
