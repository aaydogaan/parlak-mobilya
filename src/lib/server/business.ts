import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { adminAuthMiddleware } from "./security/auth";
import { sanitizeText } from "./security/sanitize";

export interface BizCustomer {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  address: string | null;
  notes: string | null;
  archived: boolean;
  createdAt: string;
}

export interface BizSupplier {
  id: number;
  name: string;
  contactName: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
  archived: boolean;
  createdAt: string;
}

export type BizOrderStatus =
  | "Hazırlanıyor"
  | "Üretimde"
  | "Montajda"
  | "Teslim Edildi"
  | "İptal";

export interface BizOrder {
  id: number;
  customerId: number | null;
  customerName: string;
  productName: string;
  totalAmount: number;
  depositAmount: number;
  costAmount: number;
  deliveryDate: string | null;
  status: BizOrderStatus;
  notes: string | null;
  archived: boolean;
  createdAt: string;
}

export type BizLedgerType = "receivable" | "payable";
export type BizLedgerStatus = "Bekliyor" | "Kısmi Ödendi" | "Tamamlandı";

export interface BizLedgerPayment {
  id: number;
  ledgerId: number;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  note: string | null;
  createdAt: string;
}

export interface BizLedgerItem {
  id: number;
  type: BizLedgerType;
  customerId: number | null;
  supplierId: number | null;
  orderId: number | null;
  partyName: string;
  title: string;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  dueDate: string | null;
  status: BizLedgerStatus;
  notes: string | null;
  archived: boolean;
  createdAt: string;
  payments: BizLedgerPayment[];
}

export type BizCalendarCategory =
  | "Müşteri Görüşmesi"
  | "Ürün Teslimatı"
  | "Ödeme / Tahsilat"
  | "Sipariş Takibi"
  | "Önemli Hatırlatma"
  | "Genel Not";

export type BizPriority = "low" | "normal" | "high";
export type BizRecurrence = "none" | "monthly";

export interface BizCalendarEvent {
  id: number;
  title: string;
  description: string | null;
  eventDate: string;
  startTime: string | null;
  endTime: string | null;
  reminderMinutes: number | null;
  category: BizCalendarCategory;
  priority: BizPriority;
  customerId: number | null;
  orderId: number | null;
  ledgerId: number | null;
  recurrence: BizRecurrence;
  completed: boolean;
  archived: boolean;
  createdAt: string;
}

export interface BizDashboardBundle {
  customers: BizCustomer[];
  suppliers: BizSupplier[];
  orders: BizOrder[];
  receivables: BizLedgerItem[];
  payables: BizLedgerItem[];
  events: BizCalendarEvent[];
}

function toNum(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function toDateStr(v: unknown): string | null {
  if (!v) return null;
  if (typeof v === "string") return v.slice(0, 10);
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v).slice(0, 10);
}

let tablesReady = false;

