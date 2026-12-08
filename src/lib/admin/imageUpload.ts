import { uploadImageToR2ServerFn } from "@/lib/server/galeri";

/**
 * Admin panelindeki tüm görsel yüklemeleri (proje, galeri, blog kapağı, editör)
 * bu yardımcıdan geçer.
 *
 * Neden: Telefon fotoğrafları (4000×3000+) tam çözünürlükte WebP'ye çevrilip
 * base64 ile gönderildiğinde istek gövdesi barındırma sınırını (~4.5 MB) aşıyor
 * ve yükleme hata veriyordu. Safari ise canvas'tan WebP üretemediği için dev
 * PNG dosyaları gönderiyordu. Burada görsel küçültülür, WebP (desteklenmiyorsa
 * JPEG) olarak sıkıştırılır ve boyut sınırın altına inene kadar kalite düşürülür.
 */

/** Uzun kenar için üst sınır (px). Web'de tam ekran için fazlasıyla yeterli. */
const MAX_EDGE = 2400;
/** Sıkıştırılmış dosya için hedef üst sınır. base64 ile ~3.7 MB eder. */
const MAX_OUTPUT_BYTES = 2.8 * 1024 * 1024;
/** Tarayıcının işlemeye çalışacağı en büyük ham dosya. */
const MAX_INPUT_BYTES = 40 * 1024 * 1024;

const QUALITY_STEPS = [0.86, 0.78, 0.7, 0.62];

export interface CompressedImage {
  blob: Blob;
  mime: "image/webp" | "image/jpeg";
  ext: "webp" | "jpg";
  width: number;
  height: number;
}

/** Türkçe karakterleri sadeleştirip dosya adı için güvenli bir slug üretir. */
export function slugifyFileName(name: string, fallback = "gorsel"): string {
  const base = name.replace(/\.[^/.]+$/, "");
  const slug = base
    .toLocaleLowerCase("tr-TR")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return slug || fallback;
}

type Decoded = { source: CanvasImageSource; width: number; height: number; close: () => void };

async function decodeImage(file: File): Promise<Decoded> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      close: () => bitmap.close(),
    };
  } catch {
    // Bazı tarayıcılar (ör. Safari'de HEIC) createImageBitmap ile açamaz ama <img> ile açabilir.
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.decoding = "async";
      img.src = url;
      await img.decode();
      return {
        source: img,
        width: img.naturalWidth,
        height: img.naturalHeight,
        close: () => URL.revokeObjectURL(url),
      };
    } catch {
      URL.revokeObjectURL(url);
      throw new Error(
        `"${file.name}" açılamadı. Dosya HEIC veya desteklenmeyen bir biçimde olabilir; JPG ya da PNG olarak kaydedip tekrar deneyin.`,
      );
    }
  }
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), mime, quality));
}

/** Görseli küçültür ve sıkıştırır; sonuç her zaman MAX_OUTPUT_BYTES altındadır. */
export async function compressImage(file: File, maxEdge = MAX_EDGE): Promise<CompressedImage> {
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error(
      `"${file.name}" çok büyük (${Math.round(file.size / 1024 / 1024)} MB). En fazla 40 MB yüklenebilir.`,
    );
  }

  const decoded = await decodeImage(file);
  try {
    let edge = Math.min(maxEdge, Math.max(decoded.width, decoded.height));

    for (let attempt = 0; attempt < 5; attempt++) {
      const scale = edge / Math.max(decoded.width, decoded.height);
      const width = Math.max(1, Math.round(decoded.width * scale));
      const height = Math.max(1, Math.round(decoded.height * scale));

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Tarayıcı görseli işleyemedi (canvas desteklenmiyor).");
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(decoded.source, 0, 0, width, height);

      for (const quality of QUALITY_STEPS) {
        let blob = await canvasToBlob(canvas, "image/webp", quality);
        let mime: CompressedImage["mime"] = "image/webp";
        // Safari WebP üretemez; istenen tür yerine PNG döner. O durumda JPEG kullan.
        if (!blob || blob.type !== "image/webp") {
          blob = await canvasToBlob(canvas, "image/jpeg", quality);
          mime = "image/jpeg";
        }
        if (!blob) continue;
        if (blob.size <= MAX_OUTPUT_BYTES) {
          return { blob, mime, ext: mime === "image/webp" ? "webp" : "jpg", width, height };
        }
      }

      edge = Math.round(edge * 0.75);
    }
  } finally {
    decoded.close();
  }

  throw new Error(`"${file.name}" yeterince küçültülemedi. Lütfen daha küçük bir görsel deneyin.`);
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(new Error("Dosya okunamadı."));
    reader.readAsDataURL(blob);
  });
}

export interface UploadOptions {
  /** Dosya adının başına eklenir, ör. "proje" veya "kapak". */
  prefix?: string;
  /** true ise görsel aynı zamanda galeri tablosuna eklenir. */
  addToGallery?: boolean;
  maxEdge?: number;
}

export interface UploadResult {
  url: string;
  images: string[];
  size: number;
}

/** Görseli sıkıştırıp Cloudflare R2'ye yükler ve herkese açık URL'sini döner. */
export async function uploadAdminImage(
  file: File,
  options: UploadOptions = {},
): Promise<UploadResult> {
  const { prefix, addToGallery = false, maxEdge } = options;
  const compressed = await compressImage(file, maxEdge);
  const base64Data = await blobToBase64(compressed.blob);

  const nameParts = [prefix, slugifyFileName(file.name), String(Date.now())].filter(Boolean);
  const fileName = `${nameParts.join("-")}.${compressed.ext}`;

  let res: Awaited<ReturnType<typeof uploadImageToR2ServerFn>>;
  try {
    res = await uploadImageToR2ServerFn({
      data: { fileName, base64Data, contentType: compressed.mime, addToGallery },
    });
  } catch (err) {
    throw new Error(describeUploadError(err));
  }

  if (!res?.success || !res.url) {
    throw new Error("Görsel yüklenemedi. Lütfen tekrar deneyin.");
  }
  return { url: res.url, images: res.images ?? [], size: compressed.blob.size };
}

function describeUploadError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err ?? "");
  if (/401|oturum|yetkisiz/i.test(msg)) {
    return "Oturumunuzun süresi dolmuş. Lütfen sayfayı yenileyip tekrar giriş yapın.";
  }
  if (/413|too large|payload/i.test(msg)) {
    return "Görsel sunucu sınırını aştı. Lütfen daha küçük bir görsel deneyin.";
  }
  if (/R2|bucket|credential|S3/i.test(msg)) {
    return "Depolama servisine bağlanılamadı (R2 ayarlarını kontrol edin).";
  }
  return msg && msg.length < 200 ? msg : "Görsel yüklenemedi. Lütfen tekrar deneyin.";
}
