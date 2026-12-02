import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { formatTL, formatTrDate, todayIso, useBizBundle } from "@/lib/admin/useBizBundle";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  Calendar,
  CheckCircle2,
  Package,
  Plus,
  Users,
  Wallet,
} from "lucide-react";

export const Route = createFileRoute("/admin/isletme/")({
  component: BizGenelBakisPage,
  head: () => ({
    meta: [
      { title: "İşletme Yönetimi Genel Bakış - Parlak Mobilya" },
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
      activeOrdersCount: activeOrders.length,
      upcomingDue,
      recentPayments,
      upcomingEvents,
      upcomingDeliveries,
    };
  }, [bundle]);

  return (
    <AdminLayout
      title="Parlak İşletme Yönetimi"
      subtitle="Günlük kontrol merkezi: alacaklar, borçlar, bekleyen tahsilatlar, sipariş teslimatları ve hatırlatmalar."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/isletme/siparisler"
            className="inline-flex items-center gap-1.5 rounded-full bg-black px-4 py-2 text-[13px] font-semibold text-white hover:bg-zinc-800"
          >
            <Plus className="size-4" />
            <span>Yeni Sipariş</span>
          </Link>
          <Link
            to="/admin/isletme/takvim"
            className="inline-flex items-center gap-1.5 rounded-full border border-black/15 bg-white px-4 py-2 text-[13px] font-semibold hover:bg-black/5"
          >
            <Calendar className="size-4" />
            <span>Takvime Not Ekle</span>
          </Link>
        </div>
      }
    >
      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Link
          to="/admin/isletme/alacaklar"
          className="rounded-[22px] bg-white p-5 border border-black/5 shadow-sm hover:shadow-md transition"
        >
          <div className="flex items-center justify-between text-black/55 text-[13px]">
            <span>Bekleyen Alacaklar</span>
            <ArrowDownLeft className="size-4 text-emerald-600" />
          </div>
          <p className="mt-2.5 text-[28px] font-display font-bold text-emerald-700">
            {loading ? "..." : formatTL(stats.totalReceivableRemaining)}
          </p>
          <span className="text-[12px] text-black/45 mt-1 block">Müşterilerden alınacak</span>
        </Link>

        <Link
          to="/admin/isletme/borclar"
          className="rounded-[22px] bg-white p-5 border border-black/5 shadow-sm hover:shadow-md transition"
        >
          <div className="flex items-center justify-between text-black/55 text-[13px]">
            <span>Ödenecek Borçlar</span>
            <ArrowUpRight className="size-4 text-red-600" />
          </div>
          <p className="mt-2.5 text-[28px] font-display font-bold text-red-600">
            {loading ? "..." : formatTL(stats.totalPayableRemaining)}
          </p>
          <span className="text-[12px] text-black/45 mt-1 block">Tedarikçilere kalan</span>
        </Link>

        <div className="rounded-[22px] bg-white p-5 border border-black/5 shadow-sm">
          <div className="flex items-center justify-between text-black/55 text-[13px]">
            <span>Tahsil Edilen Toplam</span>
            <Wallet className="size-4 text-black/50" />
          </div>
          <p className="mt-2.5 text-[28px] font-display font-bold text-[#09090b]">
            {loading ? "..." : formatTL(stats.totalCollected)}
          </p>
          <span className="text-[12px] text-black/45 mt-1 block">Kayıtlı tahsilatlar</span>
        </div>

        <Link
          to="/admin/isletme/siparisler"
          className="rounded-[22px] bg-white p-5 border border-black/5 shadow-sm hover:shadow-md transition"
        >
          <div className="flex items-center justify-between text-black/55 text-[13px]">
            <span>Aktif Siparişler</span>
            <Package className="size-4 text-amber-600" />
          </div>
          <p className="mt-2.5 text-[28px] font-display font-bold text-[#09090b]">
            {loading ? "..." : stats.activeOrdersCount}
          </p>
          <span className="text-[12px] text-black/45 mt-1 block">Hazırlanıyor / Üretimde</span>
        </Link>
      </div>

      {/* Quick Action Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <Link
          to="/admin/isletme/musteriler"
          className="rounded-[16px] bg-white border border-black/5 px-4 py-3 flex items-center gap-2.5 text-[13.5px] font-medium hover:bg-black/5 transition"
        >
          <Users className="size-4 text-blue-600" />
          <span>Müşteri Ekle / Ara</span>
        </Link>
        <Link
          to="/admin/isletme/alacaklar"
          className="rounded-[16px] bg-white border border-black/5 px-4 py-3 flex items-center gap-2.5 text-[13.5px] font-medium hover:bg-black/5 transition"
        >
          <CheckCircle2 className="size-4 text-emerald-600" />
          <span>Tahsilat Gir</span>
        </Link>
        <Link
          to="/admin/isletme/borclar"
          className="rounded-[16px] bg-white border border-black/5 px-4 py-3 flex items-center gap-2.5 text-[13.5px] font-medium hover:bg-black/5 transition"
        >
          <Wallet className="size-4 text-red-600" />
          <span>Borç Ödemesi Gir</span>
        </Link>
        <Link
          to="/admin/isletme/raporlar"
          className="rounded-[16px] bg-white border border-black/5 px-4 py-3 flex items-center gap-2.5 text-[13.5px] font-medium hover:bg-black/5 transition"
        >
          <Calendar className="size-4 text-purple-600" />
          <span>Grafikler & Rapor</span>
        </Link>
      </div>

      {/* Main 2-column content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Due Payments */}
        <div className="bg-white rounded-[22px] border border-black/5 p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-black/5">
            <h3 className="font-display font-bold text-[17px]">Yaklaşan Ödeme & Tahsilatlar</h3>
            <Link to="/admin/isletme/odeme-takvimi" className="text-[12.5px] font-semibold hover:underline">
              Tümü →
            </Link>
          </div>
          {stats.upcomingDue.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-black/45">Bekleyen ödeme yok.</p>
          ) : (
            <div className="divide-y divide-black/5 mt-2">
              {stats.upcomingDue.map((item) => {
                const overdue = item.dueDate && item.dueDate < today;
                return (
                  <div key={item.id} className="py-3 flex items-center justify-between gap-2 text-[13.5px]">
                    <div>
                      <span className="font-semibold block">{item.partyName}</span>
                      <span className={`text-[12px] ${overdue ? "text-red-600 font-semibold" : "text-black/50"}`}>
                        {item.title} · Vade: {formatTrDate(item.dueDate)}
                      </span>
                    </div>
                    <span
                      className={`font-bold ${
                        item.type === "receivable" ? "text-emerald-700" : "text-red-600"
                      }`}
                    >
                      {item.type === "receivable" ? "+" : "-"}
                      {formatTL(item.remainingAmount)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Calendar Reminders */}
        <div className="bg-white rounded-[22px] border border-black/5 p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-black/5">
            <h3 className="font-display font-bold text-[17px] flex items-center gap-2">
              <Bell className="size-4 text-amber-600" />
              <span>Takvim Hatırlatmaları</span>
            </h3>
            <Link to="/admin/isletme/takvim" className="text-[12.5px] font-semibold hover:underline">
              Takvime Git →
            </Link>
          </div>
          {stats.upcomingEvents.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-black/45">Aktif hatırlatma yok.</p>
          ) : (
            <div className="divide-y divide-black/5 mt-2">
              {stats.upcomingEvents.map((ev) => (
                <div key={ev.id} className="py-3 flex items-center justify-between gap-2 text-[13.5px]">
                  <div>
                    <span className="font-semibold block">{ev.title}</span>
                    <span className="text-[12px] text-black/50">
                      {formatTrDate(ev.eventDate)} {ev.startTime ? `· ${ev.startTime}` : ""}
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#f7f6f1] text-[11.5px] font-medium">
                    {ev.category}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Payments */}
        <div className="bg-white rounded-[22px] border border-black/5 p-5 sm:p-6 shadow-sm">
          <h3 className="font-display font-bold text-[17px] pb-3 border-b border-black/5">
            Son Tahsilat & Ödeme Hareketleri
          </h3>
          {stats.recentPayments.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-black/45">Henüz ödeme hareketi yok.</p>
          ) : (
            <div className="divide-y divide-black/5 mt-2">
              {stats.recentPayments.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between text-[13.5px]">
                  <div>
                    <span className="font-semibold block">{p.partyName}</span>
                    <span className="text-[12px] text-black/50">
                      {formatTrDate(p.paymentDate)} · {p.paymentMethod}
                    </span>
                  </div>
                  <span
                    className={`font-bold ${
                      p.type === "receivable" ? "text-emerald-700" : "text-zinc-700"
                    }`}
                  >
                    {p.type === "receivable" ? "+" : "-"}
                    {formatTL(p.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Deliveries */}
        <div className="bg-white rounded-[22px] border border-black/5 p-5 sm:p-6 shadow-sm">
          <h3 className="font-display font-bold text-[17px] pb-3 border-b border-black/5">
            Yaklaşan Sipariş Teslimatları
          </h3>
          {stats.upcomingDeliveries.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-black/45">Planlı teslimat yok.</p>
          ) : (
            <div className="divide-y divide-black/5 mt-2">
              {stats.upcomingDeliveries.map((o) => (
                <div key={o.id} className="py-3 flex items-center justify-between text-[13.5px]">
                  <div>
                    <span className="font-semibold block">{o.customerName}</span>
                    <span className="text-[12px] text-black/50">{o.productName}</span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#f7f6f1] text-[12px] font-semibold">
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