async function ensureBusinessTables(
  sql: Awaited<ReturnType<typeof import("@/lib/db").getSql>>,
): Promise<void> {
  if (tablesReady) return;

  await sql`CREATE TABLE IF NOT EXISTS biz_customers (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    address TEXT,
    notes TEXT,
    archived BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;

  await sql`CREATE TABLE IF NOT EXISTS biz_suppliers (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    contact_name TEXT,
    phone TEXT,
    email TEXT,
    address TEXT,
    notes TEXT,
    archived BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;

  await sql`CREATE TABLE IF NOT EXISTS biz_orders (
    id SERIAL PRIMARY KEY,
    customer_id INTEGER REFERENCES biz_customers(id) ON DELETE SET NULL,
    customer_name TEXT NOT NULL,
    product_name TEXT NOT NULL,
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    deposit_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    delivery_date DATE,
    status TEXT NOT NULL DEFAULT 'Hazırlanıyor',
    notes TEXT,
    archived BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;

  await sql`ALTER TABLE biz_orders ADD COLUMN IF NOT EXISTS cost_amount NUMERIC(12, 2) NOT NULL DEFAULT 0`;

  await sql`CREATE TABLE IF NOT EXISTS biz_ledger (
    id SERIAL PRIMARY KEY,
    type TEXT NOT NULL CHECK (type IN ('receivable', 'payable')),
    customer_id INTEGER REFERENCES biz_customers(id) ON DELETE SET NULL,
    supplier_id INTEGER REFERENCES biz_suppliers(id) ON DELETE SET NULL,
    order_id INTEGER REFERENCES biz_orders(id) ON DELETE SET NULL,
    party_name TEXT NOT NULL,
    title TEXT NOT NULL,
    total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    paid_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    due_date DATE,
    status TEXT NOT NULL DEFAULT 'Bekliyor',
    notes TEXT,
    archived BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;

  await sql`CREATE TABLE IF NOT EXISTS biz_ledger_payments (
    id SERIAL PRIMARY KEY,
    ledger_id INTEGER NOT NULL REFERENCES biz_ledger(id) ON DELETE CASCADE,
    amount NUMERIC(12, 2) NOT NULL,
    payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
    payment_method TEXT NOT NULL DEFAULT 'Nakit',
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;

  await sql`CREATE TABLE IF NOT EXISTS biz_calendar_events (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    event_date DATE NOT NULL,
    start_time TEXT,
    end_time TEXT,
    reminder_minutes INTEGER,
    category TEXT NOT NULL DEFAULT 'Genel Not',
    priority TEXT NOT NULL DEFAULT 'normal',
    customer_id INTEGER REFERENCES biz_customers(id) ON DELETE SET NULL,
    order_id INTEGER REFERENCES biz_orders(id) ON DELETE SET NULL,
    ledger_id INTEGER REFERENCES biz_ledger(id) ON DELETE SET NULL,
    recurrence TEXT NOT NULL DEFAULT 'none',
    completed BOOLEAN NOT NULL DEFAULT false,
    archived BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;

  await sql`CREATE TABLE IF NOT EXISTS biz_edge_lists (
    id SERIAL PRIMARY KEY,
    customer_id INTEGER REFERENCES biz_customers(id) ON DELETE SET NULL,
    order_id INTEGER REFERENCES biz_orders(id) ON DELETE SET NULL,
    customer_name TEXT NOT NULL,
    list_date DATE NOT NULL DEFAULT CURRENT_DATE,
    pvc_color TEXT,
    pvc_thickness TEXT,
    unit TEXT NOT NULL DEFAULT 'mm',
    notes TEXT,
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`;

  tablesReady = true;
}

async function fetchFullBundle(): Promise<BizDashboardBundle> {
  const { getSql } = await import("@/lib/db");
  const sql = await getSql();
  await ensureBusinessTables(sql);

  const [customerRows, supplierRows, orderRows, ledgerRows, paymentRows, eventRows] =
    await Promise.all([
      sql`SELECT * FROM biz_customers ORDER BY id DESC`,
      sql`SELECT * FROM biz_suppliers ORDER BY id DESC`,
      sql`SELECT * FROM biz_orders ORDER BY id DESC`,
      sql`SELECT * FROM biz_ledger ORDER BY id DESC`,
      sql`SELECT * FROM biz_ledger_payments ORDER BY payment_date DESC, id DESC`,
      sql`SELECT * FROM biz_calendar_events ORDER BY event_date ASC, start_time ASC NULLS LAST, id DESC`,
    ]);

  const paymentsByLedger = new Map<number, BizLedgerPayment[]>();
  for (const r of paymentRows) {
    const lid = Number(r.ledger_id);
    const list = paymentsByLedger.get(lid) ?? [];
    list.push({
      id: Number(r.id),
      ledgerId: lid,
      amount: toNum(r.amount),
      paymentDate: toDateStr(r.payment_date) || new Date().toISOString().slice(0, 10),
      paymentMethod: String(r.payment_method || "Nakit"),
      note: r.note ? String(r.note) : null,
      createdAt: String(r.created_at),
    });
    paymentsByLedger.set(lid, list);
  }

  const customers: BizCustomer[] = customerRows.map((r: any) => ({
    id: Number(r.id),
    name: String(r.name),
    phone: String(r.phone),
    email: r.email ? String(r.email) : null,
    address: r.address ? String(r.address) : null,
    notes: r.notes ? String(r.notes) : null,
    archived: Boolean(r.archived),
    createdAt: String(r.created_at),
  }));

  const suppliers: BizSupplier[] = supplierRows.map((r: any) => ({
    id: Number(r.id),
    name: String(r.name),
    contactName: r.contact_name ? String(r.contact_name) : null,
    phone: r.phone ? String(r.phone) : null,
    email: r.email ? String(r.email) : null,
    address: r.address ? String(r.address) : null,
    notes: r.notes ? String(r.notes) : null,
    archived: Boolean(r.archived),
    createdAt: String(r.created_at),
  }));

  const orders: BizOrder[] = orderRows.map((r: any) => ({
    id: Number(r.id),
    customerId: r.customer_id ? Number(r.customer_id) : null,
    customerName: String(r.customer_name),
    productName: String(r.product_name),
    totalAmount: toNum(r.total_amount),
    depositAmount: toNum(r.deposit_amount),
    costAmount: toNum(r.cost_amount),
    deliveryDate: toDateStr(r.delivery_date),
    status: (r.status as BizOrderStatus) || "Hazırlanıyor",
    notes: r.notes ? String(r.notes) : null,
    archived: Boolean(r.archived),
    createdAt: String(r.created_at),
  }));

  const receivables: BizLedgerItem[] = [];
  const payables: BizLedgerItem[] = [];

  for (const r of ledgerRows as any[]) {
    const id = Number(r.id);
    const totalAmount = toNum(r.total_amount);
    const paidAmount = toNum(r.paid_amount);
    const item: BizLedgerItem = {
      id,
      type: r.type === "payable" ? "payable" : "receivable",
      customerId: r.customer_id ? Number(r.customer_id) : null,
      supplierId: r.supplier_id ? Number(r.supplier_id) : null,
      orderId: r.order_id ? Number(r.order_id) : null,
      partyName: String(r.party_name),
      title: String(r.title),
      totalAmount,
      paidAmount,
      remainingAmount: Math.max(0, totalAmount - paidAmount),
      dueDate: toDateStr(r.due_date),
      status: (r.status as BizLedgerStatus) || "Bekliyor",
      notes: r.notes ? String(r.notes) : null,
      archived: Boolean(r.archived),
      createdAt: String(r.created_at),
      payments: paymentsByLedger.get(id) ?? [],
    };
    if (item.type === "payable") payables.push(item);
    else receivables.push(item);
  }

  const events: BizCalendarEvent[] = eventRows.map((r: any) => ({
    id: Number(r.id),
    title: String(r.title),
    description: r.description ? String(r.description) : null,
    eventDate: toDateStr(r.event_date) || new Date().toISOString().slice(0, 10),
    startTime: r.start_time ? String(r.start_time) : null,
    endTime: r.end_time ? String(r.end_time) : null,
    reminderMinutes: r.reminder_minutes !== null && r.reminder_minutes !== undefined ? Number(r.reminder_minutes) : null,
    category: (r.category as BizCalendarCategory) || "Genel Not",
    priority: (r.priority as BizPriority) || "normal",
    customerId: r.customer_id ? Number(r.customer_id) : null,
    orderId: r.order_id ? Number(r.order_id) : null,
    ledgerId: r.ledger_id ? Number(r.ledger_id) : null,
    recurrence: (r.recurrence as BizRecurrence) || "none",
    completed: Boolean(r.completed),
    archived: Boolean(r.archived),
    createdAt: String(r.created_at),
  }));

  return { customers, suppliers, orders, receivables, payables, events };
}

async function recalculateLedger(
  sql: Awaited<ReturnType<typeof import("@/lib/db").getSql>>,
  ledgerId: number,
): Promise<void> {
  const ledgerRows = await sql<{ total_amount: string }>`
    SELECT total_amount FROM biz_ledger WHERE id = ${ledgerId} LIMIT 1
  `;
  if (!ledgerRows || ledgerRows.length === 0) return;

  const totalAmount = toNum(ledgerRows[0].total_amount);
  const sumRows = await sql<{ paid: string }>`
    SELECT COALESCE(SUM(amount), 0) AS paid FROM biz_ledger_payments WHERE ledger_id = ${ledgerId}
  `;
  const paidAmount = toNum(sumRows[0]?.paid ?? 0);

  let status: BizLedgerStatus = "Bekliyor";
  if (paidAmount >= totalAmount && totalAmount > 0) {
    status = "Tamamlandı";
  } else if (paidAmount > 0) {
    status = "Kısmi Ödendi";
  }

  await sql`
    UPDATE biz_ledger
    SET paid_amount = ${paidAmount}, status = ${status}, updated_at = now()
    WHERE id = ${ledgerId}
  `;

  if (status === "Tamamlandı") {
    await sql`
      UPDATE biz_calendar_events
      SET completed = true, updated_at = now()
      WHERE ledger_id = ${ledgerId}
    `;
  }
}

export const getBizBundleServerFn = createServerFn({ method: "GET" })
  .middleware([adminAuthMiddleware])
  .handler(async (): Promise<BizDashboardBundle> => {
    return fetchFullBundle();
  });

const CustomerInputSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(2).max(160),
  phone: z.string().trim().min(5).max(40),
  email: z.string().trim().max(150).optional().nullable(),
  address: z.string().trim().max(400).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
});

export const saveBizCustomerServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: unknown) => CustomerInputSchema.parse(d))
  .handler(async ({ data }): Promise<BizDashboardBundle> => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    await ensureBusinessTables(sql);

    const name = sanitizeText(data.name, 160);
    const phone = sanitizeText(data.phone, 40);
    const email = data.email ? sanitizeText(data.email, 150) : null;
    const address = data.address ? sanitizeText(data.address, 400) : null;
    const notes = data.notes ? sanitizeText(data.notes, 2000) : null;

    if (data.id) {
      await sql`
        UPDATE biz_customers
        SET name = ${name}, phone = ${phone}, email = ${email}, address = ${address}, notes = ${notes}, updated_at = now()
        WHERE id = ${data.id}
      `;
      await sql`UPDATE biz_orders SET customer_name = ${name}, updated_at = now() WHERE customer_id = ${data.id}`;
      await sql`UPDATE biz_ledger SET party_name = ${name}, updated_at = now() WHERE customer_id = ${data.id}`;
      await sql`UPDATE biz_edge_lists SET customer_name = ${name}, updated_at = now() WHERE customer_id = ${data.id}`;
    } else {
      await sql`
        INSERT INTO biz_customers (name, phone, email, address, notes)
        VALUES (${name}, ${phone}, ${email}, ${address}, ${notes})
      `;
    }

    return fetchFullBundle();
  });

