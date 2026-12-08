import { toast } from "sonner";

/**
 * Sunucudan gelen hatayı kullanıcıya gösterilebilir Türkçe bir mesaja çevirir.
 * Doğrulama (zod) hataları ham JSON olarak gelir; bunları okunur hale getirir.
 */
export function errorMessage(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : typeof err === "string" ? err : "";
  if (!raw) return fallback;

  const trimmed = raw.trim();
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed);
      const issues: { path?: (string | number)[]; message?: string }[] = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.issues)
          ? parsed.issues
          : [];
      if (issues.length > 0) {
        const lines = issues.slice(0, 3).map((i) => {
          const field = i.path?.filter((p) => typeof p === "string").join(".") || "alan";
          return `${field}: ${i.message ?? "geçersiz değer"}`;
        });
        return `Bazı alanlar geçersiz — ${lines.join("; ")}`;
      }
    } catch {
      // JSON değilse aşağıdan devam
    }
  }

  if (/401|oturum|yetkisiz/i.test(raw)) {
    return "Oturumunuzun süresi dolmuş. Lütfen sayfayı yenileyip tekrar giriş yapın.";
  }
  if (/failed to fetch|networkerror|load failed/i.test(raw)) {
    return "Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.";
  }
  return raw.length > 220 ? fallback : raw;
}

export function notifyError(err: unknown, fallback: string): void {
  toast.error(errorMessage(err, fallback));
}

export function notifyWarning(message: string): void {
  toast.warning(message);
}

export function notifySuccess(message: string): void {
  toast.success(message);
}
