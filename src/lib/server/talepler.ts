import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getSql } from "@/lib/db";
import { adminAuthMiddleware } from "./security/auth";
import { logAuditEvent } from "./security/audit";
import { sanitizeText } from "./security/sanitize";
import { checkRateLimit, getClientIp } from "./security/rate-limiter";
import type { TalepItem, TalepStatus } from "@/lib/admin/adminStore";

const TalepInputSchema = z.object({
  name: z.string().min(2).max(100),
  phone: z.string().min(8).max(30),
  email: z.string().email().max(120).optional().or(z.literal("")),
  district: z.string().max(100).optional(),
  category: z.string().max(100).optional(),
  message: z.string().max(2000).optional(),
  estimatedBudget: z.string().max(100).optional(),
  // Spam koruması: gizli alan (botlar doldurur) ve formun doldurulma süresi.
  website: z.string().max(200).optional(),
  elapsedMs: z.number().int().min(0).max(86_400_000).optional(),
});

/** Karıştırılmayan karakterlerle 6 haneli takip kodu (ör. TLP-7KQ4ZD). */
async function newTrackingId(): Promise<string> {
  const { randomBytes } = await import("node:crypto");
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(6);
  let code = "";
  for (const b of bytes) code += alphabet[b % alphabet.length];
  return `TLP-${code}`;
}