export const archiveBizCustomerServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: unknown) => z.object({ id: z.number().int().positive(), archived: z.boolean() }).parse(d))
  .handler(async ({ data }): Promise<BizDashboardBundle> => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    await ensureBusinessTables(sql);
    await sql`UPDATE biz_customers SET archived = ${data.archived}, updated_at = now() WHERE id = ${data.id}`;
    return fetchFullBundle();
  });

export const deleteBizCustomerServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: unknown) => z.object({ id: z.number().int().positive() }).parse(d))
  .handler(async ({ data }): Promise<BizDashboardBundle> => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    await ensureBusinessTables(sql);
    await sql`DELETE FROM biz_customers WHERE id = ${data.id}`;
    return fetchFullBundle();
  });

const SupplierInputSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(2).max(160),
  contactName: z.string().trim().max(160).optional().nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  email: z.string().trim().max(150).optional().nullable(),
  address: z.string().trim().max(400).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
});

export const saveBizSupplierServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: unknown) => SupplierInputSchema.parse(d))
  .handler(async ({ data }): Promise<BizDashboardBundle> => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    await ensureBusinessTables(sql);

    const name = sanitizeText(data.name, 160);
    const contactName = data.contactName ? sanitizeText(data.contactName, 160) : null;
    const phone = data.phone ? sanitizeText(data.phone, 40) : null;
    const email = data.email ? sanitizeText(data.email, 150) : null;
    const address = data.address ? sanitizeText(data.address, 400) : null;
    const notes = data.notes ? sanitizeText(data.notes, 2000) : null;

    if (data.id) {
      await sql`
        UPDATE biz_suppliers
        SET name = ${name}, contact_name = ${contactName}, phone = ${phone}, email = ${email}, address = ${address}, notes = ${notes}, updated_at = now()
        WHERE id = ${data.id}
      `;
      await sql`UPDATE biz_ledger SET party_name = ${name}, updated_at = now() WHERE supplier_id = ${data.id}`;
    } else {
      await sql`
        INSERT INTO biz_suppliers (name, contact_name, phone, email, address, notes)
        VALUES (${name}, ${contactName}, ${phone}, ${email}, ${address}, ${notes})
      `;
    }

    return fetchFullBundle();
  });

