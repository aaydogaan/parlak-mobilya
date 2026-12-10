-- Dolap gövde malzemesi MDF değil suntalam: canlı veritabanındaki proje ve blog
-- metinlerinde gövdeyi MDF olarak anan ifadeleri düzeltir. Tablolar yoksa atlanır.
DO $$
BEGIN
  IF to_regclass('public.projects') IS NOT NULL THEN
    UPDATE projects SET
      specs = replace(specs::text, 'E1 Sertifikalı 1. Sınıf MDF Lam Gövde', 'E1 Sertifikalı 1. Sınıf Suntalam Gövde')::jsonb,
      paragraphs = replace(paragraphs::text, 'E1 Sertifikalı 1. Sınıf MDF Lam Gövde', 'E1 Sertifikalı 1. Sınıf Suntalam Gövde')::jsonb,
      faqs = replace(faqs::text, 'E1 Sertifikalı 1. Sınıf MDF Lam Gövde', 'E1 Sertifikalı 1. Sınıf Suntalam Gövde')::jsonb,
      updated_at = now()
    WHERE specs::text LIKE '%E1 Sertifikalı 1. Sınıf MDF Lam Gövde%' OR paragraphs::text LIKE '%E1 Sertifikalı 1. Sınıf MDF Lam Gövde%' OR faqs::text LIKE '%E1 Sertifikalı 1. Sınıf MDF Lam Gövde%';
    UPDATE projects SET
      specs = replace(specs::text, '1. sınıf MDFLam gövde kalitesine', '1. sınıf suntalam gövde kalitesine')::jsonb,
      paragraphs = replace(paragraphs::text, '1. sınıf MDFLam gövde kalitesine', '1. sınıf suntalam gövde kalitesine')::jsonb,
      faqs = replace(faqs::text, '1. sınıf MDFLam gövde kalitesine', '1. sınıf suntalam gövde kalitesine')::jsonb,
      updated_at = now()
    WHERE specs::text LIKE '%1. sınıf MDFLam gövde kalitesine%' OR paragraphs::text LIKE '%1. sınıf MDFLam gövde kalitesine%' OR faqs::text LIKE '%1. sınıf MDFLam gövde kalitesine%';
    UPDATE projects SET
      specs = replace(specs::text, 'Çizilmeye Dayanıklı Melamin MDF', 'Çizilmeye Dayanıklı Suntalam')::jsonb,
      paragraphs = replace(paragraphs::text, 'Çizilmeye Dayanıklı Melamin MDF', 'Çizilmeye Dayanıklı Suntalam')::jsonb,
      faqs = replace(faqs::text, 'Çizilmeye Dayanıklı Melamin MDF', 'Çizilmeye Dayanıklı Suntalam')::jsonb,
      updated_at = now()
    WHERE specs::text LIKE '%Çizilmeye Dayanıklı Melamin MDF%' OR paragraphs::text LIKE '%Çizilmeye Dayanıklı Melamin MDF%' OR faqs::text LIKE '%Çizilmeye Dayanıklı Melamin MDF%';
    UPDATE projects SET
      specs = replace(specs::text, 'gövdede kullanılan MDF kalitesine', 'gövdede kullanılan suntalam kalitesine')::jsonb,
      paragraphs = replace(paragraphs::text, 'gövdede kullanılan MDF kalitesine', 'gövdede kullanılan suntalam kalitesine')::jsonb,
      faqs = replace(faqs::text, 'gövdede kullanılan MDF kalitesine', 'gövdede kullanılan suntalam kalitesine')::jsonb,
      updated_at = now()
    WHERE specs::text LIKE '%gövdede kullanılan MDF kalitesine%' OR paragraphs::text LIKE '%gövdede kullanılan MDF kalitesine%' OR faqs::text LIKE '%gövdede kullanılan MDF kalitesine%';
    UPDATE projects SET
      specs = replace(specs::text, 'malzeme markaları (MDF, boya,', 'malzeme markaları (suntalam, boya,')::jsonb,
      paragraphs = replace(paragraphs::text, 'malzeme markaları (MDF, boya,', 'malzeme markaları (suntalam, boya,')::jsonb,
      faqs = replace(faqs::text, 'malzeme markaları (MDF, boya,', 'malzeme markaları (suntalam, boya,')::jsonb,
      updated_at = now()
    WHERE specs::text LIKE '%malzeme markaları (MDF, boya,%' OR paragraphs::text LIKE '%malzeme markaları (MDF, boya,%' OR faqs::text LIKE '%malzeme markaları (MDF, boya,%';
    UPDATE projects SET
      specs = replace(specs::text, 'E1 sertifikalı MDF lam ve su bazlı', 'E1 sertifikalı suntalam ve su bazlı')::jsonb,
      paragraphs = replace(paragraphs::text, 'E1 sertifikalı MDF lam ve su bazlı', 'E1 sertifikalı suntalam ve su bazlı')::jsonb,
      faqs = replace(faqs::text, 'E1 sertifikalı MDF lam ve su bazlı', 'E1 sertifikalı suntalam ve su bazlı')::jsonb,
      updated_at = now()
    WHERE specs::text LIKE '%E1 sertifikalı MDF lam ve su bazlı%' OR paragraphs::text LIKE '%E1 sertifikalı MDF lam ve su bazlı%' OR faqs::text LIKE '%E1 sertifikalı MDF lam ve su bazlı%';
    UPDATE projects SET
      specs = replace(specs::text, '1. Sınıf E1 Kalite MDF Lam', '1. Sınıf E1 Kalite Suntalam')::jsonb,
      paragraphs = replace(paragraphs::text, '1. Sınıf E1 Kalite MDF Lam', '1. Sınıf E1 Kalite Suntalam')::jsonb,
      faqs = replace(faqs::text, '1. Sınıf E1 Kalite MDF Lam', '1. Sınıf E1 Kalite Suntalam')::jsonb,
      updated_at = now()
    WHERE specs::text LIKE '%1. Sınıf E1 Kalite MDF Lam%' OR paragraphs::text LIKE '%1. Sınıf E1 Kalite MDF Lam%' OR faqs::text LIKE '%1. Sınıf E1 Kalite MDF Lam%';
  END IF;
  IF to_regclass('public.blog_posts') IS NOT NULL THEN
    UPDATE blog_posts SET content_html = replace(content_html, 'MDF Lam gövdeler', 'Suntalam gövdeler')
    WHERE content_html LIKE '%MDF Lam gövdeler%';
  END IF;
END $$;
