import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { AdminSettings } from "@/lib/admin/adminStore";
import { adminAuthMiddleware } from "./security/auth";
import { logAuditEvent } from "./security/audit";
import { sanitizeText } from "./security/sanitize";

const DEFAULT_SETTINGS: AdminSettings = {
  phone: "0507 172 11 96",
  phoneRaw: "+905071721196",
  whatsapp: "https://wa.me/905071721196",
  email: "info@parlakmobilyadekorasyon.com",
  addressLines: ["Horozluhan Mah. Saraycık Sok. No:50", "Selçuklu / Konya"],
  workingHours: "Pazartesi - Cumartesi: 08:00 - 18:00, Pazar: Kapalı",
};

const SettingsSchema = z.object({
  phone: z.string().min(5).max(40),
  whatsapp: z.string().url().max(300),
  email: z.string().email().max(150),
  addressLines: z.array(z.string().max(200)).min(1).max(4),
  workingHours: z.string().min(3).max(150),
});

function parseAddressLines(val: unknown): string[] {
  if (Array.isArray(val)) return val.map(String);
  if (typeof val === "string") {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return parsed.map(String);
    } catch {
      return DEFAULT_SETTINGS.addressLines;
    }
  }
  return DEFAULT_SETTINGS.addressLines;
}

export const getSettingsServerFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<AdminSettings> => {
    try {
      const { getSql } = await import("@/lib/db");
      const sql = await getSql();

      await sql`CREATE TABLE IF NOT EXISTS site_settings (
        id TEXT PRIMARY KEY,
        phone TEXT NOT NULL,
        phone_raw TEXT NOT NULL,
        whatsapp TEXT NOT NULL,
        email TEXT NOT NULL,
        address_lines JSONB NOT NULL DEFAULT '[]'::jsonb,
        working_hours TEXT NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;

      const rows = await sql<{
        phone: string;
        phone_raw: string;
        whatsapp: string;
        email: string;
        address_lines: unknown;
        working_hours: string;
      }>`SELECT * FROM site_settings WHERE id = 'default' LIMIT 1`;

      if (rows && rows.length > 0) {
        const r = rows[0];
        return {
          phone: r.phone,
          phoneRaw: r.phone_raw,
          whatsapp: r.whatsapp,
          email: r.email,
          addressLines: parseAddressLines(r.address_lines),
          workingHours: r.working_hours,
        };
      }

      await sql`INSERT INTO site_settings (
        id, phone, phone_raw, whatsapp, email, address_lines, working_hours
      ) VALUES (
        'default',
        ${DEFAULT_SETTINGS.phone},
        ${DEFAULT_SETTINGS.phoneRaw},
        ${DEFAULT_SETTINGS.whatsapp},
        ${DEFAULT_SETTINGS.email},
        ${JSON.stringify(DEFAULT_SETTINGS.addressLines)}::jsonb,
        ${DEFAULT_SETTINGS.workingHours}
      ) ON CONFLICT (id) DO NOTHING`;

      return DEFAULT_SETTINGS;
    } catch (err) {
      console.warn("[settings] DB fetch fallback to defaults:", err);
      return DEFAULT_SETTINGS;
    }
  },
);

export const saveSettingsServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: unknown) => SettingsSchema.parse(d))
  .handler(async ({ data, context }): Promise<{ success: boolean; settings: AdminSettings }> => {
    const { adminUser } = context;
    const { getServerRequest } = await import("./security/cookies");
    const req = getServerRequest();

    const cleanPhone = sanitizeText(data.phone, 40);
    const digits = cleanPhone.replace(/\D/g, "");
    const cleanPhoneRaw = digits.startsWith("90")
      ? `+${digits}`
      : digits.startsWith("0")
        ? `+90${digits.slice(1)}`
        : `+${digits || "905071721196"}`;
    const cleanWhatsapp = sanitizeText(data.whatsapp, 300);
    const cleanEmail = sanitizeText(data.email, 150);
    const cleanAddressLines = data.addressLines.map((line) => sanitizeText(line, 200)).filter(Boolean);
    const cleanWorkingHours = sanitizeText(data.workingHours, 150);

    const updated: AdminSettings = {
      phone: cleanPhone,
      phoneRaw: cleanPhoneRaw,
      whatsapp: cleanWhatsapp,
      email: cleanEmail,
      addressLines: cleanAddressLines.length > 0 ? cleanAddressLines : DEFAULT_SETTINGS.addressLines,
      workingHours: cleanWorkingHours,
    };

    try {
      const { getSql } = await import("@/lib/db");
      const sql = await getSql();

      await sql`CREATE TABLE IF NOT EXISTS site_settings (
        id TEXT PRIMARY KEY,
        phone TEXT NOT NULL,
        phone_raw TEXT NOT NULL,
        whatsapp TEXT NOT NULL,
        email TEXT NOT NULL,
        address_lines JSONB NOT NULL DEFAULT '[]'::jsonb,
        working_hours TEXT NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )`;

      await sql`INSERT INTO site_settings (
        id, phone, phone_raw, whatsapp, email, address_lines, working_hours, updated_at
      ) VALUES (
        'default',
        ${updated.phone},
        ${updated.phoneRaw},
        ${updated.whatsapp},
        ${updated.email},
        ${JSON.stringify(updated.addressLines)}::jsonb,
        ${updated.workingHours},
        now()
      ) ON CONFLICT (id) DO UPDATE SET
        phone = EXCLUDED.phone,
        phone_raw = EXCLUDED.phone_raw,
        whatsapp = EXCLUDED.whatsapp,
        email = EXCLUDED.email,
        address_lines = EXCLUDED.address_lines,
        working_hours = EXCLUDED.working_hours,
        updated_at = now()
      `;

      await logAuditEvent({
        userId: adminUser.id,
        action: "SETTINGS_UPDATED",
        entityType: "site_settings",
        entityId: "default",
        details: { email: updated.email, phone: updated.phone },
        req,
      });

      return { success: true, settings: updated };
    } catch (err) {
      console.error("[settings] DB save error:", err);
      throw new Error("Ayarlar veritabanına kaydedilirken bir hata oluştu.");
    }
  });