export const archiveBizSupplierServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: unknown) => z.object({ id: z.number().int().positive(), archived: z.boolean() }).parse(d))
  .handler(async ({ data }): Promise<BizDashboardBundle> => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    await ensureBusinessTables(sql);
    await sql`UPDATE biz_suppliers SET archived = ${data.archived}, updated_at = now() WHERE id = ${data.id}`;
    return fetchFullBundle();
  });

export const deleteBizSupplierServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: unknown) => z.object({ id: z.number().int().positive() }).parse(d))
  .handler(async ({ data }): Promise<BizDashboardBundle> => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    await ensureBusinessTables(sql);
    await sql`DELETE FROM biz_suppliers WHERE id = ${data.id}`;
    return fetchFullBundle();
  });

const OrderInputSchema = z.object({
  id: z.number().int().positive().optional(),
  customerId: z.number().int().positive().optional().nullable(),
  customerName: z.string().trim().min(2).max(160),
  productName: z.string().trim().min(2).max(240),
  totalAmount: z.number().min(0),
  depositAmount: z.number().min(0).default(0),
  costAmount: z.number().min(0).default(0),
  deliveryDate: z.string().trim().max(20).optional().nullable(),
  dueDate: z.string().trim().max(20).optional().nullable(),
  status: z.enum(["Hazırlanıyor", "Üretimde", "Montajda", "Teslim Edildi", "İptal"]).default("Hazırlanıyor"),
  notes: z.string().trim().max(2000).optional().nullable(),
  addToCalendar: z.boolean().optional(),
});

