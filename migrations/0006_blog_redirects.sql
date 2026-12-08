-- Blog yazısının adresi (slug) değiştiğinde ya da iki yazı birleştirildiğinde
-- eski adres yeni adrese 301 ile yönlendirilir; arama motorundaki değer kaybolmaz.
CREATE TABLE IF NOT EXISTS blog_redirects (
  from_slug TEXT PRIMARY KEY,
  to_slug TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- "Konya mutfak dolabı fiyatları" konusunda birbirinin kopyası iki yazı vardı.
-- Daha kapsamlı olan /blog/konya-mutfak-dolabi-fiyatlari tutulur; diğeri taslağa
-- alınır (silinmez, admin panelinden geri yayınlanabilir) ve eski adresi yönlendirilir.
INSERT INTO blog_redirects (from_slug, to_slug)
VALUES ('konya-mutfak-dolabi-fiyatlari-2026', 'konya-mutfak-dolabi-fiyatlari')
ON CONFLICT (from_slug) DO NOTHING;

UPDATE blog_posts
SET status = 'draft', updated_at = now()
WHERE slug = 'konya-mutfak-dolabi-fiyatlari-2026'
  AND EXISTS (SELECT 1 FROM blog_posts WHERE slug = 'konya-mutfak-dolabi-fiyatlari');
