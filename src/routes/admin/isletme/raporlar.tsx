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
import { Download, Printer } from "lucide-react";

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

    const recTotal = activeRec.reduce((s, r) => s + r.totalAmount, 0);
    const recCollected = activeRec.reduce((s, r) => s + r.paidAmount, 0);
    const recRemaining = activeRec.reduce((s, r) => s + r.remainingAmount, 0);
    const payPaid = activePay.reduce((s, p) => s + p.paidAmount, 0);
    const payRemaining = activePay.reduce((s, p) => s + p.remainingAmount, 0);

    const collectionRate = recTotal > 0 ? Math.round((recCollected / recTotal) * 100) : 0;
    const netPosition = recCollected + recRemaining - payRemaining;
    const overdueAmount = [...activeRec, ...activePay]
      .filter((i) => i.status !== "Tamamlandı" && i.dueDate && i.dueDate < today)
      .reduce((s, i) => s + i.remainingAmount, 0);

    const pieData = [
      { name: "Tahsil Edilen Alacak", value: recCollected, color: "#047857" },
      { name: "Bekleyen Alacak", value: recRemaining, color: "#d97706" },
      { name: "Ödenen Borç", value: payPaid, color: "#334155" },
      { name: "Kalan Borç", value: payRemaining, color: "#b91c1c" },
    ].filter((d) => d.value > 0);

    const ledgerRows = [...activeRec, ...activePay]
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
      ledgerRows,
    };
  }, [bundle, minDate, ledgerFilter, today]);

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

  return (
    <AdminLayout
      title="Finansal Raporlar & Analiz"
      subtitle="Kurumsal alacak-borç pozisyonu, aylık tahsilat akışı ve detaylı cari döküm."
      actions={
        <div className="flex flex-wrap items-center gap-2">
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
      {/* Period Selector */}
      <div className="bg-white rounded-xl p-3.5 border border-zinc-200 mb-5 flex flex-wrap items-center justify-between gap-3">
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
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 mb-6">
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

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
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
      <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-zinc-200 bg-zinc-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-display font-semibold text-[15.5px] text-zinc-900">
            Detaylı Cari Döküm ({reportData.ledgerRows.length})
          </h3>
          <div className="flex items-center gap-1.5">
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
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] font-semibold text-zinc-500 uppercase">
                  <th className="py-2.5 px-4">Tür</th>
                  <th className="py-2.5 px-4">Kişi / Firma</th>
                  <th className="py-2.5 px-4">Açıklama</th>
                  <th className="py-2.5 px-4 text-right">Toplam</th>
                  <th className="py-2.5 px-4 text-right">Ödenen</th>
                  <th className="py-2.5 px-4 text-right">Kalan</th>
                  <th className="py-2.5 px-4">Vade</th>
                  <th className="py-2.5 px-4">Durum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {reportData.ledgerRows.map((row) => (
                  <tr key={row.id} className="hover:bg-zinc-50">
                    <td className="py-2.5 px-4 whitespace-nowrap">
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
                    <td className="py-2.5 px-4 font-medium text-zinc-900 whitespace-nowrap">
                      {row.partyName}
                    </td>
                    <td className="py-2.5 px-4 text-zinc-600">{row.title}</td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap font-medium">
                      {formatTL(row.totalAmount)}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap text-emerald-700 font-medium">
                      {formatTL(row.paidAmount)}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap font-semibold text-zinc-900">
                      {formatTL(row.remainingAmount)}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap text-[12px] text-zinc-500">
                      {formatTrDate(row.dueDate)}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 text-[11.5px] font-medium">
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
    </AdminLayout>
  );
}