export const saveBizOrderServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: unknown) => OrderInputSchema.parse(d))
  .handler(async ({ data }): Promise<BizDashboardBundle> => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    await ensureBusinessTables(sql);

    const customerName = sanitizeText(data.customerName, 160);
    const productName = sanitizeText(data.productName, 240);
    const notes = data.notes ? sanitizeText(data.notes, 2000) : null;
    const deliveryDate = data.deliveryDate && /^\d{4}-\d{2}-\d{2}$/.test(data.deliveryDate) ? data.deliveryDate : null;
    const dueDate = data.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(data.dueDate) ? data.dueDate : deliveryDate;

    if (data.id) {
      await sql`
        UPDATE biz_orders
        SET customer_id = ${data.customerId ?? null},
            customer_name = ${customerName},
            product_name = ${productName},
            total_amount = ${data.totalAmount},
            deposit_amount = ${data.depositAmount},
            cost_amount = ${data.costAmount},
            delivery_date = ${deliveryDate},
            status = ${data.status},
            notes = ${notes},
            updated_at = now()
        WHERE id = ${data.id}
      `;

      // Sync linked receivable ledger entry if it exists, or create it if totalAmount > 0
      const linkedLedgers = await sql<{ id: number }>`
        SELECT id FROM biz_ledger WHERE order_id = ${data.id} LIMIT 1
      `;
      if (linkedLedgers && linkedLedgers.length > 0) {
        const lid = Number(linkedLedgers[0].id);
        await sql`
          UPDATE biz_ledger
          SET customer_id = ${data.customerId ?? null},
              party_name = ${customerName},
              title = ${productName},
              total_amount = ${data.totalAmount},
              due_date = COALESCE(${dueDate}, due_date),
              notes = ${notes},
              updated_at = now()
          WHERE id = ${lid}
        `;
        await recalculateLedger(sql, lid);
      } else if (data.totalAmount > 0) {
        const initialStatus: BizLedgerStatus =
          data.depositAmount >= data.totalAmount
            ? "Tamamlandı"
            : data.depositAmount > 0
              ? "Kısmi Ödendi"
              : "Bekliyor";
        const ledgerInserted = await sql<{ id: number }>`
          INSERT INTO biz_ledger (type, customer_id, order_id, party_name, title, total_amount, paid_amount, due_date, status, notes)
          VALUES ('receivable', ${data.customerId ?? null}, ${data.id}, ${customerName}, ${productName}, ${data.totalAmount}, ${data.depositAmount}, ${dueDate}, ${initialStatus}, ${notes})
          RETURNING id
        `;
        const lid = Number(ledgerInserted[0].id);
        if (data.depositAmount > 0) {
          await sql`
            INSERT INTO biz_ledger_payments (ledger_id, amount, payment_date, payment_method, note)
            VALUES (${lid}, ${data.depositAmount}, CURRENT_DATE, 'Kapora', 'Sipariş kaporası')
          `;
        }
      }
    } else {
      const inserted = await sql<{ id: number }>`
        INSERT INTO biz_orders (customer_id, customer_name, product_name, total_amount, deposit_amount, cost_amount, delivery_date, status, notes)
        VALUES (${data.customerId ?? null}, ${customerName}, ${productName}, ${data.totalAmount}, ${data.depositAmount}, ${data.costAmount}, ${deliveryDate}, ${data.status}, ${notes})
        RETURNING id
      `;
      const orderId = Number(inserted[0].id);

      // Automatically link receivable ledger entry if totalAmount > 0
      if (data.totalAmount > 0) {
        const initialStatus: BizLedgerStatus =
          data.depositAmount >= data.totalAmount
            ? "Tamamlandı"
            : data.depositAmount > 0
              ? "Kısmi Ödendi"
              : "Bekliyor";

        const ledgerInserted = await sql<{ id: number }>`
          INSERT INTO biz_ledger (type, customer_id, order_id, party_name, title, total_amount, paid_amount, due_date, status, notes)
          VALUES ('receivable', ${data.customerId ?? null}, ${orderId}, ${customerName}, ${productName}, ${data.totalAmount}, ${data.depositAmount}, ${dueDate}, ${initialStatus}, ${notes})
          RETURNING id
        `;
        const ledgerId = Number(ledgerInserted[0].id);

        if (data.depositAmount > 0) {
          await sql`
            INSERT INTO biz_ledger_payments (ledger_id, amount, payment_date, payment_method, note)
            VALUES (${ledgerId}, ${data.depositAmount}, CURRENT_DATE, 'Kapora', 'Sipariş kaporası')
          `;
        }
      }

      if (data.addToCalendar && deliveryDate) {
        await sql`
          INSERT INTO biz_calendar_events (title, description, event_date, start_time, category, priority, customer_id, order_id)
          VALUES (${`Teslimat: ${customerName}`}, ${productName}, ${deliveryDate}, '10:00', 'Ürün Teslimatı', 'high', ${data.customerId ?? null}, ${orderId})
        `;
      }
    }

    return fetchFullBundle();
  });

export const updateBizOrderStatusServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: unknown) =>
    z.object({
      id: z.number().int().positive(),
      status: z.enum(["Hazırlanıyor", "Üretimde", "Montajda", "Teslim Edildi", "İptal"]),
    }).parse(d),
  )
  .handler(async ({ data }): Promise<BizDashboardBundle> => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    await ensureBusinessTables(sql);
    await sql`UPDATE biz_orders SET status = ${data.status}, updated_at = now() WHERE id = ${data.id}`;
    return fetchFullBundle();
  });

export const archiveBizOrderServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: unknown) => z.object({ id: z.number().int().positive(), archived: z.boolean() }).parse(d))
  .handler(async ({ data }): Promise<BizDashboardBundle> => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    await ensureBusinessTables(sql);
    await sql`UPDATE biz_orders SET archived = ${data.archived}, updated_at = now() WHERE id = ${data.id}`;
    return fetchFullBundle();
  });

export const deleteBizOrderServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: unknown) => z.object({ id: z.number().int().positive() }).parse(d))
  .handler(async ({ data }): Promise<BizDashboardBundle> => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    await ensureBusinessTables(sql);
    await sql`DELETE FROM biz_orders WHERE id = ${data.id}`;
    return fetchFullBundle();
  });

const LedgerInputSchema = z.object({
  id: z.number().int().positive().optional(),
  type: z.enum(["receivable", "payable"]),
  customerId: z.number().int().positive().optional().nullable(),
  supplierId: z.number().int().positive().optional().nullable(),
  partyName: z.string().trim().min(2).max(160),
  title: z.string().trim().min(2).max(240),
  totalAmount: z.number().positive(),
  initialPaidAmount: z.number().min(0).optional(),
  dueDate: z.string().trim().max(20).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
  addReminder: z.boolean().optional(),
});

