import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { formatTL, formatTrDate, todayIso, useBizBundle } from "@/lib/admin/useBizBundle";
import { getTurkishSpecialDays } from "@/lib/admin/specialDaysTr";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  Calendar,
  Package,
  Plus,
  Sparkles,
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

    const totalReceivable = activeRec.reduce((s, r) => s + r.totalAmount, 0);
    const totalReceivableRemaining = activeRec.reduce((s, r) => s + r.remainingAmount, 0);
    const totalCollected = activeRec.reduce((s, r) => s + r.paidAmount, 0);
    const totalPayableRemaining = activePay.reduce((s, p) => s + p.remainingAmount, 0);
    const collectionRate =
      totalReceivable > 0 ? Math.round((totalCollected / totalReceivable) * 100) : 0;

    const overdueCount = [...activeRec, ...activePay].filter(
      (i) => i.status !== "Tamamlandı" && i.dueDate && i.dueDate < today,
    ).length;

    const monthlyMap = new Map<string, { month: string; tahsilat: number; borc: number }>();
    for (const r of activeRec) {
      for (const p of r.payments) {
        const m = p.paymentDate.slice(0, 7);
        const cur = monthlyMap.get(m) ?? { month: m, tahsilat: 0, borc: 0 };
        cur.tahsilat += p.amount;
        monthlyMap.set(m, cur);
      }
    }
    for (const pay of activePay) {
      for (const p of pay.payments) {
        const m = p.paymentDate.slice(0, 7);
        const cur = monthlyMap.get(m) ?? { month: m, tahsilat: 0, borc: 0 };
        cur.borc += p.amount;
        monthlyMap.set(m, cur);
      }
    }
    const chartSeries = Array.from(monthlyMap.values())
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6);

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
      .slice(0, 6);

    const upcomingDeliveries = activeOrders
      .filter((o) => o.deliveryDate)
      .sort((a, b) => (a.deliveryDate || "").localeCompare(b.deliveryDate || ""))
      .slice(0, 4);

    const nowYear = new Date().getFullYear();
    const todayDate = new Date(`${today}T12:00:00Z`);
    const nextSpecial = [...getTurkishSpecialDays(nowYear), ...getTurkishSpecialDays(nowYear + 1)]
      .map((sd) => {
        const d = new Date(`${sd.date}T12:00:00Z`);
        const daysLeft = Math.round((d.getTime() - todayDate.getTime()) / 86400000);
        return { ...sd, daysLeft };
      })
      .filter((sd) => sd.daysLeft >= 0 && sd.daysLeft <= 30)
      .slice(0, 2);

    return {
      totalReceivableRemaining,
      totalCollected,
      totalPayableRemaining,
      collectionRate,
      overdueCount,
      activeOrdersCount: activeOrders.length,
      chartSeries,
      upcomingDue,
      recentPayments,
      upcomingEvents,
      upcomingDeliveries,
      nextSpecial,
    };
  }, [bundle, today]);

  const todayFormatted = new Date().toLocaleDateString("tr-TR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <AdminLayout
      title="İşletme Özeti"
      subtitle={`Hoş geldiniz · ${todayFormatted}`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/isletme/siparisler"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-blue-700 transition shadow-xs"
          >
            <Plus className="size-4" />
            <span>Yeni Sipariş</span>
          </Link>
          <Link
            to="/admin/isletme/alacaklar"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-[13px] font-semibold text-zinc-800 hover:bg-zinc-50 transition"
          >
            <Wallet className="size-4 text-emerald-700" />
            <span>Tahsilat Gir</span>
          </Link>
          <Link
            to="/admin/isletme/takvim"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-[13px] font-semibold text-zinc-800 hover:bg-zinc-50 transition"
          >
            <Calendar className="size-4 text-blue-600" />
            <span>Ajanda</span>
          </Link>
        </div>
      }
    >
      {/* Top 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <Link
          to="/admin/isletme/alacaklar"
          className="rounded-xl bg-white p-5 border border-zinc-200 hover:border-emerald-300 transition shadow-2xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-zinc-500">Bekleyen Alacaklar</span>
            <span className="size-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <ArrowDownLeft className="size-4" />
            </span>
          </div>
          <p className="mt-3 text-[26px] font-display font-bold text-zinc-900 tracking-tight">
            {loading ? "—" : formatTL(stats.totalReceivableRemaining)}
          </p>
          <div className="mt-2 flex items-center justify-between text-[11.5px]">
            <span className="text-emerald-700 font-medium">
              Tahsil edilen: {formatTL(stats.totalCollected)}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">
              %{stats.collectionRate}
            </span>
          </div>
        </Link>

        <Link
          to="/admin/isletme/borclar"
          className="rounded-xl bg-white p-5 border border-zinc-200 hover:border-red-300 transition shadow-2xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-zinc-500">Ödenecek Borçlar</span>
            <span className="size-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
              <ArrowUpRight className="size-4" />
            </span>
          </div>
          <p className="mt-3 text-[26px] font-display font-bold text-zinc-900 tracking-tight">
            {loading ? "—" : formatTL(stats.totalPayableRemaining)}
          </p>
          <span className="mt-2 text-[11.5px] text-zinc-500 block">
            {stats.overdueCount > 0 ? (
              <span className="text-red-600 font-semibold">
                {stats.overdueCount} adet vadesi geçmiş kayıt
              </span>
            ) : (
              "Vadesi geçmiş borç yok"
            )}
          </span>
        </Link>

        <Link
          to="/admin/isletme/siparisler"
          className="rounded-xl bg-white p-5 border border-zinc-200 hover:border-blue-300 transition shadow-2xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-zinc-500">Aktif Siparişler</span>
            <span className="size-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Package className="size-4" />
            </span>
          </div>
          <p className="mt-3 text-[26px] font-display font-bold text-zinc-900 tracking-tight">
            {loading ? "—" : stats.activeOrdersCount}
          </p>
          <span className="mt-2 text-[11.5px] text-zinc-500 block">
            {stats.upcomingDeliveries.length > 0
              ? `En yakın teslimat: ${formatTrDate(stats.upcomingDeliveries[0].deliveryDate)}`
              : "Hazırlanıyor / Üretimde"}
          </span>
        </Link>

        <Link
          to="/admin/isletme/musteriler"
          className="rounded-xl bg-white p-5 border border-zinc-200 hover:border-zinc-300 transition shadow-2xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-zinc-500">Müşteri Rehberi</span>
            <span className="size-8 rounded-lg bg-zinc-100 text-zinc-700 flex items-center justify-center">
              <Users className="size-4" />
            </span>
          </div>
          <p className="mt-3 text-[26px] font-display font-bold text-zinc-900 tracking-tight">
            {loading ? "—" : bundle.customers.filter((c) => !c.archived).length}
          </p>
          <span className="mt-2 text-[11.5px] text-zinc-500 block">
            {bundle.suppliers.filter((s) => !s.archived).length} kayıtlı tedarikçi
          </span>
        </Link>
      </div>

      {/* Main Executive Grid: 2/3 Left (Chart + Tables) & 1/3 Right (Reminders + Special Days) */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-5 items-start">
        {/* LEFT COLUMN */}
        <div className="space-y-5 min-w-0">
          {/* Cashflow Chart */}
          <div className="bg-white rounded-xl border border-zinc-200 p-5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-display font-semibold text-[16px] text-zinc-900">
                  Aylık Tahsilat &amp; Borç Ödeme Akışı
                </h3>
                <p className="text-[12px] text-zinc-500">
                  Gerçekleşen nakit hareketlerinin aylık karşılaştırması
                </p>
              </div>
              <Link
                to="/admin/isletme/raporlar"
                className="text-[12px] font-semibold text-blue-600 hover:underline"
              >
                Detaylı Raporlar →
              </Link>
            </div>
            {stats.chartSeries.length === 0 ? (
              <div className="h-52 flex items-center justify-center text-[13px] text-zinc-400 border border-dashed border-zinc-200 rounded-lg">
                İlk tahsilat veya borç ödemesi girildiğinde grafik otomatik oluşur.
              </div>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.chartSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
                    <XAxis dataKey="month" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip formatter={(val: unknown) => formatTL(Number(val))} />
                    <Bar dataKey="tahsilat" name="Tahsilat" fill="#047857" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="borc" name="Borç Ödemesi" fill="#dc2626" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Upcoming Due Table */}
          <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden shadow-2xs">
            <div className="px-5 py-3.5 border-b border-zinc-200 bg-zinc-50 flex items-center justify-between">
              <h3 className="font-display font-semibold text-[15px] text-zinc-900">
                Yaklaşan Ödeme &amp; Tahsilat Vadeleri
              </h3>
              <Link
                to="/admin/isletme/odeme-takvimi"
                className="text-[12px] font-semibold text-blue-600 hover:underline"
              >
                Ödeme Takvimi →
              </Link>
            </div>
            {stats.upcomingDue.length === 0 ? (
              <p className="py-8 text-center text-[13px] text-zinc-500">Bekleyen vade yok.</p>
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
          <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden shadow-2xs">
            <div className="px-5 py-3.5 border-b border-zinc-200 bg-zinc-50">
              <h3 className="font-display font-semibold text-[15px] text-zinc-900">
                Son Tahsilat &amp; Ödeme Hareketleri
              </h3>
            </div>
            {stats.recentPayments.length === 0 ? (
              <p className="py-8 text-center text-[13px] text-zinc-500">
                Henüz ödeme hareketi yok.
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
        </div>

        {/* RIGHT COLUMN: Pinterest-style Reminder Card + Special Days + Deliveries */}
        <div className="space-y-5">
          {/* Reminder Card */}
          <div className="bg-white rounded-xl border border-zinc-200 p-5 shadow-2xs">
            <div className="flex items-center justify-between mb-3.5">
              <h3 className="font-display font-semibold text-[15.5px] text-zinc-900 flex items-center gap-2">
                <Bell className="size-4 text-blue-600" />
                <span>Hatırlatmalar</span>
              </h3>
              <Link
                to="/admin/isletme/takvim"
                className="text-[12px] font-semibold text-blue-600 hover:underline"
              >
                Tümü →
              </Link>
            </div>
            {stats.upcomingEvents.length === 0 ? (
              <p className="py-6 text-center text-[13px] text-zinc-500">Aktif hatırlatma yok.</p>
            ) : (
              <div className="space-y-2.5">
                {stats.upcomingEvents.map((ev) => {
                  const isOverdue = ev.eventDate < today;
                  return (
                    <Link
                      key={ev.id}
                      to="/admin/isletme/takvim"
                      className="block rounded-lg border border-zinc-200 p-3 hover:bg-zinc-50 transition"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[13px] font-semibold text-zinc-900 leading-snug">
                          {ev.title}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[10.5px] font-semibold shrink-0">
                          {ev.category.split(" ")[0]}
                        </span>
                      </div>
                      <span
                        className={`mt-1 block text-[11.5px] ${
                          isOverdue ? "text-red-600 font-semibold" : "text-zinc-500"
                        }`}
                      >
                        {formatTrDate(ev.eventDate)}
                        {ev.startTime ? ` · ${ev.startTime}` : ""}
                        {isOverdue ? " (Gecikti)" : ""}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Upcoming Special Days */}
          {stats.nextSpecial.length > 0 && (
            <div className="bg-white rounded-xl border border-purple-200 p-5 shadow-2xs">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display font-semibold text-[14.5px] text-zinc-900 flex items-center gap-1.5">
                  <Sparkles className="size-4 text-purple-600" />
                  <span>Yaklaşan Özel Günler</span>
                </h3>
                <Link
                  to="/admin/isletme/takvim"
                  className="text-[11.5px] font-semibold text-purple-700 hover:underline"
                >
                  Takvimde Gör
                </Link>
              </div>
              <div className="space-y-2">
                {stats.nextSpecial.map((sd) => (
                  <div
                    key={sd.title}
                    className="rounded-lg bg-purple-50/70 border border-purple-100 p-2.5 flex items-center justify-between gap-2 text-[12.5px]"
                  >
                    <div>
                      <span className="font-semibold text-zinc-900 block">{sd.title}</span>
                      <span className="text-[11px] text-zinc-500">{formatTrDate(sd.date)}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-purple-100 text-purple-800 text-[11px] font-bold shrink-0">
                      {sd.daysLeft === 0 ? "Bugün" : `${sd.daysLeft} gün`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Upcoming Deliveries */}
          <div className="bg-white rounded-xl border border-zinc-200 p-5 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-semibold text-[15px] text-zinc-900">
                Planlı Teslimatlar
              </h3>
              <Link
                to="/admin/isletme/siparisler"
                className="text-[12px] font-semibold text-blue-600 hover:underline"
              >
                Siparişler →
              </Link>
            </div>
            {stats.upcomingDeliveries.length === 0 ? (
              <p className="py-4 text-center text-[12.5px] text-zinc-500">Planlı teslimat yok.</p>
            ) : (
              <div className="space-y-2">
                {stats.upcomingDeliveries.map((o) => (
                  <div
                    key={o.id}
                    className="rounded-lg border border-zinc-200 p-2.5 flex items-center justify-between gap-2 text-[12.5px]"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-zinc-900 block truncate">
                        {o.customerName}
                      </span>
                      <span className="text-[11.5px] text-zinc-500 block truncate">
                        {o.productName}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-zinc-100 text-zinc-800 text-[11px] font-semibold shrink-0">
                      {formatTrDate(o.deliveryDate)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
