import { useMemo, useState } from "react";
import { notifyError } from "@/lib/admin/notify";
import { createFileRoute } from "@tanstack/react-router";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { formatTL, formatTrDate, formatWhatsAppUrl, useBizBundle, useBodyScrollLock } from "@/lib/admin/useBizBundle";
import {
  archiveBizSupplierServerFn,
  deleteBizSupplierServerFn,
  saveBizSupplierServerFn,
  type BizSupplier,
} from "@/lib/server/business";
import { AlertTriangle, Archive, Building2, ChevronLeft, ChevronRight, Edit3, FileText, MessageCircle, Phone, Plus, Printer, Search, Trash2, X } from "lucide-react";

const PAGE_SIZE = 20;

export const Route = createFileRoute("/admin/isletme/tedarikciler")({
  component: BizTedarikcilerPage,
  head: () => ({
    meta: [
      { title: "Tedarikçiler - Parlak İşletme Yönetimi" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function BizTedarikcilerPage() {
  const { bundle, setBundle, loading } = useBizBundle();
  const [search, setSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BizSupplier | null>(null);
  const [name, setName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [detailSupplier, setDetailSupplier] = useState<BizSupplier | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BizSupplier | null>(null);
  const [page, setPage] = useState(1);

  useBodyScrollLock(modalOpen || Boolean(detailSupplier) || Boolean(deleteTarget));

  const filtered = useMemo(() => {
    return bundle.suppliers.filter((s) => {
      if (showArchived ? !s.archived : s.archived) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        (s.contactName || "").toLowerCase().includes(q) ||
        (s.phone || "").includes(search)
      );
    });
  }, [bundle.suppliers, showArchived, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function getSupplierPayable(s: BizSupplier) {
    const payables = bundle.payables.filter(
      (p) => !p.archived && (p.supplierId === s.id || p.partyName === s.name),
    );
    const receivables = bundle.receivables.filter(
      (r) => !r.archived && (r.supplierId === s.id || r.partyName === s.name),
    );
    const statementRows: Array<{
      date: string;
      description: string;
      debt: number;
      paid: number;
      method?: string;
    }> = [];

    for (const p of payables) {
      statementRows.push({
        date: p.createdAt.slice(0, 10),
        description: `Borç / Alım: ${p.title}`,
        debt: p.totalAmount,
        paid: 0,
      });
      for (const pay of p.payments) {
        statementRows.push({
          date: pay.paymentDate,
          description: `Ödeme (${p.title})${pay.note ? ` — ${pay.note}` : ""}`,
          debt: 0,
          paid: pay.amount,
          method: pay.paymentMethod,
        });
      }
    }
    for (const r of receivables) {
      statementRows.push({
        date: r.createdAt.slice(0, 10),
        description: `Tedarikçiden Alacak / İade: ${r.title}`,
        debt: 0,
        paid: r.totalAmount,
      });
      for (const pay of r.payments) {
        statementRows.push({
          date: pay.paymentDate,
          description: `Tahsilat (${r.title})${pay.note ? ` — ${pay.note}` : ""}`,
          debt: pay.amount,
          paid: 0,
          method: pay.paymentMethod,
        });
      }
    }
    statementRows.sort((a, b) => a.date.localeCompare(b.date));

    return {
      total: payables.reduce((sum, p) => sum + p.totalAmount, 0),
      paid: payables.reduce((sum, p) => sum + p.paidAmount, 0),
      remaining: payables.reduce((sum, p) => sum + p.remainingAmount, 0),
      statementRows,
    };
  }

  const detailStats = detailSupplier ? getSupplierPayable(detailSupplier) : null;

  function openCreate() {
    setEditing(null);
    setName("");
    setContactName("");
    setPhone("");
    setEmail("");
    setAddress("");
    setNotes("");
    setModalOpen(true);
  }

  function openEdit(s: BizSupplier) {
    setEditing(s);
    setName(s.name);
    setContactName(s.contactName || "");
    setPhone(s.phone || "");
    setEmail(s.email || "");
    setAddress(s.address || "");
    setNotes(s.notes || "");
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const next = await saveBizSupplierServerFn({
        data: {
          id: editing?.id,
          name: name.trim(),
          contactName: contactName.trim() || null,
          phone: phone.trim() || null,
          email: email.trim() || null,
          address: address.trim() || null,
          notes: notes.trim() || null,
        },
      });
      setBundle(next);
      setModalOpen(false);
    } catch (err: any) {
      notifyError(err, "Tedarikçi kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(s: BizSupplier) {
    try {
      const next = await archiveBizSupplierServerFn({ data: { id: s.id, archived: !s.archived } });
      setBundle(next);
    } catch (err: any) {
      notifyError(err, "İşlem başarısız.");
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      const next = await deleteBizSupplierServerFn({ data: { id: deleteTarget.id } });
      setBundle(next);
      setDeleteTarget(null);
    } catch (err: any) {
      notifyError(err, "Tedarikçi silinemedi.");
    }
  }

  return (
    <AdminLayout
      title="Tedarikçiler & Firmalar"
      subtitle="Malzeme, hırdavat, plaka ve nakliye çalıştığınız firma bilgileri ve borç bakiyeleri."
      actions={
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-full bg-black px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-zinc-800 transition shadow-sm cursor-pointer"
        >
          <Plus className="size-4" />
          <span>Yeni Tedarikçi Ekle</span>
        </button>
      }
    >
      <div className="bg-white rounded-[20px] p-4 border border-black/5 shadow-sm mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-black/40" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Firma adı, yetkili veya telefon ara..."
            className="w-full rounded-full bg-[#f7f6f1] border border-black/5 py-2 pl-10 pr-4 text-[13.5px] focus:bg-white focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => setShowArchived((v) => !v)}
          className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium cursor-pointer inline-flex items-center gap-1.5 ${
            showArchived ? "bg-amber-100 text-amber-900" : "bg-[#f7f6f1] text-black/65"
          }`}
        >
          <Archive className="size-3.5" />
          <span>{showArchived ? "Arşivdeki Tedarikçiler" : "Arşivi Göster"}</span>
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl p-12 text-center text-zinc-500 border border-zinc-200">
          Yükleniyor...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center border border-zinc-200">
          <Building2 className="size-9 text-zinc-300 mx-auto mb-2.5" />
          <p className="text-[14.5px] font-medium text-zinc-600">Kayıtlı tedarikçi bulunamadı.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-zinc-50 border-b border-zinc-200 text-[11px] font-semibold text-zinc-500 uppercase">
                  <th className="py-3 px-4">Firma / Kişi</th>
                  <th className="py-3 px-4">Yetkili</th>
                  <th className="py-3 px-4">Telefon</th>
                  <th className="py-3 px-4 text-right">Kalan Borç</th>
                  <th className="py-3 px-4 text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {paged.map((s) => {
                  const st = getSupplierPayable(s);
                  return (
                    <tr key={s.id} className="hover:bg-zinc-50/70 transition">
                      <td className="py-3 px-4 font-semibold text-zinc-900">{s.name}</td>
                      <td className="py-3 px-4 text-zinc-600">{s.contactName || "—"}</td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {s.phone ? (
                          <a
                            href={`tel:${s.phone.replace(/\s+/g, "")}`}
                            className="inline-flex items-center gap-1 text-emerald-700 font-medium hover:underline"
                          >
                            <Phone className="size-3" />
                            <span>{s.phone}</span>
                          </a>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span className={`font-bold ${st.remaining > 0 ? "text-red-600" : "text-zinc-500"}`}>
                          {formatTL(st.remaining)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {s.phone && (
                            <a
                              href={formatWhatsAppUrl(
                                s.phone,
                                `Merhaba ${s.contactName || s.name}, Parlak Mobilya & Dekorasyon'dan iletişime geçiyoruz.`,
                              )}
                              target="_blank"
                              rel="noreferrer"
                              title="WhatsApp'tan Yaz"
                              className="p-1.5 rounded-md border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            >
                              <MessageCircle className="size-3.5" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => setDetailSupplier(s)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-zinc-900 text-white text-[11.5px] font-medium hover:bg-zinc-800 cursor-pointer"
                          >
                            <FileText className="size-3" />
                            <span>Cari Ekstre</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(s)}
                            className="p-1.5 rounded-md border border-zinc-200 text-zinc-600 hover:bg-zinc-100 cursor-pointer"
                            title="Düzenle"
                          >
                            <Edit3 className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleArchive(s)}
                            className="p-1.5 rounded-md border border-zinc-200 text-zinc-500 hover:bg-zinc-100 cursor-pointer"
                            title={s.archived ? "Arşivden Çıkar" : "Arşivle"}
                          >
                            <Archive className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(s)}
                            className="p-1.5 rounded-md border border-zinc-200 text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Kalıcı Sil"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="md:hidden divide-y divide-zinc-200">
            {paged.map((s) => {
              const st = getSupplierPayable(s);
              return (
                <div key={s.id} className="p-4 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-[14.5px] text-zinc-900 truncate">{s.name}</h3>
                    <span className="text-[12px] text-zinc-500 block">
                      {s.phone || "Telefon yok"} · Borç: {formatTL(st.remaining)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setDetailSupplier(s)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-900 text-white text-[11.5px] font-medium cursor-pointer"
                    >
                      <FileText className="size-3" />
                      <span>Ekstre</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(s)}
                      className="p-1.5 rounded-lg border border-zinc-200 text-zinc-600 cursor-pointer"
                    >
                      <Edit3 className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleArchive(s)}
                      className="p-1.5 rounded-lg border border-zinc-200 text-zinc-500 cursor-pointer"
                    >
                      <Archive className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(s)}
                      className="p-1.5 rounded-lg border border-zinc-200 text-red-600 cursor-pointer"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-zinc-200 bg-zinc-50 flex items-center justify-between text-[12.5px] text-zinc-600">
              <span>
                Toplam <strong>{filtered.length}</strong> tedarikçi · Sayfa{" "}
                <strong>{safePage}</strong> / {totalPages}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg border border-zinc-300 bg-white disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="p-1.5 rounded-lg border border-zinc-300 bg-white disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl border border-zinc-200 text-center">
            <div className="mx-auto size-11 rounded-full bg-red-50 text-red-600 flex items-center justify-center mb-3">
              <AlertTriangle className="size-5" />
            </div>
            <h3 className="font-display font-semibold text-[18px]">Tedarikçiyi Kalıcı Sil?</h3>
            <p className="mt-2 text-[13.5px] text-zinc-600">
              <strong>{deleteTarget.name}</strong> kaydı kalıcı olarak silinecektir.
            </p>
            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 rounded-lg border border-zinc-300 py-2 text-[13.5px] cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="flex-1 rounded-lg bg-red-600 py-2 text-[13.5px] font-semibold text-white hover:bg-red-700 cursor-pointer"
              >
                Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}

      {detailSupplier && detailStats && (
        <div className="print-modal-root fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-3 sm:p-4 overscroll-contain">
          <div className="print-modal-card relative w-full max-w-3xl rounded-xl bg-white shadow-2xl border border-zinc-200 max-h-[88dvh] flex flex-col overflow-hidden overscroll-contain">
            <div className="hidden print-only-block pb-4 mb-4 border-b-2 border-zinc-900">
              <div className="flex items-start justify-between">
                <div>
                  <h1 className="text-[20px] font-bold text-zinc-900">
                    Parlak Mobilya &amp; Dekorasyon
                  </h1>
                  <p className="text-[11px] text-zinc-600 mt-0.5">
                    Horozluhan Mah. Saraycık Sok. No:50, Selçuklu / Konya · Tel: 0507 172 11 96
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[12px] font-semibold text-zinc-900 block">
                    Tedarikçi Cari Hesap Ekstresi
                  </span>
                  <span className="text-[11px] text-zinc-500">
                    Düzenlenme: {new Date().toLocaleDateString("tr-TR")}
                  </span>
                </div>
              </div>
            </div>

            <div className="px-5 py-4 sm:px-6 border-b border-zinc-200 bg-zinc-50 flex items-start justify-between gap-4">
              <div>
                <span className="text-[12px] font-medium text-zinc-500">
                  Tedarikçi Cari Ekstresi · Parlak Mobilya
                </span>
                <h3 className="font-display font-bold text-[19px] text-zinc-900 mt-0.5">
                  {detailSupplier.name}
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-zinc-600">
                  {detailSupplier.contactName && <span>Yetkili: {detailSupplier.contactName}</span>}
                  {detailSupplier.phone && <span>Tel: {detailSupplier.phone}</span>}
                  {detailSupplier.address && <span>Adres: {detailSupplier.address}</span>}
                </div>
              </div>
              <div className="no-print flex items-center gap-1.5 shrink-0">
                {detailSupplier.phone && (
                  <a
                    href={formatWhatsAppUrl(
                      detailSupplier.phone,
                      `Merhaba ${detailSupplier.contactName || detailSupplier.name}, Parlak Mobilya & Dekorasyon'dan cari hesap hakkında iletişime geçiyoruz.`,
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 text-[12.5px] font-medium text-emerald-800 hover:bg-emerald-100"
                  >
                    <MessageCircle className="size-3.5" />
                    <span>WhatsApp</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-300 bg-white text-[12.5px] font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                >
                  <Printer className="size-3.5" />
                  <span>A4 Yazdır</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDetailSupplier(null)}
                  className="p-1.5 text-zinc-400 hover:text-zinc-800 cursor-pointer"
                >
                  <X className="size-5" />
                </button>
              </div>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200 rounded-lg border border-zinc-200 bg-zinc-50">
                <div className="p-3.5">
                  <span className="text-[11.5px] font-medium text-zinc-500 uppercase tracking-wide block">
                    Toplam Borç / Alım
                  </span>
                  <span className="mt-1 text-[18px] font-bold text-zinc-900 block">
                    {formatTL(detailStats.total)}
                  </span>
                </div>
                <div className="p-3.5">
                  <span className="text-[11.5px] font-medium text-zinc-500 uppercase tracking-wide block">
                    Ödenen Tutar
                  </span>
                  <span className="mt-1 text-[18px] font-bold text-emerald-700 block">
                    {formatTL(detailStats.paid)}
                  </span>
                </div>
                <div className="p-3.5">
                  <span className="text-[11.5px] font-medium text-zinc-500 uppercase tracking-wide block">
                    Kalan Borç Bakiyesi
                  </span>
                  <span
                    className={`mt-1 text-[18px] font-bold block ${
                      detailStats.remaining > 0 ? "text-red-700" : "text-zinc-900"
                    }`}
                  >
                    {formatTL(detailStats.remaining)}
                  </span>
                </div>
              </div>

              {detailSupplier.notes && (
                <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-[13px] text-zinc-700">
                  <strong className="text-zinc-900">Tedarikçi Notu:</strong> {detailSupplier.notes}
                </div>
              )}

              <div>
                <h4 className="text-[12px] font-semibold text-zinc-500 uppercase tracking-wider mb-2.5">
                  Hesap Hareketleri ({detailStats.statementRows.length})
                </h4>
                {detailStats.statementRows.length === 0 ? (
                  <p className="text-[13px] text-zinc-500 py-6 text-center border border-zinc-200 rounded-lg">
                    Bu tedarikçiye ait cari hesap hareketi bulunmuyor.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-zinc-200">
                    <table className="w-full text-left border-collapse text-[13px]">
                      <thead>
                        <tr className="bg-zinc-50 border-b border-zinc-200 text-[11.5px] font-semibold text-zinc-600 uppercase">
                          <th className="py-2.5 px-3.5">Tarih</th>
                          <th className="py-2.5 px-3.5">Açıklama</th>
                          <th className="py-2.5 px-3.5 text-right">Alım / Borç</th>
                          <th className="py-2.5 px-3.5 text-right">Ödenen</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200">
                        {detailStats.statementRows.map((row, idx) => (
                          <tr key={idx} className="hover:bg-zinc-50/70">
                            <td className="py-2.5 px-3.5 whitespace-nowrap font-mono text-[12px] text-zinc-600">
                              {formatTrDate(row.date)}
                            </td>
                            <td className="py-2.5 px-3.5 text-zinc-800">
                              {row.description}
                              {row.method ? (
                                <span className="ml-1.5 text-[11px] text-zinc-500">({row.method})</span>
                              ) : null}
                            </td>
                            <td className="py-2.5 px-3.5 text-right whitespace-nowrap font-medium text-zinc-900">
                              {row.debt > 0 ? formatTL(row.debt) : "—"}
                            </td>
                            <td className="py-2.5 px-3.5 text-right whitespace-nowrap font-semibold text-emerald-700">
                              {row.paid > 0 ? formatTL(row.paid) : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="hidden print-only-block pt-8 mt-6 border-t border-zinc-200">
                <div className="grid grid-cols-2 gap-8 text-[11.5px] text-zinc-600">
                  <div>
                    <p className="font-semibold text-zinc-900">Parlak Mobilya &amp; Dekorasyon</p>
                    <p className="mt-8 border-t border-zinc-300 pt-1.5 w-48">Yetkili İmza / Kaşe</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-zinc-900">Tedarikçi Mutabakatı</p>
                    <p className="mt-8 border-t border-zinc-300 pt-1.5 w-48 ml-auto">İmza / Kaşe</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 overscroll-contain">
          <div className="relative w-full max-w-lg rounded-xl bg-white p-5 sm:p-6 shadow-2xl border border-zinc-200 max-h-[88dvh] overflow-y-auto overflow-x-hidden overscroll-contain">
            <div className="flex items-center justify-between pb-3.5 border-b border-zinc-200">
              <h3 className="font-display font-bold text-[18px] text-zinc-900">
                {editing ? "Tedarikçiyi Düzenle" : "Yeni Tedarikçi Ekle"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-zinc-400 hover:text-zinc-900 cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="mt-4 space-y-3.5 text-[14px]">
              <div>
                <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">Firma / Kişi Adı *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-w-0 rounded-lg border border-zinc-300 px-3.5 py-2 focus:border-zinc-900 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">Yetkili Kişi</label>
                  <input
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="w-full min-w-0 rounded-lg border border-zinc-300 px-3.5 py-2 focus:border-zinc-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">Telefon</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full min-w-0 rounded-lg border border-zinc-300 px-3.5 py-2 focus:border-zinc-900 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">E-posta</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-w-0 rounded-lg border border-zinc-300 px-3.5 py-2 focus:border-zinc-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">Adres</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full min-w-0 rounded-lg border border-zinc-300 px-3.5 py-2 focus:border-zinc-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">Notlar</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full min-w-0 rounded-lg border border-zinc-300 px-3.5 py-2 focus:border-zinc-900 focus:outline-none"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-zinc-300 text-[13.5px] text-zinc-700 cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-zinc-900 text-white text-[13.5px] font-semibold hover:bg-zinc-800 cursor-pointer"
                >
                  {saving ? "Kaydediliyor..." : "Kaydet"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