export const saveBizLedgerServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: unknown) => LedgerInputSchema.parse(d))
  .handler(async ({ data }): Promise<BizDashboardBundle> => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    await ensureBusinessTables(sql);

    const partyName = sanitizeText(data.partyName, 160);
    const title = sanitizeText(data.title, 240);
    const notes = data.notes ? sanitizeText(data.notes, 2000) : null;
    const dueDate = data.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(data.dueDate) ? data.dueDate : null;

    if (data.id) {
      await sql`
        UPDATE biz_ledger
        SET customer_id = ${data.customerId ?? null},
            supplier_id = ${data.supplierId ?? null},
            party_name = ${partyName},
            title = ${title},
            total_amount = ${data.totalAmount},
            due_date = ${dueDate},
            notes = ${notes},
            updated_at = now()
        WHERE id = ${data.id}
      `;
      await recalculateLedger(sql, data.id);
    } else {
      const initialPaid = Math.min(data.initialPaidAmount ?? 0, data.totalAmount);
      const inserted = await sql<{ id: number }>`
        INSERT INTO biz_ledger (type, customer_id, supplier_id, party_name, title, total_amount, paid_amount, due_date, status, notes)
        VALUES (${data.type}, ${data.customerId ?? null}, ${data.supplierId ?? null}, ${partyName}, ${title}, ${data.totalAmount}, ${initialPaid}, ${dueDate}, 'Bekliyor', ${notes})
        RETURNING id
      `;
      const ledgerId = Number(inserted[0].id);

      if (initialPaid > 0) {
        await sql`
          INSERT INTO biz_ledger_payments (ledger_id, amount, payment_date, payment_method, note)
          VALUES (${ledgerId}, ${initialPaid}, CURRENT_DATE, 'Nakit', 'İlk ödeme / kapora')
        `;
      }
      await recalculateLedger(sql, ledgerId);

      if (data.addReminder && dueDate) {
        const label =
          data.type === "payable"
            ? `Ödeme: ${partyName} (${data.totalAmount.toLocaleString("tr-TR")} ₺)`
            : `Tahsilat: ${partyName} (${data.totalAmount.toLocaleString("tr-TR")} ₺)`;
        await sql`
          INSERT INTO biz_calendar_events (title, description, event_date, start_time, category, priority, customer_id, ledger_id)
          VALUES (${label}, ${title}, ${dueDate}, '09:00', 'Ödeme / Tahsilat', 'high', ${data.customerId ?? null}, ${ledgerId})
        `;
      }
    }

    return fetchFullBundle();
  });

export const archiveBizLedgerServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: unknown) => z.object({ id: z.number().int().positive(), archived: z.boolean() }).parse(d))
  .handler(async ({ data }): Promise<BizDashboardBundle> => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    await ensureBusinessTables(sql);
    await sql`UPDATE biz_ledger SET archived = ${data.archived}, updated_at = now() WHERE id = ${data.id}`;
    return fetchFullBundle();
  });

export const deleteBizLedgerServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: unknown) => z.object({ id: z.number().int().positive() }).parse(d))
  .handler(async ({ data }): Promise<BizDashboardBundle> => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    await ensureBusinessTables(sql);
    await sql`DELETE FROM biz_ledger WHERE id = ${data.id}`;
    return fetchFullBundle();
  });

const PaymentInputSchema = z.object({
  ledgerId: z.number().int().positive(),
  amount: z.number().positive(),
  paymentDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
  paymentMethod: z.string().trim().min(2).max(60).default("Nakit"),
  note: z.string().trim().max(500).optional().nullable(),
});

export const addBizLedgerPaymentServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: unknown) => PaymentInputSchema.parse(d))
  .handler(async ({ data }): Promise<BizDashboardBundle> => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    await ensureBusinessTables(sql);

    const method = sanitizeText(data.paymentMethod, 60);
    const note = data.note ? sanitizeText(data.note, 500) : null;

    await sql`
      INSERT INTO biz_ledger_payments (ledger_id, amount, payment_date, payment_method, note)
      VALUES (${data.ledgerId}, ${data.amount}, ${data.paymentDate}, ${method}, ${note})
    `;
    await recalculateLedger(sql, data.ledgerId);

    return fetchFullBundle();
  });

const PaymentUpdateSchema = z.object({
  paymentId: z.number().int().positive(),
  ledgerId: z.number().int().positive(),
  amount: z.number().positive(),
  paymentDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
  paymentMethod: z.string().trim().min(2).max(60).default("Nakit"),
  note: z.string().trim().max(500).optional().nullable(),
});

export const updateBizLedgerPaymentServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: unknown) => PaymentUpdateSchema.parse(d))
  .handler(async ({ data }): Promise<BizDashboardBundle> => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    await ensureBusinessTables(sql);

    const method = sanitizeText(data.paymentMethod, 60);
    const note = data.note ? sanitizeText(data.note, 500) : null;

    await sql`
      UPDATE biz_ledger_payments
      SET amount = ${data.amount},
          payment_date = ${data.paymentDate},
          payment_method = ${method},
          note = ${note}
      WHERE id = ${data.paymentId} AND ledger_id = ${data.ledgerId}
    `;
    await recalculateLedger(sql, data.ledgerId);

    return fetchFullBundle();
  });

export const deleteBizLedgerPaymentServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: unknown) => z.object({ paymentId: z.number().int().positive(), ledgerId: z.number().int().positive() }).parse(d))
  .handler(async ({ data }): Promise<BizDashboardBundle> => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    await ensureBusinessTables(sql);

    await sql`DELETE FROM biz_ledger_payments WHERE id = ${data.paymentId} AND ledger_id = ${data.ledgerId}`;
    await recalculateLedger(sql, data.ledgerId);

    return fetchFullBundle();
  });

const CalendarEventSchema = z.object({
  id: z.number().int().positive().optional(),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).optional().nullable(),
  eventDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().trim().max(10).optional().nullable(),
  endTime: z.string().trim().max(10).optional().nullable(),
  reminderMinutes: z.number().int().min(0).max(10080).optional().nullable(),
  category: z.enum([
    "Müşteri Görüşmesi",
    "Ürün Teslimatı",
    "Ödeme / Tahsilat",
    "Sipariş Takibi",
    "Önemli Hatırlatma",
    "Genel Not",
  ]),
  priority: z.enum(["low", "normal", "high"]).default("normal"),
  customerId: z.number().int().positive().optional().nullable(),
  recurrence: z.enum(["none", "monthly"]).default("none"),
  completed: z.boolean().optional(),
});

export const saveBizCalendarEventServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: unknown) => CalendarEventSchema.parse(d))
  .handler(async ({ data }): Promise<BizDashboardBundle> => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    await ensureBusinessTables(sql);

    const title = sanitizeText(data.title, 200);
    const description = data.description ? sanitizeText(data.description, 2000) : null;
    const startTime = data.startTime ? sanitizeText(data.startTime, 10) : null;
    const endTime = data.endTime ? sanitizeText(data.endTime, 10) : null;

    if (data.id) {
      await sql`
        UPDATE biz_calendar_events
        SET title = ${title},
            description = ${description},
            event_date = ${data.eventDate},
            start_time = ${startTime},
            end_time = ${endTime},
            reminder_minutes = ${data.reminderMinutes ?? null},
            category = ${data.category},
            priority = ${data.priority},
            customer_id = ${data.customerId ?? null},
            recurrence = ${data.recurrence},
            completed = ${data.completed ?? false},
            updated_at = now()
        WHERE id = ${data.id}
      `;
    } else {
      await sql`
        INSERT INTO biz_calendar_events (
          title, description, event_date, start_time, end_time, reminder_minutes,
          category, priority, customer_id, recurrence, completed
        ) VALUES (
          ${title}, ${description}, ${data.eventDate}, ${startTime}, ${endTime}, ${data.reminderMinutes ?? null},
          ${data.category}, ${data.priority}, ${data.customerId ?? null}, ${data.recurrence}, ${data.completed ?? false}
        )
      `;
    }

    return fetchFullBundle();
  });

export const toggleBizCalendarEventServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: unknown) => z.object({ id: z.number().int().positive(), completed: z.boolean() }).parse(d))
  .handler(async ({ data }): Promise<BizDashboardBundle> => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    await ensureBusinessTables(sql);

    await sql`UPDATE biz_calendar_events SET completed = ${data.completed}, updated_at = now() WHERE id = ${data.id}`;

    // If completing a monthly recurring task, automatically schedule next month's occurrence
    if (data.completed) {
      const rows = await sql<any>`SELECT * FROM biz_calendar_events WHERE id = ${data.id} LIMIT 1`;
      const ev = rows[0];
      if (ev && ev.recurrence === "monthly") {
        const curDate = toDateStr(ev.event_date);
        if (curDate) {
          const d = new Date(`${curDate}T12:00:00Z`);
          d.setUTCMonth(d.getUTCMonth() + 1);
          const nextDate = d.toISOString().slice(0, 10);
          await sql`
            INSERT INTO biz_calendar_events (
              title, description, event_date, start_time, end_time, reminder_minutes,
              category, priority, customer_id, recurrence, completed
            ) VALUES (
              ${ev.title}, ${ev.description}, ${nextDate}, ${ev.start_time}, ${ev.end_time}, ${ev.reminder_minutes},
              ${ev.category}, ${ev.priority}, ${ev.customer_id}, 'monthly', false
            )
          `;
        }
      }
    }

    return fetchFullBundle();
  });

export const archiveBizCalendarEventServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: unknown) => z.object({ id: z.number().int().positive(), archived: z.boolean() }).parse(d))
  .handler(async ({ data }): Promise<BizDashboardBundle> => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    await ensureBusinessTables(sql);
    await sql`UPDATE biz_calendar_events SET archived = ${data.archived}, updated_at = now() WHERE id = ${data.id}`;
    return fetchFullBundle();
  });

export const deleteBizCalendarEventServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: unknown) => z.object({ id: z.number().int().positive() }).parse(d))
  .handler(async ({ data }): Promise<BizDashboardBundle> => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    await ensureBusinessTables(sql);
    await sql`DELETE FROM biz_calendar_events WHERE id = ${data.id}`;
    return fetchFullBundle();
  });