function rowToTalep(r: any): TalepItem {
  const dateStr = r.created_at
    ? new Date(r.created_at).toLocaleDateString("tr-TR", {
        timeZone: "Europe/Istanbul",
        day: "2-digit",
        month: "long",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Yeni";

  return {
    id: r.tracking_id || `TLP-${r.id}`,
    name: r.name,
    phone: r.phone,
    email: r.email || undefined,
    district: r.district || "Konya / Merkez",
    category: r.category || "Özel Mobilya Talebi",
    message: r.message || "",
    status: (r.status as TalepStatus) || "Yeni",
    notes: r.notes || undefined,
    estimatedBudget: r.estimated_budget || undefined,
    date: dateStr,
    timestamp: r.created_at ? new Date(r.created_at).getTime() : Date.now(),
  };
}

class TalepRateLimitError extends Error {
  constructor() {
    super("Kısa sürede çok fazla talep gönderildi. Lütfen biraz sonra tekrar deneyin veya bizi doğrudan arayın.");
    this.name = "TalepRateLimitError";
  }
}

// Public Submission Endpoint (Rate-Limited & Validated)
export const submitTalepServerFn = createServerFn({ method: "POST" })
  .validator((d: unknown) => TalepInputSchema.parse(d))
  .handler(async ({ data }): Promise<{ success: boolean; trackingId: string }> => {
    const { getServerRequest } = await import("./security/cookies");
    const req = getServerRequest();
    const ip = getClientIp(req);

    // Rate limit: max 10 quote requests per IP per hour (prevents abuse while allowing legitimate testing)
    const limit = checkRateLimit(`quote:${ip}`, 10, 60 * 60 * 1000);
    if (!limit.allowed) {
      throw new Error("Kısa sürede çok fazla talep gönderildi. Lütfen biraz sonra tekrar deneyin veya bizi doğrudan arayın.");
    }

    const cleanName = sanitizeText(data.name, 100);
    const cleanPhone = sanitizeText(data.phone, 30);
    const cleanEmail = data.email ? sanitizeText(data.email, 120) : null;
    const cleanDistrict = sanitizeText(data.district || "Konya / Merkez", 100);
    const cleanCategory = sanitizeText(data.category || "Özel Mobilya Talebi", 100);
    const cleanMessage = sanitizeText(data.message || "", 2000);
    const cleanBudget = data.estimatedBudget ? sanitizeText(data.estimatedBudget, 100) : null;

    // Bot tuzağı: gizli alan doluysa ya da form insan için imkânsız hızda
    // gönderildiyse kaydetme, ama botu uyarmamak için başarılı yanıt dön.
    if ((data.website && data.website.trim()) || (data.elapsedMs !== undefined && data.elapsedMs < 2500)) {
      console.warn("[talepler] Spam submission dropped", { ip });
      return { success: true, trackingId: await newTrackingId() };
    }

    try {
      const { getSql } = await import("@/lib/db");
      const sql = await getSql();

      await sql`CREATE TABLE IF NOT EXISTS customer_requests (
        id SERIAL PRIMARY KEY,
        tracking_id TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT,
        district TEXT NOT NULL,
        category TEXT NOT NULL,
        message TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'Yeni',
        notes TEXT,
        estimated_budget TEXT,
        ip_address TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;

      // Bellek içi sınır sunucusuz ortamda örnekler arasında paylaşılmaz; veritabanı
      // üzerinden de sınır uygula. IP, Cloudflare arkasında paylaşılabileceği için
      // gevşek tutulur; asıl sınır aynı telefon numarasınadır.
      const recent = await sql<{ by_ip: number; by_phone: number }>`
        SELECT
          count(*) FILTER (WHERE ip_address = ${ip})::int AS by_ip,
          count(*) FILTER (WHERE phone = ${cleanPhone})::int AS by_phone
        FROM customer_requests
        WHERE created_at > now() - interval '1 hour'
      `;
      if ((recent[0]?.by_phone ?? 0) >= 3 || (recent[0]?.by_ip ?? 0) >= 20) {
        throw new TalepRateLimitError();
      }

      // Takip kodu çakışırsa (çok düşük ihtimal) yeni kodla tekrar dene.
      for (let attempt = 0; attempt < 4; attempt++) {
        const trackingId = await newTrackingId();
        const inserted = await sql<{ tracking_id: string }>`INSERT INTO customer_requests (
          tracking_id, name, phone, email, district, category, message, status, estimated_budget, ip_address
        ) VALUES (
          ${trackingId}, ${cleanName}, ${cleanPhone}, ${cleanEmail}, ${cleanDistrict},
          ${cleanCategory}, ${cleanMessage}, 'Yeni', ${cleanBudget}, ${ip}
        ) ON CONFLICT (tracking_id) DO NOTHING
        RETURNING tracking_id`;
        if (inserted.length > 0) {
          return { success: true, trackingId };
        }
      }
      throw new Error("tracking id collision");
    } catch (err: any) {
      if (err instanceof TalepRateLimitError) throw err;
      // Veritabanı ayrıntıları ziyaretçiye gösterilmez, yalnızca loglanır.
      console.error("[talepler] DB submit error:", err);
      throw new Error(
        "Talebiniz şu an kaydedilemedi. Lütfen biraz sonra tekrar deneyin veya bizi 0507 172 11 96 numarasından arayın.",
      );
    }
  });

// Fetch all customer requests - PROTECTED WITH ADMIN AUTH
export const getTaleplerServerFn = createServerFn({ method: "GET" })
  .middleware([adminAuthMiddleware])
  .handler(async (): Promise<{ talepler: TalepItem[] }> => {
    try {
      const { getSql } = await import("@/lib/db");
      const sql = await getSql();

      await sql`CREATE TABLE IF NOT EXISTS customer_requests (
        id SERIAL PRIMARY KEY,
        tracking_id TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT,
        district TEXT NOT NULL,
        category TEXT NOT NULL,
        message TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'Yeni',
        notes TEXT,
        estimated_budget TEXT,
        ip_address TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;

      const rows = await sql`
        SELECT * FROM customer_requests ORDER BY id DESC LIMIT 500
      `;

      if (rows && rows.length > 0) {
        return { talepler: rows.map(rowToTalep) };
      }
      return { talepler: [] };
    } catch (err) {
      console.error("[talepler] DB get error:", err);
      return { talepler: [] };
    }
  });

// Update Talep Status - PROTECTED WITH ADMIN AUTH
export const updateTalepStatusServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: { id: string; status: TalepStatus }) =>
    z.object({ id: z.string().min(1), status: z.string().min(1) }).parse(d),
  )
  .handler(async ({ data, context }): Promise<{ success: boolean }> => {
    const { id, status } = data;
    const { adminUser } = context;
    const { getRequest } = await import("@tanstack/react-start/server");
    const req = getRequest();

    try {
      const { getSql } = await import("@/lib/db");
      const sql = await getSql();

      await sql`
        UPDATE customer_requests 
        SET status = ${status}, updated_at = now() 
        WHERE tracking_id = ${id} OR id::text = ${id}
      `;

      await logAuditEvent({
        userId: adminUser.id,
        action: "TALEP_STATUS_UPDATED",
        entityType: "customer_request",
        entityId: id,
        details: { newStatus: status },
        req,
      });

      return { success: true };
    } catch (err) {
      console.error("[talepler] DB update status error:", err);
      throw new Error("Durum güncellenirken hata oluştu.");
    }
  });

// Update Talep Notes - PROTECTED WITH ADMIN AUTH
export const updateTalepNotesServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: { id: string; notes: string }) =>
    z.object({ id: z.string().min(1), notes: z.string().max(2000) }).parse(d),
  )
  .handler(async ({ data }): Promise<{ success: boolean }> => {
    const { id, notes } = data;
    const cleanNotes = sanitizeText(notes, 2000);

    try {
      const { getSql } = await import("@/lib/db");
      const sql = await getSql();

      await sql`
        UPDATE customer_requests 
        SET notes = ${cleanNotes}, updated_at = now() 
        WHERE tracking_id = ${id} OR id::text = ${id}
      `;

      return { success: true };
    } catch (err) {
      console.error("[talepler] DB update notes error:", err);
      throw new Error("Not güncellenirken hata oluştu.");
    }
  });

// Delete Talep - PROTECTED WITH ADMIN AUTH
export const deleteTalepServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: { id: string }) => z.object({ id: z.string().min(1) }).parse(d))
  .handler(async ({ data, context }): Promise<{ success: boolean }> => {
    const { id } = data;
    const { adminUser } = context;
    const { getRequest } = await import("@tanstack/react-start/server");
    const req = getRequest();

    try {
      const { getSql } = await import("@/lib/db");
      const sql = await getSql();

      await sql`
        DELETE FROM customer_requests 
        WHERE tracking_id = ${id} OR id::text = ${id}
      `;

      await logAuditEvent({
        userId: adminUser.id,
        action: "TALEP_DELETED",
        entityType: "customer_request",
        entityId: id,
        req,
      });

      return { success: true };
    } catch (err) {
      console.error("[talepler] DB delete error:", err);
      throw new Error("Talep silinirken hata oluştu.");
    }
  });
