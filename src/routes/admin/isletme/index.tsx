import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { formatTL, formatTrDate, todayIso, useBizBundle } from "@/lib/admin/useBizBundle";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  Calendar,
  Package,
  Plus,
  Users,
  Wallet,
} from "lucide-react";

export const Route = createFileRoute("/admin/isletme/")({
  component: BizGenelBakisPage,
  head: () => ({
    meta: [
      { title: "İşletme Özeti - Parlak İşletme Yönetimi" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function BizGenelBakisPage() {
  const { bundle, loading } = useBizBundle();
  const today = todayIso();

  const stats = useMemo(() => {
    const activeRec = bundle.receivables.filter((r) => !r.archived);
    const activePay = bundle.payables.filter((p) => !p.archived);
    const activeOrders = bundle.orders.filter(
      (o) => !o.archived && o.status !== "Teslim Edildi" && o.status !== "İptal",
    );

    const totalReceivableRemaining = activeRec.reduce((s, r) => s + r.remainingAmount, 0);
    const totalCollected = activeRec.reduce((s, r) => s + r.paidAmount, 0);
    const totalPayableRemaining = activePay.reduce((s, p) => s + p.remainingAmount, 0);
    const overdueCount = [...activeRec, ...activePay].filter(
      (i) => i.status !== "Tamamlandı" && i.dueDate && i.dueDate < today,
    ).length;

    const upcomingDue = [
      ...activeRec.filter((r) => r.status !== "Tamamlandı"),
      ...activePay.filter((p) => p.status !== "Tamamlandı"),
    ]
      .sort((a, b) => (a.dueDate || "9999-12-31").localeCompare(b.dueDate || "9999-12-31"))
      .slice(0, 6);

    const recentPayments = [...activeRec, ...activePay]
      .flatMap((item) =>
        item.payments.map((p) => ({
          ...p,
          partyName: item.partyName,
          type: item.type,
        })),
      )
      .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate))
      .slice(0, 6);

    const upcomingEvents = bundle.events
      .filter((e) => !e.archived && !e.completed)
      .sort((a, b) => a.eventDate.localeCompare(b.eventDate))
      .slice(0, 5);

    const upcomingDeliveries = activeOrders
      .filter((o) => o.deliveryDate)
      .sort((a, b) => (a.deliveryDate || "").localeCompare(b.deliveryDate || ""))
      .slice(0, 5);

    return {
      totalReceivableRemaining,
      totalCollected,
      totalPayableRemaining,
      overdueCount,
      activeOrdersCount: activeOrders.length,
      upcomingDue,
      recentPayments,
      upcomingEvents,
      upcomingDeliveries,
    };
  }, [bundle, today]);

  return (
    <AdminLayout
      title="İşletme Özeti"
      subtitle="Parlak Mobilya günlük finansal pozisyon, cari vadeler, siparişler ve ajanda özeti."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/isletme/siparisler"
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-zinc-800 transition"
          >
            <Plus className="size-4" />
            <span>Yeni Sipariş</span>
          </Link>
          <Link
            to="/admin/isletme/alacaklar"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-[13px] font-semibold text-zinc-800 hover:bg-zinc-50 transition"
          >
            <Wallet className="size-4" />
            <span>Tahsilat Gir</span>
          </Link>
          <Link
            to="/admin/isletme/takvim"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-[13px] font-semibold text-zinc-800 hover:bg-zinc-50 transition"
          >
            <Calendar className="size-4" />
            <span>Takvim</span>
          </Link>
        </div>
      }
    >
      {/* Corporate KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <Link
          to="/admin/isletme/alacaklar"
          className="rounded-xl bg-white p-5 border border-zinc-200 hover:border-zinc-300 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-zinc-500 uppercase tracking-wider">
              Bekleyen Alacaklar
            </span>
            <ArrowDownLeft className="size-4 text-emerald-700" />
          </div>
          <p className="mt-2.5 text-[26px] font-display font-bold text-zinc-900 tracking-tight">
            {loading ? "—" : formatTL(stats.totalReceivableRemaining)}
          </p>
          <span className="mt-1 text-[12px] text-emerald-700 font-medium block">
            Tahsil edilen: {formatTL(stats.totalCollected)}
          </span>
        </Link>

        <Link
          to="/admin/isletme/borclar"
          className="rounded-xl bg-white p-5 border border-zinc-200 hover:border-zinc-300 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-zinc-500 uppercase tracking-wider">
              Ödenecek Borçlar
            </span>
            <ArrowUpRight className="size-4 text-red-600" />
          </div>
          <p className="mt-2.5 text-[26px] font-display font-bold text-zinc-900 tracking-tight">
            {loading ? "—" : formatTL(stats.totalPayableRemaining)}
          </p>
          <span className="mt-1 text-[12px] text-zinc-500 block">
            {stats.overdueCount > 0
              ? `${stats.overdueCount} adet vadesi geçmiş kayıt`
              : "Vadesi geçmiş kayıt yok"}
          </span>
        </Link>

        <Link
          to="/admin/isletme/siparisler"
          className="rounded-xl bg-white p-5 border border-zinc-200 hover:border-zinc-300 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-zinc-500 uppercase tracking-wider">
              Aktif Siparişler
            </span>
            <Package className="size-4 text-zinc-700" />
          </div>
          <p className="mt-2.5 text-[26px] font-display font-bold text-zinc-900 tracking-tight">
            {loading ? "—" : stats.activeOrdersCount}
          </p>
          <span className="mt-1 text-[12px] text-zinc-500 block">
            Hazırlanıyor / Üretimde / Montajda
          </span>
        </Link>

        <Link
          to="/admin/isletme/musteriler"
          className="rounded-xl bg-white p-5 border border-zinc-200 hover:border-zinc-300 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-zinc-500 uppercase tracking-wider">
              Kayıtlı Müşteriler
            </span>
            <Users className="size-4 text-zinc-700" />
          </div>
          <p className="mt-2.5 text-[26px] font-display font-bold text-zinc-900 tracking-tight">
            {loading ? "—" : bundle.customers.filter((c) => !c.archived).length}
          </p>
          <span className="mt-1 text-[12px] text-zinc-500 block">
            Cari hesap & iletişim defteri
          </span>
        </Link>
      </div>

      {/* Main 2-column corporate tables */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Upcoming Due Payments */}
        <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-200 bg-zinc-50 flex items-center justify-between">
            <h3 className="font-display font-semibold text-[15px] text-zinc-900">
              Yaklaşan Ödeme & Tahsilat Vadeleri
            </h3>
            <Link
              to="/admin/isletme/odeme-takvimi"
              className="text-[12px] font-semibold text-zinc-700 hover:text-zinc-900"
            >
              Takvimi Aç →
            </Link>
          </div>
          {stats.upcomingDue.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-zinc-500">Bekleyen vade bulunmuyor.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="border-b border-zinc-200 text-[11px] font-semibold text-zinc-500 uppercase">
                    <th className="py-2.5 px-4">Kişi / Firma</th>
                    <th className="py-2.5 px-4">Vade</th>
                    <th className="py-2.5 px-4 text-right">Kalan Tutar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {stats.upcomingDue.map((item) => {
                    const overdue = item.dueDate && item.dueDate < today;
                    return (
                      <tr key={item.id} className="hover:bg-zinc-50">
                        <td className="py-2.5 px-4">
                          <span className="font-medium text-zinc-900 block">{item.partyName}</span>
                          <span className="text-[11.5px] text-zinc-500">{item.title}</span>
                        </td>
                        <td
                          className={`py-2.5 px-4 whitespace-nowrap text-[12px] ${
                            overdue ? "text-red-600 font-semibold" : "text-zinc-600"
                          }`}
                        >
                          {formatTrDate(item.dueDate)}
                        </td>
                        <td
                          className={`py-2.5 px-4 text-right whitespace-nowrap font-semibold ${
                            item.type === "receivable" ? "text-emerald-700" : "text-red-700"
                          }`}
                        >
                          {item.type === "receivable" ? "+" : "-"}
                          {formatTL(item.remainingAmount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recent Payments */}
        <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-200 bg-zinc-50 flex items-center justify-between">
            <h3 className="font-display font-semibold text-[15px] text-zinc-900">
              Son Tahsilat & Ödeme Hareketleri
            </h3>
            <Link
              to="/admin/isletme/raporlar"
              className="text-[12px] font-semibold text-zinc-700 hover:text-zinc-900"
            >
              Raporlar →
            </Link>
          </div>
          {stats.recentPayments.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-zinc-500">
              Henüz ödeme hareketi kaydedilmemiş.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="border-b border-zinc-200 text-[11px] font-semibold text-zinc-500 uppercase">
                    <th className="py-2.5 px-4">Kişi / Firma</th>
                    <th className="py-2.5 px-4">Tarih / Yöntem</th>
                    <th className="py-2.5 px-4 text-right">Tutar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {stats.recentPayments.map((p) => (
                    <tr key={p.id} className="hover:bg-zinc-50">
                      <td className="py-2.5 px-4 font-medium text-zinc-900">{p.partyName}</td>
                      <td className="py-2.5 px-4 text-[12px] text-zinc-600 whitespace-nowrap">
                        {formatTrDate(p.paymentDate)} · {p.paymentMethod}
                      </td>
                      <td
                        className={`py-2.5 px-4 text-right whitespace-nowrap font-semibold ${
                          p.type === "receivable" ? "text-emerald-700" : "text-zinc-800"
                        }`}
                      >
                        {p.type === "receivable" ? "+" : "-"}
                        {formatTL(p.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Calendar Reminders */}
        <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-200 bg-zinc-50 flex items-center justify-between">
            <h3 className="font-display font-semibold text-[15px] text-zinc-900 flex items-center gap-2">
              <Bell className="size-4 text-zinc-600" />
              <span>Takvim Hatırlatmaları</span>
            </h3>
            <Link
              to="/admin/isletme/takvim"
              className="text-[12px] font-semibold text-zinc-700 hover:text-zinc-900"
            >
              Ajanda →
            </Link>
          </div>
          {stats.upcomingEvents.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-zinc-500">Aktif hatırlatma yok.</p>
          ) : (
            <div className="divide-y divide-zinc-100">
              {stats.upcomingEvents.map((ev) => (
                <div key={ev.id} className="px-5 py-3 flex items-center justify-between gap-3 text-[13px]">
                  <div className="min-w-0">
                    <span className="font-medium text-zinc-900 block truncate">{ev.title}</span>
                    <span className="text-[12px] text-zinc-500">
                      {formatTrDate(ev.eventDate)} {ev.startTime ? `· ${ev.startTime}` : ""}
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-md bg-zinc-100 text-zinc-700 text-[11.5px] font-medium shrink-0">
                    {ev.category}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Deliveries */}
        <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-zinc-200 bg-zinc-50 flex items-center justify-between">
            <h3 className="font-display font-semibold text-[15px] text-zinc-900">
              Planlı Sipariş Teslimatları
            </h3>
            <Link
              to="/admin/isletme/siparisler"
              className="text-[12px] font-semibold text-zinc-700 hover:text-zinc-900"
            >
              Siparişler →
            </Link>
          </div>
          {stats.upcomingDeliveries.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-zinc-500">Planlı teslimat yok.</p>
          ) : (
            <div className="divide-y divide-zinc-100">
              {stats.upcomingDeliveries.map((o) => (
                <div key={o.id} className="px-5 py-3 flex items-center justify-between gap-3 text-[13px]">
                  <div className="min-w-0">
                    <span className="font-medium text-zinc-900 block truncate">{o.customerName}</span>
                    <span className="text-[12px] text-zinc-500 truncate block">{o.productName}</span>
                  </div>
                  <span className="px-2.5 py-1 rounded-md border border-zinc-200 bg-zinc-50 text-[12px] font-semibold text-zinc-800 shrink-0">
                    {formatTrDate(o.deliveryDate)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
