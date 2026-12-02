import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { formatTL, todayIso, useBizBundle } from "@/lib/admin/useBizBundle";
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
      { title: "İşletme Raporları - Parlak Mobilya" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function BizRaporlarPage() {
  const { bundle } = useBizBundle();
  const [range, setRange] = useState<"all" | "7d" | "30d" | "year">("all");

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

    const recCollected = bundle.receivables
      .filter((r) => !r.archived)
      .reduce((s, r) => s + r.paidAmount, 0);
    const recRemaining = bundle.receivables
      .filter((r) => !r.archived)
      .reduce((s, r) => s + r.remainingAmount, 0);
    const payPaid = bundle.payables
      .filter((p) => !p.archived)
      .reduce((s, p) => s + p.paidAmount, 0);
    const payRemaining = bundle.payables
      .filter((p) => !p.archived)
      .reduce((s, p) => s + p.remainingAmount, 0);

    const pieData = [
      { name: "Tahsil Edilen Alacak", value: recCollected, color: "#15803d" },
      { name: "Bekleyen Alacak", value: recRemaining, color: "#d97706" },
      { name: "Ödenen Borç", value: payPaid, color: "#3b82f6" },
      { name: "Kalan Borç", value: payRemaining, color: "#dc2626" },
    ].filter((d) => d.value > 0);

    return { monthlySeries, pieData, recCollected, recRemaining, payPaid, payRemaining };
  }, [bundle, minDate]);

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
      subtitle="Gerçek tahsilat, borç ödeme grafikleri ve Excel/PDF dışa aktarma."
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 hover:bg-emerald-800 px-4 py-2 text-[13px] font-semibold text-white cursor-pointer"
          >
            <Download className="size-4" />
            <span>Excel (CSV) İndir</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/15 bg-white px-4 py-2 text-[13px] font-semibold hover:bg-black/5 cursor-pointer"
          >
            <Printer className="size-4" />
            <span>Yazdır / PDF</span>
          </button>
        </div>
      }
    >
      <div className="bg-white rounded-[20px] p-4 border border-black/5 shadow-sm mb-6 flex flex-wrap items-center gap-2">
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
            className={`px-4 py-1.5 rounded-full text-[13px] font-medium cursor-pointer ${
              range === f.id ? "bg-black text-white" : "bg-[#f7f6f1] text-black/70"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Summary numbers */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-[20px] p-5 border border-black/5">
          <span className="text-[12px] text-black/55">Tahsil Edilen</span>
          <p className="mt-1 text-[22px] font-bold text-emerald-700">{formatTL(reportData.recCollected)}</p>
        </div>
        <div className="bg-white rounded-[20px] p-5 border border-black/5">
          <span className="text-[12px] text-black/55">Bekleyen Alacak</span>
          <p className="mt-1 text-[22px] font-bold text-amber-700">{formatTL(reportData.recRemaining)}</p>
        </div>
        <div className="bg-white rounded-[20px] p-5 border border-black/5">
          <span className="text-[12px] text-black/55">Ödenen Borç</span>
          <p className="mt-1 text-[22px] font-bold text-blue-700">{formatTL(reportData.payPaid)}</p>
        </div>
        <div className="bg-white rounded-[20px] p-5 border border-black/5">
          <span className="text-[12px] text-black/55">Kalan Borç</span>
          <p className="mt-1 text-[22px] font-bold text-red-600">{formatTL(reportData.payRemaining)}</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-[22px] border border-black/5 p-6 shadow-sm">
          <h3 className="font-display font-bold text-[17px] mb-4">
            Aylık Tahsilat & Borç Ödemeleri
          </h3>
          {reportData.monthlySeries.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-[13.5px] text-black/45">
              Seçili aralıkta ödeme hareketi bulunmuyor.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={reportData.monthlySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip formatter={(val: unknown) => formatTL(Number(val))} />
                  <Bar dataKey="tahsilat" name="Tahsilat" fill="#15803d" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="borcOdeme" name="Borç Ödemesi" fill="#dc2626" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white rounded-[22px] border border-black/5 p-6 shadow-sm">
          <h3 className="font-display font-bold text-[17px] mb-4">Alacak & Borç Dağılımı</h3>
          {reportData.pieData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-[13.5px] text-black/45">
              Henüz cari kayıt bulunmuyor.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={reportData.pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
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
                  <div key={idx} className="flex items-center justify-between rounded-xl bg-[#f7f6f1] px-3 py-2">
                    <span className="flex items-center gap-2 text-black/75">
                      <span className="size-2.5 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
                      <span className="truncate">{entry.name}</span>
                    </span>
                    <span className="font-semibold text-[#09090b] ml-2 shrink-0">{formatTL(entry.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
