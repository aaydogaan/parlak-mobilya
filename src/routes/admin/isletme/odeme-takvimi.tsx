import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { formatTL, formatTrDate, todayIso, useBizBundle } from "@/lib/admin/useBizBundle";
import { AlertCircle, ArrowDownLeft, ArrowUpRight, CalendarClock, CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/admin/isletme/odeme-takvimi")({
  component: BizOdemeTakvimiPage,
  head: () => ({
    meta: [
      { title: "Ödeme Takvimi - Parlak İşletme Yönetimi" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function BizOdemeTakvimiPage() {
  const { bundle, loading } = useBizBundle();
  const [filterType, setFilterType] = useState<"all" | "receivable" | "payable">("all");
  const today = todayIso();

  const dueItems = useMemo(() => {
    const combined = [
      ...bundle.receivables.filter((r) => !r.archived && r.status !== "Tamamlandı"),
      ...bundle.payables.filter((p) => !p.archived && p.status !== "Tamamlandı"),
    ].filter((item) => {
      if (filterType !== "all" && item.type !== filterType) return false;
      return true;
    });

    return combined.sort((a, b) => {
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    });
  }, [bundle.receivables, bundle.payables, filterType]);

  const overdue = dueItems.filter((i) => i.dueDate && i.dueDate < today);
  const upcoming = dueItems.filter((i) => !i.dueDate || i.dueDate >= today);

  return (
    <AdminLayout
      title="Ödeme & Tahsilat Takvimi"
      subtitle="Vadesi yaklaşan ve geciken tüm müşteri tahsilatları ile tedarikçi borç ödemeleri."
    >
      <div className="bg-white rounded-[20px] p-4 border border-black/5 shadow-sm mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {[
            { id: "all", label: "Tümü" },
            { id: "receivable", label: "Tahsilatlar (Alacak)" },
            { id: "payable", label: "Ödemeler (Borç)" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterType(f.id as any)}
              className={`px-4 py-1.5 rounded-full text-[13px] font-medium cursor-pointer ${
                filterType === f.id ? "bg-black text-white" : "bg-[#f7f6f1] text-black/70"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-[13px]">
          <span className="px-3 py-1 rounded-full bg-red-50 text-red-700 font-semibold">
            {overdue.length} Geciken
          </span>
          <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold">
            {upcoming.length} Planlı
          </span>
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-[22px] p-12 text-center text-black/50 border border-black/5">
          Yükleniyor...
        </div>
      ) : dueItems.length === 0 ? (
        <div className="bg-white rounded-[22px] p-12 text-center border border-black/5">
          <CheckCircle2 className="size-10 text-emerald-500 mx-auto mb-3" />
          <p className="text-[15px] font-medium text-black/75">
            Bekleyen veya vadesi yaklaşan ödeme bulunmuyor.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {overdue.length > 0 && (
            <div className="bg-white rounded-[22px] border border-red-200 p-5 sm:p-6 shadow-sm">
              <h3 className="font-display font-bold text-[17px] text-red-700 flex items-center gap-2 mb-4">
                <AlertCircle className="size-5" />
                <span>Vadesi Geçenler ({overdue.length})</span>
              </h3>
              <div className="divide-y divide-black/5">
                {overdue.map((item) => (
                  <div
                    key={item.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`size-9 rounded-full flex items-center justify-center shrink-0 ${
                          item.type === "receivable"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {item.type === "receivable" ? (
                          <ArrowDownLeft className="size-4" />
                        ) : (
                          <ArrowUpRight className="size-4" />
                        )}
                      </div>
                      <div>
                        <span className="font-semibold text-[14.5px] text-[#09090b]">
                          {item.partyName} — {item.title}
                        </span>
                        <span className="block text-[12.5px] text-red-600 font-medium">
                          Vade: {formatTrDate(item.dueDate)} ·{" "}
                          {item.type === "receivable" ? "Tahsil Edilecek" : "Ödenecek"}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-display font-bold text-[15px]">
                        {formatTL(item.remainingAmount)}
                      </span>
                      <Link
                        to={
                          item.type === "receivable"
                            ? "/admin/isletme/alacaklar"
                            : "/admin/isletme/borclar"
                        }
                        className="px-3.5 py-1.5 rounded-full bg-black text-white text-[12px] font-semibold"
                      >
                        İşlem Yap
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white rounded-[22px] border border-black/5 p-5 sm:p-6 shadow-sm">
            <h3 className="font-display font-bold text-[17px] text-[#09090b] flex items-center gap-2 mb-4">
              <CalendarClock className="size-5 text-black/60" />
              <span>Yaklaşan & Vadesiz Kayıtlar ({upcoming.length})</span>
            </h3>
            <div className="divide-y divide-black/5">
              {upcoming.map((item) => (
                <div
                  key={item.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`size-9 rounded-full flex items-center justify-center shrink-0 ${
                        item.type === "receivable"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {item.type === "receivable" ? (
                        <ArrowDownLeft className="size-4" />
                      ) : (
                        <ArrowUpRight className="size-4" />
                      )}
                    </div>
                    <div>
                      <span className="font-semibold text-[14.5px] text-[#09090b]">
                        {item.partyName} — {item.title}
                      </span>
                      <span className="block text-[12.5px] text-black/50">
                        Vade: {formatTrDate(item.dueDate)} ·{" "}
                        {item.type === "receivable" ? "Tahsilat" : "Borç Ödemesi"}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-display font-bold text-[15px]">
                      {formatTL(item.remainingAmount)}
                    </span>
                    <Link
                      to={
                        item.type === "receivable"
                          ? "/admin/isletme/alacaklar"
                          : "/admin/isletme/borclar"
                      }
                      className="px-3.5 py-1.5 rounded-full border border-black/15 text-[12px] font-semibold hover:bg-black/5"
                    >
                      Detay
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
