-- 0005_business_management.sql
-- Parlak Isletme Yonetimi:
-- Customers, Suppliers, Orders, Receivables/Payables Ledger + Payment History, Calendar Events

CREATE TABLE IF NOT EXISTS biz_customers (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  address TEXT,
  notes TEXT,
  archived BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS biz_suppliers (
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
);

CREATE TABLE IF NOT EXISTS biz_orders (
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
);

CREATE TABLE IF NOT EXISTS biz_ledger (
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
);

CREATE TABLE IF NOT EXISTS biz_ledger_payments (
  id SERIAL PRIMARY KEY,
  ledger_id INTEGER NOT NULL REFERENCES biz_ledger(id) ON DELETE CASCADE,
  amount NUMERIC(12, 2) NOT NULL,
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_method TEXT NOT NULL DEFAULT 'Nakit',
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS biz_calendar_events (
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
);

CREATE INDEX IF NOT EXISTS biz_orders_customer_id_idx ON biz_orders(customer_id);
CREATE INDEX IF NOT EXISTS biz_ledger_type_idx ON biz_ledger(type);
CREATE INDEX IF NOT EXISTS biz_ledger_due_date_idx ON biz_ledger(due_date);
CREATE INDEX IF NOT EXISTS biz_ledger_payments_ledger_id_idx ON biz_ledger_payments(ledger_id);
CREATE INDEX IF NOT EXISTS biz_calendar_events_date_idx ON biz_calendar_events(event_date);
