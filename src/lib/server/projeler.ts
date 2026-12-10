import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { allProjectsList, getProjectBySlug, type ProjectDetail } from "@/data/projects";
import { adminAuthMiddleware } from "./security/auth";
import { logAuditEvent } from "./security/audit";
import { sanitizeText } from "./security/sanitize";

let projectsMemoryCache: ProjectDetail[] | null = null;

function parseJsonField<T>(val: unknown, fallback: T): T {
  if (val === null || val === undefined) return fallback;
  if (typeof val === "string") {
    try {
      return JSON.parse(val) as T;
    } catch {
      return fallback;
    }
  }
  return val as T;
}

type SpecSection = NonNullable<ProjectDetail["specSection"]>;

/**
 * specs sütunu iki biçimde olabilir:
 *  - eski: { "Özellik": "Değer", ... }
 *  - yeni: { __v: 2, section: {label,title,description}, entries: [[ad, değer], ...] }
 * Yeni biçim sırayı korur ve bölüm başlıklarını da taşır.
 */
function readSpecs(raw: unknown): { specs: Record<string, string>; specSection?: SpecSection } {
  const stored = parseJsonField<unknown>(raw, {});
  if (!stored || typeof stored !== "object" || Array.isArray(stored)) return { specs: {} };
  const obj = stored as Record<string, unknown>;
  if (obj.__v === 2 && Array.isArray(obj.entries)) {
    const specs: Record<string, string> = {};
    for (const e of obj.entries) {
      if (Array.isArray(e) && typeof e[0] === "string" && typeof e[1] === "string") specs[e[0]] = e[1];
    }
    const sec = (obj.section ?? {}) as Partial<SpecSection>;
    return {
      specs,
      specSection: {
        label: typeof sec.label === "string" ? sec.label : "",
        title: typeof sec.title === "string" ? sec.title : "",
        description: typeof sec.description === "string" ? sec.description : "",
      },
    };
  }
  const specs: Record<string, string> = {};
  for (const [k, v] of Object.entries(obj)) if (typeof v === "string") specs[k] = v;
  return { specs };
}

function rowToProject(r: any): ProjectDetail {
  const { specs, specSection } = readSpecs(r.specs);
  return {
    slug: r.slug,
    title: r.title,
    metaTitle: r.meta_title || `${r.title} - Parlak Mobilya ve Dekorasyon`,
    metaDesc: r.meta_desc || "",
    category: r.category || "Özel Ölçü Mobilya",
    heroImage: r.hero_image || "/images/mutfak-dolaplari.webp",
    specs,
    specSection,
    gallery: parseJsonField<string[]>(r.gallery, []),
    paragraphs: parseJsonField<string[]>(r.paragraphs, []),
    headings: parseJsonField<string[]>(r.headings, []),
    faqs: parseJsonField<Array<{ question: string; answer: string }>>(r.faqs, []),
  };
}

const ProjectSchema = z.object({
  slug: z
    .string()
    .min(2)
    .max(160)
    .regex(/^[a-z0-9-]+$/, "Geçersiz slug formatı"),
  title: z.string().min(2).max(200),
  metaTitle: z.string().max(300).optional(),
  metaDesc: z.string().max(1000).optional(),
  category: z.string().min(2).max(120),
  heroImage: z.string().max(500).optional(),
  specSection: z.object({ label: z.string().max(120), title: z.string().max(200), description: z.string().max(2000) }).optional(),
  specs: z.record(z.string(), z.string()).optional(),
  gallery: z.array(z.string().max(500)).max(300).optional(),
  paragraphs: z.array(z.string().max(4000)).max(200).optional(),
  headings: z.array(z.string().max(300)).max(100).optional(),
  faqs: z
    .array(
      z.object({
        question: z.string().max(500),
        answer: z.string().max(2000),
      }),
    )
    .max(50)
    .optional(),
});

