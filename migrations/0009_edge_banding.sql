-- 0009_edge_banding.sql
-- Kenar bantlama listeleri (İşletme Yönetimi)

CREATE TABLE IF NOT EXISTS biz_edge_lists (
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
);
