import { useCallback, useEffect, useState } from "react";
import { getBizBundleServerFn, type BizDashboardBundle } from "@/lib/server/business";

const emptyBundle: BizDashboardBundle = {
  customers: [],
  suppliers: [],
  orders: [],
  receivables: [],
  payables: [],
  events: [],
};

export function useBizBundle() {
  const [bundle, setBundle] = useState<BizDashboardBundle>(emptyBundle);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setError(null);
      const data = await getBizBundleServerFn();
      if (data) setBundle(data);
    } catch (err: any) {
      setError(err?.message || "İşletme verileri yüklenemedi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { bundle, setBundle, loading, error, reload };
}

export function formatTL(amount: number): string {
  return `${new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount || 0)} ₺`;
}

export function formatTrDate(dateStr?: string | null): string {
  if (!dateStr) return "—";
  const parts = dateStr.slice(0, 10).split("-");
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function formatWhatsAppUrl(phone: string, message?: string): string {
  const digits = phone.replace(/[^0-9]/g, "");
  const normalized = digits.startsWith("90")
    ? digits
    : digits.startsWith("0")
      ? `90${digits.slice(1)}`
      : `90${digits}`;
  const query = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${normalized}${query}`;
}

export function useBodyScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked || typeof document === "undefined") return;
    const prevOverflow = document.body.style.overflow;
    const prevOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.overscrollBehavior = prevOverscroll;
    };
  }, [locked]);
}
