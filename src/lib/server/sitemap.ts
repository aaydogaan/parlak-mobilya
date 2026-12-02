import { allProjectsList } from "../../data/projects.ts";
import { migratedBlogPosts } from "../../data/posts.ts";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

export interface SitemapUrl {
  loc: string;
  lastmod?: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
}

const BASE_URL = "https://parlakmobilyadekorasyon.com";

function parseTurkishDateToIso(dateStr?: string, fallback: string = new Date().toISOString().split("T")[0]): string {
  if (!dateStr) return fallback;
  const trMonths: Record<string, string> = {
    ocak: "01", subat: "02", şubat: "02", mart: "03", nisan: "04",
    mayis: "05", mayıs: "05", haziran: "06", temmuz: "07",
    agustos: "08", ağustos: "08", eylul: "09", eylül: "09",
    ekim: "10", kasim: "11", kasım: "11", aralik: "12", aralık: "12",
  };
  const parts = dateStr.trim().split(/\s+/);
  if (parts.length === 3) {
    const day = parts[0].padStart(2, "0");
    const month = trMonths[parts[1].toLowerCase()] || "01";
    const year = parts[2];
    return `${year}-${month}-${day}`;
  }
  return fallback;
}

/**
 * Generates an up-to-date XML sitemap including all indexable static pages,
 * dynamic projects, and all published blog posts.
 * Excludes noindex legal pages (/kvkk, /gizlilik-politikasi, /cerez-politikasi).
 */
export async function generateSitemapXml(): Promise<string> {
  const today = new Date().toISOString().split("T")[0];

  // 1. Core Indexable Pages (Excludes noindex legal pages)
  const staticPages: SitemapUrl[] = [
    { loc: `${BASE_URL}/`, lastmod: today },
    { loc: `${BASE_URL}/hakkimizda`, lastmod: today },
    { loc: `${BASE_URL}/iletisim`, lastmod: today },
    { loc: `${BASE_URL}/galeri`, lastmod: today },
    { loc: `${BASE_URL}/hizmetler`, lastmod: today },
    { loc: `${BASE_URL}/projeler`, lastmod: today },
    { loc: `${BASE_URL}/blog`, lastmod: today },
  ];

  // 2. Dynamic Projects from Database (fallback to static allProjectsList)
  let projectPages: SitemapUrl[] = allProjectsList.map((p) => ({
    loc: `${BASE_URL}/projeler/${p.slug}`,
    lastmod: today,
  }));
  try {
    const { getSql } = await import("../db.ts");
    const sql = await getSql();
    const projectRows = await sql<{ slug: string; updated_at: string }>`
      SELECT slug, updated_at FROM projects ORDER BY id ASC
    `;
    if (projectRows && projectRows.length > 0) {
      projectPages = projectRows.map((p) => ({
        loc: `${BASE_URL}/projeler/${p.slug}`,
        lastmod: p.updated_at ? new Date(p.updated_at).toISOString().split("T")[0] : today,
      }));
    }
  } catch {
    // fallback to static projectPages
  }

  // 3. Dynamic Published Blog Posts from Database
  let blogEntries: { slug: string; date?: string; updatedAt?: string }[] = [];
  try {
    const { getSql } = await import("../db.ts");
    const sql = await getSql();

    await sql`CREATE TABLE IF NOT EXISTS blog_posts (
      id SERIAL PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      meta_title TEXT NOT NULL,
      meta_desc TEXT NOT NULL,
      date TEXT NOT NULL,
      category TEXT NOT NULL,
      author TEXT NOT NULL DEFAULT 'Ahmet Parlak',
      read_time TEXT NOT NULL DEFAULT '5 dk okuma',
      content_html TEXT NOT NULL,
      image TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'published',
      views INT NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`;

    const rows = await sql<{
      slug: string;
      date: string;
      updated_at: string;
      status: string;
    }>`
      SELECT slug, date, updated_at, status 
      FROM blog_posts 
      WHERE status = 'published' 
      ORDER BY id DESC
    `;

    if (rows && rows.length > 0) {
      blogEntries = rows.map((r) => ({
        slug: r.slug,
        date: r.date,
        updatedAt: r.updated_at,
      }));
    }
  } catch (err) {
    console.warn("[sitemap] DB query failed, falling back to static migrated posts:", err);
  }

  // Fallback to migrated posts if DB is not populated yet
  if (blogEntries.length === 0) {
    blogEntries = migratedBlogPosts
      .filter((p) => p.status !== "draft")
      .map((p) => ({ slug: p.slug, date: p.date }));
  }

  const blogPages: SitemapUrl[] = blogEntries.map((p) => {
    let postDate = today;
    if (p.updatedAt) {
      try {
        postDate = new Date(p.updatedAt).toISOString().split("T")[0];
      } catch {
        postDate = parseTurkishDateToIso(p.date, today);
      }
    } else {
      postDate = parseTurkishDateToIso(p.date, today);
    }
    return {
      loc: `${BASE_URL}/blog/${p.slug}`,
      lastmod: postDate,
    };
  });

  const allUrls = [...staticPages, ...projectPages, ...blogPages];

  const urlEntries = allUrls
    .map(
      (u) => `  <url>
    <loc>${u.loc}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ""}
  </url>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlEntries}
</urlset>`;
}

/**
 * Synchronizes public/sitemap.xml file with latest database content.
 * Safe against read-only filesystem environments.
 */
export async function syncSitemapFile(): Promise<void> {
  try {
    const xml = await generateSitemapXml();
    const publicSitemapPath = resolve(process.cwd(), "public", "sitemap.xml");
    writeFileSync(publicSitemapPath, xml, "utf-8");
    console.log(`[sitemap] Successfully synced public/sitemap.xml with live database posts.`);
  } catch (err) {
    console.warn("[sitemap] Failed to write sitemap to disk:", err);
  }
}
