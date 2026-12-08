-- Hizmet sayfalarının başlık/açıklamalarını hedef aramalara göre günceller
-- (Konya mutfak dolabı, Konya gardırop, Konya anahtar teslim…).
-- Yalnızca başlık hâlâ eski varsayılan değerdeyse günceller; panelden elle
-- değiştirilmiş başlıklara dokunmaz. Tablo henüz yoksa (ilk kurulum) atlanır.
DO $$
BEGIN
  IF to_regclass('public.projects') IS NULL THEN
    RETURN;
  END IF;
  UPDATE projects SET meta_title = 'Konya Mutfak Dolabı Modelleri ve Fiyatları | Parlak Mobilya', meta_desc = 'Konya mutfak dolabı modelleri: lake, akrilik ve membran kapaklı, özel ölçü üretim ve montaj. 1984''ten beri Selçuklu atölyemizde, ücretsiz keşif.', updated_at = now()
    WHERE slug = 'konya-mutfak-dolaplari' AND meta_title = 'Mutfak Dolabı Modelleri - Parlak Mobilya ve Dekorasyon';
  UPDATE projects SET meta_title = 'Konya Gardırop ve Gömme Dolap Modelleri | Parlak Mobilya', meta_desc = 'Konya gardırop ve gömme dolap modelleri: sürgülü, aynalı, LED''li, tavana kadar özel ölçü üretim ve montaj. 40 yıllık usta işçiliği, ücretsiz keşif.', updated_at = now()
    WHERE slug = 'modern-gardirop-modelleri' AND meta_title = 'Modern Gardırop Modelleri - Parlak Mobilya ve Dekorasyon';
  UPDATE projects SET meta_title = 'Konya Anahtar Teslim Ev Yenileme | Parlak Mobilya', meta_desc = 'Konya''da anahtar teslim ev yenileme: mutfak dolabı, gardırop, vestiyer, TV ünitesi ve çocuk odasını tek ekiple üretip monte ediyoruz. Ücretsiz keşif.', updated_at = now()
    WHERE slug = 'komple-ev-yenileme' AND meta_title = 'Komple Ev Yenileme - Parlak Mobilya ve Dekorasyon';
  UPDATE projects SET meta_title = 'Konya Özel Ölçü Vestiyer Modelleri | Parlak Mobilya', meta_desc = 'Konya vestiyer ve portmanto modelleri: boy aynalı, ayakkabılıklı, oturma bölmeli özel ölçü üretim ve montaj. 40 yıllık atölye, ücretsiz keşif.', updated_at = now()
    WHERE slug = 'ozel-olcu-vestiyer-modelleri' AND meta_title = 'Özel Ölçü Vestiyer Modelleri - Parlak Mobilya ve Dekorasyon';
  UPDATE projects SET meta_title = 'Konya TV Ünitesi Modelleri, Özel Ölçü | Parlak Mobilya', meta_desc = 'Konya TV ünitesi modelleri: kablo gizlemeli, LED aydınlatmalı, lambri detaylı özel ölçü üretim ve montaj. Selçuklu atölyemizden ücretsiz keşif.', updated_at = now()
    WHERE slug = 'konya-tv-unitesi' AND meta_title = 'Konya TV Ünitesi - Parlak Mobilya ve Dekorasyon';
  UPDATE projects SET meta_title = 'Konya Çocuk ve Genç Odası Mobilyası | Parlak Mobilya', meta_desc = 'Konya çocuk ve genç odası mobilyası: gardırop, çalışma masası, kitaplık ve yatak odanın ölçüsüne göre üretilir ve monte edilir. Ücretsiz keşif.', updated_at = now()
    WHERE slug = 'konya-cocuk-odasi' AND meta_title = 'Konya Çocuk Odası - Parlak Mobilya ve Dekorasyon';
END $$;