async function ensureProjectsTable(sql: Awaited<ReturnType<typeof import("@/lib/db").getSql>>) {
  await sql`CREATE TABLE IF NOT EXISTS projects (
    id SERIAL PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    meta_title TEXT NOT NULL,
    meta_desc TEXT NOT NULL,
    category TEXT NOT NULL,
    hero_image TEXT NOT NULL,
    specs JSONB NOT NULL DEFAULT '{}'::jsonb,
    gallery JSONB NOT NULL DEFAULT '[]'::jsonb,
    paragraphs JSONB NOT NULL DEFAULT '[]'::jsonb,
    headings JSONB NOT NULL DEFAULT '[]'::jsonb,
    faqs JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;
}

export const getProjelerServerFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<ProjectDetail[]> => {
    try {
      const { getSql } = await import("@/lib/db");
      const sql = await getSql();
      await ensureProjectsTable(sql);

      const existingRows = await sql`SELECT * FROM projects ORDER BY id ASC`;
      if (existingRows && existingRows.length > 0) {
        const list = existingRows.map(rowToProject);
        projectsMemoryCache = list;
        return list;
      }

      for (const p of allProjectsList) {
        try {
          await sql`INSERT INTO projects (
            slug, title, meta_title, meta_desc, category, hero_image, specs, gallery, paragraphs, headings, faqs
          ) VALUES (
            ${p.slug},
            ${p.title},
            ${p.metaTitle},
            ${p.metaDesc},
            ${p.category},
            ${p.heroImage},
            ${JSON.stringify(p.specs)}::jsonb,
            ${JSON.stringify(p.gallery)}::jsonb,
            ${JSON.stringify(p.paragraphs)}::jsonb,
            ${JSON.stringify(p.headings)}::jsonb,
            ${JSON.stringify(p.faqs)}::jsonb
          ) ON CONFLICT (slug) DO NOTHING`;
        } catch {
          // ignore individual seed errors
        }
      }

      const rows = await sql`SELECT * FROM projects ORDER BY id ASC`;
      if (rows && rows.length > 0) {
        const list = rows.map(rowToProject);
        projectsMemoryCache = list;
        return list;
      }

      projectsMemoryCache = [...allProjectsList];
      return projectsMemoryCache;
    } catch (err) {
      console.warn("[projeler] DB fetch error, falling back:", err);
      if (projectsMemoryCache && projectsMemoryCache.length > 0) {
        return projectsMemoryCache;
      }
      return allProjectsList;
    }
  },
);

export const getProjeBySlugServerFn = createServerFn({ method: "GET" })
  .validator((d: { slug: string }) => z.object({ slug: z.string().min(1).max(160) }).parse(d))
  .handler(async ({ data }): Promise<ProjectDetail | null> => {
    const { slug } = data;
    try {
      const { getSql } = await import("@/lib/db");
      const sql = await getSql();
      await ensureProjectsTable(sql);
      const rows = await sql`SELECT * FROM projects WHERE slug = ${slug} LIMIT 1`;
      if (rows && rows.length > 0) {
        return rowToProject(rows[0]);
      }
    } catch (err) {
      console.warn("[projeler] DB get by slug error:", err);
    }

    if (projectsMemoryCache) {
      const cached = projectsMemoryCache.find((p) => p.slug === slug);
      if (cached) return cached;
    }
    return getProjectBySlug(slug) ?? null;
  });

export const saveProjeServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: { project: unknown }) => ProjectSchema.parse(d.project))
  .handler(
    async ({
      data,
      context,
    }): Promise<{ success: boolean; projects: ProjectDetail[] }> => {
      const { adminUser } = context;
      const { getServerRequest } = await import("./security/cookies");
      const req = getServerRequest();

      const cleanSlug = sanitizeText(data.slug, 160).toLowerCase();
      const cleanTitle = sanitizeText(data.title, 200);
      const cleanMetaTitle = data.metaTitle
        ? sanitizeText(data.metaTitle, 300)
        : `${cleanTitle} - Parlak Mobilya ve Dekorasyon`;
      const cleanMetaDesc = data.metaDesc ? sanitizeText(data.metaDesc, 1000) : "";
      const cleanCategory = sanitizeText(data.category, 120);
      const cleanHeroImage = data.heroImage
        ? sanitizeText(data.heroImage, 500)
        : "/images/mutfak-dolaplari.webp";
      const cleanGallery = (data.gallery || []).map((u) => sanitizeText(u, 500)).filter(Boolean);
      const cleanSpecs: Record<string, string> = Object.create(null);
      for (const [k, v] of Object.entries(data.specs || {})) {
        const ck = sanitizeText(k, 120);
        const cv = sanitizeText(v, 500);
        if (ck && cv) cleanSpecs[ck] = cv;
      }
      const cleanSpecSection = data.specSection
        ? {
            label: sanitizeText(data.specSection.label, 120),
            title: sanitizeText(data.specSection.title, 200),
            description: sanitizeText(data.specSection.description, 2000),
          }
        : undefined;
      const cleanParagraphs = (data.paragraphs || []).map((p) => sanitizeText(p, 4000)).filter(Boolean);
      const cleanHeadings = (data.headings || []).map((h) => sanitizeText(h, 300)).filter(Boolean);
      const cleanFaqs = (data.faqs || [])
        .map((f) => ({
          question: sanitizeText(f.question, 500),
          answer: sanitizeText(f.answer, 2000),
        }))
        .filter((f) => f.question && f.answer);

      try {
        const { getSql } = await import("@/lib/db");
        const sql = await getSql();
        await ensureProjectsTable(sql);

        await sql`INSERT INTO projects (
          slug, title, meta_title, meta_desc, category, hero_image, specs, gallery, paragraphs, headings, faqs, updated_at
        ) VALUES (
          ${cleanSlug},
          ${cleanTitle},
          ${cleanMetaTitle},
          ${cleanMetaDesc},
          ${cleanCategory},
          ${cleanHeroImage},
          ${JSON.stringify(cleanSpecSection ? { __v: 2, section: cleanSpecSection, entries: Object.entries(cleanSpecs) } : cleanSpecs)}::jsonb,
          ${JSON.stringify(cleanGallery)}::jsonb,
          ${JSON.stringify(cleanParagraphs)}::jsonb,
          ${JSON.stringify(cleanHeadings)}::jsonb,
          ${JSON.stringify(cleanFaqs)}::jsonb,
          now()
        ) ON CONFLICT (slug) DO UPDATE SET
          title = EXCLUDED.title,
          meta_title = EXCLUDED.meta_title,
          meta_desc = EXCLUDED.meta_desc,
          category = EXCLUDED.category,
          hero_image = EXCLUDED.hero_image,
          specs = EXCLUDED.specs,
          gallery = EXCLUDED.gallery,
          paragraphs = EXCLUDED.paragraphs,
          headings = EXCLUDED.headings,
          faqs = EXCLUDED.faqs,
          updated_at = now()
        `;

        await logAuditEvent({
          userId: adminUser.id,
          action: "ARTICLE_UPDATED",
          entityType: "project",
          entityId: cleanSlug,
          details: { title: cleanTitle, category: cleanCategory },
          req,
        });

      } catch (err) {
        console.error("[projeler] DB save error:", err);
        throw new Error("Proje veritabanına kaydedilirken bir hata oluştu.");
      }

      const projects = await getProjelerServerFn();
      return { success: true, projects };
    },
  );

export const deleteProjeServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: { slug: string }) => z.object({ slug: z.string().min(1).max(160) }).parse(d))
  .handler(
    async ({
      data,
      context,
    }): Promise<{ success: boolean; projects: ProjectDetail[] }> => {
      const { slug } = data;
      const { adminUser } = context;
      const { getServerRequest } = await import("./security/cookies");
      const req = getServerRequest();

      try {
        const { getSql } = await import("@/lib/db");
        const sql = await getSql();
        await ensureProjectsTable(sql);
        await sql`DELETE FROM projects WHERE slug = ${slug}`;

        await logAuditEvent({
          userId: adminUser.id,
          action: "ARTICLE_DELETED",
          entityType: "project",
          entityId: slug,
          req,
        });

      } catch (err) {
        console.error("[projeler] DB delete error:", err);
        throw new Error("Proje silinirken bir hata oluştu.");
      }

      const projects = await getProjelerServerFn();
      return { success: true, projects };
    },
  );
