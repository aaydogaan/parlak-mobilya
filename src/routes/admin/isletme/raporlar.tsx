import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { formatTL, formatTrDate, todayIso, useBizBundle } from "@/lib/admin/useBizBundle";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Database, Download, Printer } from "lucide-react";

export const Route = createFileRoute("/admin/isletme/raporlar")({
  component: BizRaporlarPage,
  head: () => ({
    meta: [
      { title: "Finansal Raporlar & Analiz - Parlak İşletme Yönetimi" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function BizRaporlarPage() {
  const { bundle } = useBizBundle();
  const [range, setRange] = useState<"all" | "7d" | "30d" | "year">("all");
  const [ledgerFilter, setLedgerFilter] = useState<"all" | "receivable" | "payable">("all");
  const today = todayIso();

  const minDate = useMemo(() => {
    const now = new Date();
    if (range === "7d") {
      now.setDate(now.getDate() - 7);
      return now.toISOString().slice(0, 10);
    }
    if (range === "30d") {
      now.setDate(now.getDate() - 30);
      return now.toISOString().slice(0, 10);
    }
    if (range === "year") {
      return `${now.getFullYear()}-01-01`;
    }
    return "0000-01-01";
  }, [range]);

  const reportData = useMemo(() => {
    const monthlyMap = new Map<string, { month: string; tahsilat: number; borcOdeme: number }>();

    for (const item of bundle.receivables) {
      if (item.archived) continue;
      for (const p of item.payments) {
        if (p.paymentDate < minDate) continue;
        const m = p.paymentDate.slice(0, 7);
        const cur = monthlyMap.get(m) ?? { month: m, tahsilat: 0, borcOdeme: 0 };
        cur.tahsilat += p.amount;
        monthlyMap.set(m, cur);
      }
    }

    for (const item of bundle.payables) {
      if (item.archived) continue;
      for (const p of item.payments) {
        if (p.paymentDate < minDate) continue;
        const m = p.paymentDate.slice(0, 7);
        const cur = monthlyMap.get(m) ?? { month: m, tahsilat: 0, borcOdeme: 0 };
        cur.borcOdeme += p.amount;
        monthlyMap.set(m, cur);
      }
    }

    const monthlySeries = Array.from(monthlyMap.values()).sort((a, b) =>
      a.month.localeCompare(b.month),
    );

    const activeRec = bundle.receivables.filter((r) => !r.archived);
    const activePay = bundle.payables.filter((p) => !p.archived);

    const rangeRec =
      range === "all"
        ? activeRec
        : activeRec.filter(
            (r) =>
              r.createdAt.slice(0, 10) >= minDate ||
              r.payments.some((p) => p.paymentDate >= minDate),
          );
    const rangePay =
      range === "all"
        ? activePay
        : activePay.filter(
            (p) =>
              p.createdAt.slice(0, 10) >= minDate ||
              p.payments.some((pay) => pay.paymentDate >= minDate),
          );

    const recTotal = rangeRec.reduce((s, r) => s + r.totalAmount, 0);
    const recCollected =
      range === "all"
        ? rangeRec.reduce((s, r) => s + r.paidAmount, 0)
        : rangeRec.reduce(
            (s, r) =>
              s + r.payments.filter((p) => p.paymentDate >= minDate).reduce((ps, p) => ps + p.amount, 0),
            0,
          );
    const recRemaining = rangeRec.reduce((s, r) => s + r.remainingAmount, 0);
    const payPaid =
      range === "all"
        ? rangePay.reduce((s, p) => s + p.paidAmount, 0)
        : rangePay.reduce(
            (s, p) =>
              s + p.payments.filter((pay) => pay.paymentDate >= minDate).reduce((ps, pay) => ps + pay.amount, 0),
            0,
          );
    const payRemaining = rangePay.reduce((s, p) => s + p.remainingAmount, 0);

    const collectionRate = recTotal > 0 ? Math.round((recCollected / recTotal) * 100) : 0;
    const netPosition = recCollected + recRemaining - payRemaining;
    const overdueAmount = [...rangeRec, ...rangePay]
      .filter((i) => i.status !== "Tamamlandı" && i.dueDate && i.dueDate < today)
      .reduce((s, i) => s + i.remainingAmount, 0);

    const activeOrders = bundle.orders.filter(
      (o) => !o.archived && o.status !== "İptal" && (range === "all" || o.createdAt.slice(0, 10) >= minDate),
    );
    const orderRevenue = activeOrders.reduce((s, o) => s + o.totalAmount, 0);
    const orderCost = activeOrders.reduce((s, o) => s + (o.costAmount || 0), 0);
    const orderProfit = orderRevenue - orderCost;

    const pieData = [
      { name: "Tahsil Edilen Alacak", value: recCollected, color: "#047857" },
      { name: "Bekleyen Alacak", value: recRemaining, color: "#d97706" },
      { name: "Ödenen Borç", value: payPaid, color: "#334155" },
      { name: "Kalan Borç", value: payRemaining, color: "#b91c1c" },
    ].filter((d) => d.value > 0);

    const ledgerRows = [...rangeRec, ...rangePay]
      .filter((item) => (ledgerFilter === "all" ? true : item.type === ledgerFilter))
      .sort((a, b) => b.id - a.id);

    return {
      monthlySeries,
      pieData,
      recCollected,
      recRemaining,
      payPaid,
      payRemaining,
      collectionRate,
      netPosition,
      overdueAmount,
      orderRevenue,
      orderCost,
      orderProfit,
      ledgerRows,
    };
  }, [bundle, minDate, range, ledgerFilter, today]);

  function csvCell(val: string | number | null | undefined): string {
    const raw = String(val ?? "");
    const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replace(/"/g, '""')}"`;
  }

  function exportCsv() {
    const rows: string[] = [
      "Tür;Kişi/Firma;Açıklama;Toplam Tutar;Ödenen/Alınan;Kalan;Vade Tarihi;Durum",
    ];
    for (const r of bundle.receivables.filter((x) => !x.archived)) {
      rows.push(
        [
          "Alacak",
          r.partyName,
          r.title,
          r.totalAmount,
          r.paidAmount,
          r.remainingAmount,
          r.dueDate || "",
          r.status,
        ]
          .map(csvCell)
          .join(";"),
      );
    }
    for (const p of bundle.payables.filter((x) => !x.archived)) {
      rows.push(
        [
          "Borç",
          p.partyName,
          p.title,
          p.totalAmount,
          p.paidAmount,
          p.remainingAmount,
          p.dueDate || "",
          p.status,
        ]
          .map(csvCell)
          .join(";"),
      );
    }

    const csv = "\uFEFF" + rows.join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `parlak-mobilya-rapor-${todayIso()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportBackupJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      company: "Parlak Mobilya & Dekorasyon",
      ...bundle,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `parlak-mobilya-tam-yedek-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AdminLayout
      title="Finansal Raporlar & Analiz"
      subtitle="Kurumsal alacak-borç pozisyonu, aylık tahsilat akışı ve detaylı cari döküm."
      actions={
        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={exportBackupJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-[13px] font-semibold text-zinc-800 hover:bg-zinc-50 cursor-pointer"
          >
            <Database className="size-4" />
            <span>Tam Yedek (JSON)</span>
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-3.5 py-2 text-[13px] font-semibold text-white cursor-pointer"
          >
            <Download className="size-4" />
            <span>Excel (CSV)</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-[13px] font-semibold text-zinc-800 hover:bg-zinc-50 cursor-pointer"
          >
            <Printer className="size-4" />
            <span>Yazdır / PDF</span>
          </button>
        </div>
      }
    >
      {/* Print-only Corporate Letterhead */}
      <div className="hidden print-only-block pb-4 mb-5 border-b-2 border-zinc-900">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-[20px] font-bold text-zinc-900">Parlak Mobilya &amp; Dekorasyon</h1>
            <p className="text-[11px] text-zinc-600 mt-0.5">
              Horozluhan Mah. Saraycık Sok. No:50, Selçuklu / Konya · Tel: 0507 172 11 96
            </p>
          </div>
          <div className="text-right">
            <span className="text-[12.5px] font-semibold text-zinc-900 block">Finansal Durum &amp; Cari Raporu</span>
            <span className="text-[11px] text-zinc-500">Tarih: {new Date().toLocaleDateString("tr-TR")}</span>
          </div>
        </div>
      </div>

      {/* Period Selector */}
      <div className="no-print bg-white rounded-xl p-3.5 border border-zinc-200 mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "all", label: "Tüm Zamanlar" },
            { id: "7d", label: "Son 7 Gün" },
            { id: "30d", label: "Son 30 Gün" },
            { id: "year", label: "Bu Yıl" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setRange(f.id as any)}
              className={`px-3.5 py-1.5 rounded-lg text-[13px] font-medium cursor-pointer ${
                range === f.id
                  ? "bg-zinc-900 text-white"
                  : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <span className="text-[12.5px] text-zinc-500">
          Tahsilat Performansı: <strong className="text-zinc-900">%{reportData.collectionRate}</strong>
        </span>
      </div>

      {/* Corporate Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 print:grid-cols-5 gap-4 print:gap-2.5 mb-6 print:mb-4">
        <div className="bg-white rounded-xl p-4 border border-zinc-200">
          <span className="text-[11.5px] font-medium text-zinc-500 uppercase">Tahsil Edilen</span>
          <p className="mt-1.5 text-[22px] font-bold text-emerald-700">{formatTL(reportData.recCollected)}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-zinc-200">
          <span className="text-[11.5px] font-medium text-zinc-500 uppercase">Bekleyen Alacak</span>
          <p className="mt-1.5 text-[22px] font-bold text-amber-700">{formatTL(reportData.recRemaining)}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-zinc-200">
          <span className="text-[11.5px] font-medium text-zinc-500 uppercase">Ödenen Borç</span>
          <p className="mt-1.5 text-[22px] font-bold text-zinc-800">{formatTL(reportData.payPaid)}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-zinc-200">
          <span className="text-[11.5px] font-medium text-zinc-500 uppercase">Kalan Borç</span>
          <p className="mt-1.5 text-[22px] font-bold text-red-700">{formatTL(reportData.payRemaining)}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-zinc-200">
          <span className="text-[11.5px] font-medium text-zinc-500 uppercase">Vadesi Geçen Risk</span>
          <p className="mt-1.5 text-[22px] font-bold text-zinc-900">{formatTL(reportData.overdueAmount)}</p>
        </div>
      </div>

      {/* Order Profitability Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-4 print:gap-2.5 mb-6 print:mb-4">
        <div className="bg-white rounded-xl p-4 border border-zinc-200">
          <span className="text-[11.5px] font-medium text-zinc-500 uppercase">Sipariş Cirosu</span>
          <p className="mt-1 text-[20px] font-bold text-zinc-900">{formatTL(reportData.orderRevenue)}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-zinc-200">
          <span className="text-[11.5px] font-medium text-zinc-500 uppercase">Kayıtlı Sipariş Maliyeti</span>
          <p className="mt-1 text-[20px] font-bold text-zinc-700">{formatTL(reportData.orderCost)}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-zinc-200">
          <span className="text-[11.5px] font-medium text-zinc-500 uppercase">Net Proje Kârı</span>
          <p className={`mt-1 text-[20px] font-bold ${reportData.orderProfit >= 0 ? "text-emerald-700" : "text-red-700"}`}>
            {formatTL(reportData.orderProfit)}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 print:grid-cols-2 gap-5 print:gap-3 mb-6 print:mb-4 print-avoid-break">
        <div className="bg-white rounded-xl border border-zinc-200 p-5">
          <h3 className="font-display font-semibold text-[16px] text-zinc-900 mb-4">
            Aylık Tahsilat & Borç Ödemeleri
          </h3>
          {reportData.monthlySeries.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-[13px] text-zinc-500">
              Seçili aralıkta ödeme hareketi bulunmuyor.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={reportData.monthlySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip formatter={(val: unknown) => formatTL(Number(val))} />
                  <Bar dataKey="tahsilat" name="Tahsilat" fill="#047857" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="borcOdeme" name="Borç Ödemesi" fill="#b91c1c" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-zinc-200 p-5">
          <h3 className="font-display font-semibold text-[16px] text-zinc-900 mb-4">
            Cari Pozisyon Dağılımı
          </h3>
          {reportData.pieData.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-[13px] text-zinc-500">
              Henüz cari kayıt bulunmuyor.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={reportData.pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={76}
                      label={false}
                    >
                      {reportData.pieData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val: unknown) => formatTL(Number(val))} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[12.5px]">
                {reportData.pieData.map((entry, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2"
                  >
                    <span className="flex items-center gap-2 text-zinc-700 min-w-0">
                      <span
                        className="size-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: entry.color }}
                      />
                      <span className="truncate">{entry.name}</span>
                    </span>
                    <span className="font-semibold text-zinc-900 ml-2 shrink-0">
                      {formatTL(entry.value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Detailed Ledger Table */}
      <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden print:overflow-visible">
        <div className="px-5 py-3.5 border-b border-zinc-200 bg-zinc-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-display font-semibold text-[15.5px] text-zinc-900">
            Detaylı Cari Döküm ({reportData.ledgerRows.length})
          </h3>
          <div className="no-print flex items-center gap-1.5">
            {[
              { id: "all", label: "Tümü" },
              { id: "receivable", label: "Alacaklar" },
              { id: "payable", label: "Borçlar" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setLedgerFilter(f.id as any)}
                className={`px-3 py-1 rounded-md text-[12px] font-medium cursor-pointer ${
                  ledgerFilter === f.id
                    ? "bg-zinc-900 text-white"
                    : "bg-white border border-zinc-200 text-zinc-700"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {reportData.ledgerRows.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-zinc-500">Kayıt bulunmuyor.</p>
        ) : (
          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full text-left border-collapse text-[13px] print:text-[11px]">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] print:text-[10px] font-semibold text-zinc-500 uppercase">
                  <th className="py-2.5 px-4 print:py-1.5 print:px-2">Tür</th>
                  <th className="py-2.5 px-4 print:py-1.5 print:px-2">Kişi / Firma</th>
                  <th className="py-2.5 px-4 print:py-1.5 print:px-2">Açıklama</th>
                  <th className="py-2.5 px-4 print:py-1.5 print:px-2 text-right">Toplam</th>
                  <th className="py-2.5 px-4 print:py-1.5 print:px-2 text-right">Ödenen</th>
                  <th className="py-2.5 px-4 print:py-1.5 print:px-2 text-right">Kalan</th>
                  <th className="py-2.5 px-4 print:py-1.5 print:px-2">Vade</th>
                  <th className="py-2.5 px-4 print:py-1.5 print:px-2">Durum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {reportData.ledgerRows.map((row) => (
                  <tr key={row.id} className="hover:bg-zinc-50">
                    <td className="py-2.5 px-4 print:py-1.5 print:px-2 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                          row.type === "receivable"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {row.type === "receivable" ? "Alacak" : "Borç"}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 print:py-1.5 print:px-2 font-medium text-zinc-900 whitespace-nowrap">
                      {row.partyName}
                    </td>
                    <td className="py-2.5 px-4 print:py-1.5 print:px-2 text-zinc-600">{row.title}</td>
                    <td className="py-2.5 px-4 print:py-1.5 print:px-2 text-right whitespace-nowrap font-medium">
                      {formatTL(row.totalAmount)}
                    </td>
                    <td className="py-2.5 px-4 print:py-1.5 print:px-2 text-right whitespace-nowrap text-emerald-700 font-medium">
                      {formatTL(row.paidAmount)}
                    </td>
                    <td className="py-2.5 px-4 print:py-1.5 print:px-2 text-right whitespace-nowrap font-semibold text-zinc-900">
                      {formatTL(row.remainingAmount)}
                    </td>
                    <td className="py-2.5 px-4 print:py-1.5 print:px-2 whitespace-nowrap text-[12px] print:text-[10.5px] text-zinc-500">
                      {formatTrDate(row.dueDate)}
                    </td>
                    <td className="py-2.5 px-4 print:py-1.5 print:px-2 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 text-[11.5px] print:text-[10px] font-medium">
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Print-only Signature Footer */}
      <div className="hidden print-only-block pt-8 mt-6 border-t border-zinc-200">
        <div className="flex items-end justify-between text-[11.5px] text-zinc-600">
          <div>
            <p className="font-semibold text-zinc-900">Parlak Mobilya &amp; Dekorasyon</p>
            <p className="text-[10.5px] text-zinc-500 mt-0.5">Bu rapor işletme yönetim panelinden üretilmiştir.</p>
          </div>
          <div className="text-right">
            <p className="mt-8 border-t border-zinc-300 pt-1.5 w-44">Yönetici Onayı</p>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