export type BizEdgeUnit = "mm" | "cm";

export interface BizEdgeItem {
  boy: number | null;
  en: number | null;
  adet: number | null;
  /** Bant çekilecek kenarlar, kâğıttaki sırayla: Boy, En, Boy, En */
  bant: [boolean, boolean, boolean, boolean];
}

export interface BizEdgeList {
  id: number;
  customerId: number | null;
  orderId: number | null;
  customerName: string;
  listDate: string;
  pvcColor: string | null;
  pvcThickness: string | null;
  unit: BizEdgeUnit;
  notes: string | null;
  items: BizEdgeItem[];
}

async function fetchEdgeLists(
  sql: Awaited<ReturnType<typeof import("@/lib/db").getSql>>,
): Promise<BizEdgeList[]> {
  const rows = await sql<any>`SELECT * FROM biz_edge_lists ORDER BY list_date DESC, id DESC`;
  return rows.map((r) => ({
    id: Number(r.id),
    customerId: r.customer_id ? Number(r.customer_id) : null,
    orderId: r.order_id ? Number(r.order_id) : null,
    customerName: String(r.customer_name),
    listDate: toDateStr(r.list_date) || "",
    pvcColor: r.pvc_color ? String(r.pvc_color) : null,
    pvcThickness: r.pvc_thickness ? String(r.pvc_thickness) : null,
    unit: r.unit === "cm" ? "cm" : "mm",
    notes: r.notes ? String(r.notes) : null,
    items: (typeof r.items === "string" ? JSON.parse(r.items) : r.items) as BizEdgeItem[],
  }));
}

export const getBizEdgeListsServerFn = createServerFn({ method: "GET" })
  .middleware([adminAuthMiddleware])
  .handler(async (): Promise<BizEdgeList[]> => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    await ensureBusinessTables(sql);
    return fetchEdgeLists(sql);
  });

const EdgeMeasureSchema = z.number().positive().max(99999).nullable();

const EdgeListInputSchema = z.object({
  id: z.number().int().positive().optional(),
  customerId: z.number().int().positive().nullable(),
  orderId: z.number().int().positive().nullable(),
  customerName: z.string().trim().min(2).max(160),
  listDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  pvcColor: z.string().trim().max(120).nullable(),
  pvcThickness: z.string().trim().max(60).nullable(),
  unit: z.enum(["mm", "cm"]),
  notes: z.string().trim().max(300).nullable(),
  items: z
    .array(
      z.object({
        boy: EdgeMeasureSchema,
        en: EdgeMeasureSchema,
        adet: z.number().int().positive().max(99999).nullable(),
        bant: z.tuple([z.boolean(), z.boolean(), z.boolean(), z.boolean()]),
      }),
    )
    .min(1)
    .max(700),
});

export const saveBizEdgeListServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: unknown) => EdgeListInputSchema.parse(d))
  .handler(async ({ data }): Promise<{ id: number; lists: BizEdgeList[] }> => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    await ensureBusinessTables(sql);

    const customerName = sanitizeText(data.customerName, 160);
    const pvcColor = data.pvcColor ? sanitizeText(data.pvcColor, 120) : null;
    const pvcThickness = data.pvcThickness ? sanitizeText(data.pvcThickness, 60) : null;
    const notes = data.notes ? sanitizeText(data.notes, 300) : null;
    const items = JSON.stringify(data.items);

    const saved = data.id
      ? await sql<{ id: number }>`
          UPDATE biz_edge_lists
          SET customer_id = ${data.customerId}, order_id = ${data.orderId}, customer_name = ${customerName},
              list_date = ${data.listDate}, pvc_color = ${pvcColor}, pvc_thickness = ${pvcThickness},
              unit = ${data.unit}, notes = ${notes}, items = ${items}::jsonb, updated_at = now()
          WHERE id = ${data.id}
          RETURNING id
        `
      : await sql<{ id: number }>`
          INSERT INTO biz_edge_lists (customer_id, order_id, customer_name, list_date, pvc_color, pvc_thickness, unit, notes, items)
          VALUES (${data.customerId}, ${data.orderId}, ${customerName}, ${data.listDate}, ${pvcColor}, ${pvcThickness}, ${data.unit}, ${notes}, ${items}::jsonb)
          RETURNING id
        `;
    if (saved.length === 0) throw new Error("Bu liste bulunamadı, silinmiş olabilir.");

    return { id: Number(saved[0].id), lists: await fetchEdgeLists(sql) };
  });

export const deleteBizEdgeListServerFn = createServerFn({ method: "POST" })
  .middleware([adminAuthMiddleware])
  .validator((d: unknown) => z.object({ id: z.number().int().positive() }).parse(d))
  .handler(async ({ data }): Promise<BizEdgeList[]> => {
    const { getSql } = await import("@/lib/db");
    const sql = await getSql();
    await ensureBusinessTables(sql);
    await sql`DELETE FROM biz_edge_lists WHERE id = ${data.id}`;
    return fetchEdgeLists(sql);
  });