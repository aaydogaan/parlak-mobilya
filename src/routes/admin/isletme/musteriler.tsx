import { useMemo, useState } from "react";
import { notifyError } from "@/lib/admin/notify";
import { createFileRoute } from "@tanstack/react-router";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { formatTL, formatTrDate, formatWhatsAppUrl, useBizBundle, useBodyScrollLock } from "@/lib/admin/useBizBundle";
import {
  archiveBizCustomerServerFn,
  deleteBizCustomerServerFn,
  saveBizCustomerServerFn,
  type BizCustomer,
} from "@/lib/server/business";
import {
  AlertTriangle,
  Archive,
  ChevronLeft,
  ChevronRight,
  Edit3,
  FileText,
  MessageCircle,
  Phone,
  Plus,
  Printer,
  Search,
  Trash2,
  User,
  X,
} from "lucide-react";

const PAGE_SIZE = 20;

export const Route = createFileRoute("/admin/isletme/musteriler")({
  component: BizMusterilerPage,
  head: () => ({
    meta: [
      { title: "Müşteriler & Cari Hesap - Parlak İşletme Yönetimi" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function BizMusterilerPage() {
  const { bundle, setBundle, loading } = useBizBundle();
  const [search, setSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BizCustomer | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const [detailCustomer, setDetailCustomer] = useState<BizCustomer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BizCustomer | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [page, setPage] = useState(1);

  useBodyScrollLock(modalOpen || Boolean(detailCustomer) || Boolean(deleteTarget));

  const filtered = useMemo(() => {
    return bundle.customers.filter((c) => {
      if (showArchived ? !c.archived : c.archived) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        c.phone.includes(search) ||
        (c.address || "").toLowerCase().includes(q)
      );
    });
  }, [bundle.customers, showArchived, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function getCustomerStats(c: BizCustomer) {
    const orders = bundle.orders.filter(
      (o) => !o.archived && (o.customerId === c.id || o.customerName === c.name),
    );
    const receivables = bundle.receivables.filter(
      (r) => !r.archived && (r.customerId === c.id || r.partyName === c.name),
    );
    const payables = bundle.payables.filter(
      (p) => !p.archived && (p.customerId === c.id || p.partyName === c.name),
    );
    const totalSales = receivables.reduce((s, r) => s + r.totalAmount, 0);
    const totalPaid = receivables.reduce((s, r) => s + r.paidAmount, 0);
    const remaining = receivables.reduce((s, r) => s + r.remainingAmount, 0);
    const totalPayableRemaining = payables.reduce((s, p) => s + p.remainingAmount, 0);

    // Unified chronological ledger rows for corporate statement view
    const statementRows: Array<{
      date: string;
      description: string;
      debit: number;
      credit: number;
      method?: string;
    }> = [];

    for (const r of receivables) {
      statementRows.push({
        date: r.createdAt.slice(0, 10),
        description: `Satış / Alacak: ${r.title}`,
        debit: r.totalAmount,
        credit: 0,
      });
      for (const p of r.payments) {
        statementRows.push({
          date: p.paymentDate,
          description: `Tahsilat (${r.title})${p.note ? ` — ${p.note}` : ""}`,
          debit: 0,
          credit: p.amount,
          method: p.paymentMethod,
        });
      }
    }
    for (const p of payables) {
      statementRows.push({
        date: p.createdAt.slice(0, 10),
        description: `Müşteriye Borç / İade: ${p.title}`,
        debit: 0,
        credit: p.totalAmount,
      });
      for (const pay of p.payments) {
        statementRows.push({
          date: pay.paymentDate,
          description: `Borç Ödemesi (${p.title})${pay.note ? ` — ${pay.note}` : ""}`,
          debit: pay.amount,
          credit: 0,
          method: pay.paymentMethod,
        });
      }
    }
    statementRows.sort((a, b) => a.date.localeCompare(b.date));

    return { orders, receivables, payables, totalSales, totalPaid, remaining, totalPayableRemaining, statementRows };
  }

  function openCreate() {
    setEditing(null);
    setName("");
    setPhone("");
    setEmail("");
    setAddress("");
    setNotes("");
    setModalOpen(true);
  }

  function openEdit(c: BizCustomer) {
    setEditing(c);
    setName(c.name);
    setPhone(c.phone);
    setEmail(c.email || "");
    setAddress(c.address || "");
    setNotes(c.notes || "");
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    setSaving(true);
    try {
      const next = await saveBizCustomerServerFn({
        data: {
          id: editing?.id,
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim() || null,
          address: address.trim() || null,
          notes: notes.trim() || null,
        },
      });
      setBundle(next);
      setModalOpen(false);
    } catch (err: any) {
      notifyError(err, "Müşteri kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(c: BizCustomer) {
    try {
      const next = await archiveBizCustomerServerFn({ data: { id: c.id, archived: !c.archived } });
      setBundle(next);
    } catch (err: any) {
      notifyError(err, "İşlem başarısız.");
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const next = await deleteBizCustomerServerFn({ data: { id: deleteTarget.id } });
      setBundle(next);
      setDeleteTarget(null);
    } catch (err: any) {
      notifyError(err, "Müşteri silinemedi.");
    } finally {
      setDeleting(false);
    }
  }

  const detailStats = detailCustomer ? getCustomerStats(detailCustomer) : null;

  return (
    <AdminLayout
      title="Müşteriler & Cari Hesaplar"
      subtitle="Müşteri kayıtları, iletişim bilgileri ve kurumsal cari hesap ekstreleri."
      actions={
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-[13.5px] font-semibold text-white hover:bg-zinc-800 transition cursor-pointer"
        >
          <Plus className="size-4" />
          <span>Yeni Müşteri</span>
        </button>
      }
    >
      <div className="bg-white rounded-xl p-3.5 border border-zinc-200 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Müşteri adı, telefon veya adres ara..."
            className="w-full rounded-lg bg-zinc-50 border border-zinc-200 py-2 pl-9 pr-3.5 text-[13.5px] focus:bg-white focus:border-zinc-400 focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            setShowArchived((v) => !v);
            setPage(1);
          }}
          className={`px-3.5 py-2 rounded-lg text-[13px] font-medium border cursor-pointer inline-flex items-center gap-1.5 ${
            showArchived
              ? "bg-amber-50 border-amber-200 text-amber-900"
              : "bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50"
          }`}
        >
          <Archive className="size-3.5" />
          <span>{showArchived ? "Arşivdeki Müşteriler" : "Arşivi Göster"}</span>
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl p-12 text-center text-zinc-500 border border-zinc-200">
          Yükleniyor...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center border border-zinc-200">
          <User className="size-9 text-zinc-300 mx-auto mb-2.5" />
          <p className="text-[14.5px] font-medium text-zinc-600">Kayıtlı müşteri bulunamadı.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-zinc-50 border-b border-zinc-200 text-[11px] font-semibold text-zinc-500 uppercase">
                  <th className="py-3 px-4">Müşteri Adı</th>
                  <th className="py-3 px-4">Telefon</th>
                  <th className="py-3 px-4">Adres</th>
                  <th className="py-3 px-4 text-right">Toplam İşlem</th>
                  <th className="py-3 px-4 text-right">Tahsil Edilen</th>
                  <th className="py-3 px-4 text-right">Kalan Alacak</th>
                  <th className="py-3 px-4 text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {paged.map((c) => {
                  const st = getCustomerStats(c);
                  return (
                    <tr key={c.id} className="hover:bg-zinc-50/70 transition">
                      <td className="py-3 px-4 font-semibold text-zinc-900 whitespace-nowrap">
                        {c.name}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <a
                          href={`tel:${c.phone.replace(/\s+/g, "")}`}
                          className="inline-flex items-center gap-1 text-emerald-700 font-medium hover:underline"
                        >
                          <Phone className="size-3" />
                          <span>{c.phone}</span>
                        </a>
                      </td>
                      <td className="py-3 px-4 text-zinc-500 max-w-[220px] truncate">
                        {c.address || "—"}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap font-medium">
                        {formatTL(st.totalSales)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap text-emerald-700 font-semibold">
                        {formatTL(st.totalPaid)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span
                          className={`font-bold ${
                            st.remaining > 0 ? "text-amber-700" : "text-zinc-500"
                          }`}
                        >
                          {formatTL(st.remaining)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <a
                            href={formatWhatsAppUrl(
                              c.phone,
                              st.remaining > 0
                                ? `Merhaba ${c.name}, Parlak Mobilya olarak ${formatTL(st.remaining)} tutarındaki güncel bakiyeniz hakkında bilgi vermek istedik.`
                                : `Merhaba ${c.name}, Parlak Mobilya & Dekorasyon'dan iletişime geçiyoruz.`,
                            )}
                            target="_blank"
                            rel="noreferrer"
                            title="WhatsApp'tan Yaz"
                            className="p-1.5 rounded-md border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                          >
                            <MessageCircle className="size-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => setDetailCustomer(c)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-zinc-900 text-white text-[11.5px] font-medium hover:bg-zinc-800 cursor-pointer"
                          >
                            <FileText className="size-3" />
                            <span>Cari Ekstre</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(c)}
                            className="p-1.5 rounded-md border border-zinc-200 text-zinc-600 hover:bg-zinc-100 cursor-pointer"
                            title="Düzenle"
                          >
                            <Edit3 className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleArchive(c)}
                            className="p-1.5 rounded-md border border-zinc-200 text-zinc-500 hover:bg-zinc-100 cursor-pointer"
                            title={c.archived ? "Arşivden Çıkar" : "Arşivle"}
                          >
                            <Archive className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(c)}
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
            {paged.map((c) => {
              const st = getCustomerStats(c);
              return (
                <div key={c.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-[14.5px] text-zinc-900">{c.name}</h3>
                      <a
                        href={`tel:${c.phone.replace(/\s+/g, "")}`}
                        className="inline-flex items-center gap-1 text-[12.5px] text-emerald-700 font-medium"
                      >
                        <Phone className="size-3" />
                        <span>{c.phone}</span>
                      </a>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-zinc-100 text-[11.5px] font-semibold text-amber-700">
                      Kalan: {formatTL(st.remaining)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDetailCustomer(c)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-900 text-white text-[12px] font-medium cursor-pointer"
                      >
                        <FileText className="size-3.5" />
                        <span>Cari Ekstre</span>
                      </button>
                      <a
                        href={formatWhatsAppUrl(
                          c.phone,
                          st.remaining > 0
                            ? `Merhaba ${c.name}, Parlak Mobilya olarak ${formatTL(st.remaining)} tutarındaki güncel bakiyeniz hakkında bilgi vermek istedik.`
                            : `Merhaba ${c.name}, Parlak Mobilya & Dekorasyon'dan iletişime geçiyoruz.`,
                        )}
                        target="_blank"
                        rel="noreferrer"
                        title="WhatsApp'tan Yaz"
                        className="p-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700"
                      >
                        <MessageCircle className="size-3.5" />
                      </a>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        className="p-1.5 rounded-lg border border-zinc-200 text-zinc-600 cursor-pointer"
                      >
                        <Edit3 className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleArchive(c)}
                        className="p-1.5 rounded-lg border border-zinc-200 text-zinc-500 cursor-pointer"
                      >
                        <Archive className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(c)}
                        className="p-1.5 rounded-lg border border-zinc-200 text-red-600 cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-zinc-200 bg-zinc-50 flex items-center justify-between text-[12.5px] text-zinc-600">
              <span>
                Toplam <strong>{filtered.length}</strong> müşteri · Sayfa{" "}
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

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 overscroll-contain">
          <div className="relative w-full max-w-lg rounded-xl bg-white p-5 sm:p-6 shadow-2xl border border-zinc-200 max-h-[88dvh] overflow-y-auto overflow-x-hidden overscroll-contain">
            <div className="flex items-center justify-between pb-3.5 border-b border-zinc-200">
              <h3 className="font-display font-semibold text-[18px] text-zinc-900">
                {editing ? "Müşteri Bilgilerini Düzenle" : "Yeni Müşteri Kaydı"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="mt-4 space-y-3.5 text-[14px]">
              <div>
                <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">Ad Soyad *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 px-3.5 py-2 focus:border-zinc-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">Telefon *</label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 px-3.5 py-2 focus:border-zinc-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">E-posta</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 px-3.5 py-2 focus:border-zinc-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">Adres</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 px-3.5 py-2 focus:border-zinc-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">Özel Notlar</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 px-3.5 py-2 focus:border-zinc-900 focus:outline-none"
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

      {/* Corporate Cari Hesap Statement Modal */}
      {detailCustomer && detailStats && (
        <div className="print-modal-root fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-3 sm:p-4 overscroll-contain">
          <div className="print-modal-card relative w-full max-w-3xl rounded-xl bg-white shadow-2xl border border-zinc-200 max-h-[88dvh] flex flex-col overflow-hidden overscroll-contain">
            {/* Print-only Official Company Letterhead */}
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
                    Cari Hesap Ekstresi
                  </span>
                  <span className="text-[11px] text-zinc-500">
                    Düzenlenme: {new Date().toLocaleDateString("tr-TR")}
                  </span>
                </div>
              </div>
            </div>

            {/* Header */}
            <div className="px-5 py-4 sm:px-6 border-b border-zinc-200 bg-zinc-50 flex items-start justify-between gap-4">
              <div>
                <span className="text-[12px] font-medium text-zinc-500">
                  Cari Hesap Ekstresi · Parlak Mobilya
                </span>
                <h3 className="font-display font-bold text-[19px] text-zinc-900 mt-0.5">
                  {detailCustomer.name}
                </h3>
                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-zinc-600">
                  <span>Tel: {detailCustomer.phone}</span>
                  {detailCustomer.email && <span>E-posta: {detailCustomer.email}</span>}
                  {detailCustomer.address && <span>Adres: {detailCustomer.address}</span>}
                </div>
              </div>
              <div className="no-print flex items-center gap-1.5 shrink-0">
                <a
                  href={formatWhatsAppUrl(
                    detailCustomer.phone,
                    detailStats.remaining > 0
                      ? `Merhaba ${detailCustomer.name}, Parlak Mobilya olarak ${formatTL(detailStats.remaining)} tutarındaki güncel bakiyeniz hakkında bilgi vermek istedik.`
                      : `Merhaba ${detailCustomer.name}, Parlak Mobilya & Dekorasyon'dan iletişime geçiyoruz.`,
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 text-[12.5px] font-medium text-emerald-800 hover:bg-emerald-100"
                >
                  <MessageCircle className="size-3.5" />
                  <span>WhatsApp</span>
                </a>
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
                  onClick={() => setDetailCustomer(null)}
                  className="p-1.5 text-zinc-400 hover:text-zinc-800 cursor-pointer"
                >
                  <X className="size-5" />
                </button>
              </div>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
              {/* Summary Table Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200 rounded-lg border border-zinc-200 bg-zinc-50">
                <div className="p-3.5">
                  <span className="text-[11.5px] font-medium text-zinc-500 uppercase tracking-wide block">
                    Toplam Borçlandırma
                  </span>
                  <span className="mt-1 text-[18px] font-bold text-zinc-900 block">
                    {formatTL(detailStats.totalSales)}
                  </span>
                </div>
                <div className="p-3.5">
                  <span className="text-[11.5px] font-medium text-zinc-500 uppercase tracking-wide block">
                    Toplam Tahsilat
                  </span>
                  <span className="mt-1 text-[18px] font-bold text-emerald-700 block">
                    {formatTL(detailStats.totalPaid)}
                  </span>
                </div>
                <div className="p-3.5">
                  <span className="text-[11.5px] font-medium text-zinc-500 uppercase tracking-wide block">
                    Güncel Kalan Bakiye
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

              {detailCustomer.notes && (
                <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-[13px] text-zinc-700">
                  <strong className="text-zinc-900">Müşteri Notu:</strong> {detailCustomer.notes}
                </div>
              )}

              {/* Chronological Statement Table */}
              <div>
                <h4 className="text-[12px] font-semibold text-zinc-500 uppercase tracking-wider mb-2.5">
                  Hesap Hareketleri ({detailStats.statementRows.length})
                </h4>
                {detailStats.statementRows.length === 0 ? (
                  <p className="text-[13px] text-zinc-500 py-6 text-center border border-zinc-200 rounded-lg">
                    Bu müşteriye ait cari hesap hareketi bulunmuyor.
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-zinc-200">
                    <table className="w-full text-left border-collapse text-[13px]">
                      <thead>
                        <tr className="bg-zinc-50 border-b border-zinc-200 text-[11.5px] font-semibold text-zinc-600 uppercase">
                          <th className="py-2.5 px-3.5">Tarih</th>
                          <th className="py-2.5 px-3.5">Açıklama</th>
                          <th className="py-2.5 px-3.5 text-right">Borç</th>
                          <th className="py-2.5 px-3.5 text-right">Tahsilat</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200">
                        {detailStats.statementRows.map((row, idx) => (
                          <tr key={idx} className="hover:bg-zinc-50/70">
                            <td className="py-2.5 px-3.5 whitespace-nowrap font-mono text-[12px] text-zinc-600">
                              {formatTrDate(row.date)}
                            </td>
                            <td className="py-2.5 px-3.5 text-zinc-900">
                              {row.description}
                              {row.method && (
                                <span className="ml-2 text-[11px] px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-600">
                                  {row.method}
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-3.5 text-right whitespace-nowrap font-medium text-zinc-900">
                              {row.debit > 0 ? formatTL(row.debit) : "—"}
                            </td>
                            <td className="py-2.5 px-3.5 text-right whitespace-nowrap font-semibold text-emerald-700">
                              {row.credit > 0 ? formatTL(row.credit) : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Orders Summary */}
              {detailStats.orders.length > 0 && (
                <div>
                  <h4 className="text-[12px] font-semibold text-zinc-500 uppercase tracking-wider mb-2.5">
                    Bağlı Siparişler ({detailStats.orders.length})
                  </h4>
                  <div className="overflow-x-auto rounded-lg border border-zinc-200">
                    <table className="w-full text-left border-collapse text-[13px]">
                      <thead>
                        <tr className="bg-zinc-50 border-b border-zinc-200 text-[11.5px] font-semibold text-zinc-600 uppercase">
                          <th className="py-2 px-3.5">Ürün / Proje</th>
                          <th className="py-2 px-3.5">Teslimat</th>
                          <th className="py-2 px-3.5">Durum</th>
                          <th className="py-2 px-3.5 text-right">Tutar</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200">
                        {detailStats.orders.map((o) => (
                          <tr key={o.id}>
                            <td className="py-2.5 px-3.5 font-medium text-zinc-900">{o.productName}</td>
                            <td className="py-2.5 px-3.5 text-zinc-600 whitespace-nowrap">
                              {formatTrDate(o.deliveryDate)}
                            </td>
                            <td className="py-2.5 px-3.5 text-zinc-700">{o.status}</td>
                            <td className="py-2.5 px-3.5 text-right font-semibold whitespace-nowrap">
                              {formatTL(o.totalAmount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
              {/* Print-only A4 Signature Footer */}
              <div className="hidden print-only-block pt-8 mt-8 border-t border-zinc-300">
                <div className="grid grid-cols-2 gap-8 text-[11.5px] text-zinc-600">
                  <div>
                    <p className="font-semibold text-zinc-900">Düzenleyen (Parlak Mobilya)</p>
                    <div className="mt-8 border-t border-zinc-300 w-44 pt-1">Kaşe / İmza</div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-zinc-900">Müşteri ({detailCustomer.name})</p>
                    <div className="mt-8 border-t border-zinc-300 w-44 ml-auto pt-1">İmza</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Permanent Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl border border-zinc-200 text-center">
            <div className="mx-auto size-11 rounded-full bg-red-50 text-red-600 flex items-center justify-center mb-3">
              <AlertTriangle className="size-5" />
            </div>
            <h3 className="font-display font-semibold text-[18px] text-zinc-900">
              Müşteriyi Kalıcı Olarak Sil?
            </h3>
            <p className="mt-2 text-[13.5px] text-zinc-600">
              <strong>{deleteTarget.name}</strong> kaydı veritabanından kalıcı olarak silinecektir.
              (Geçmiş alacak/sipariş kayıtları isimle korunur.)
            </p>
            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 rounded-lg border border-zinc-300 py-2 text-[13.5px] font-medium text-zinc-700 cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="flex-1 rounded-lg bg-red-600 py-2 text-[13.5px] font-semibold text-white hover:bg-red-700 cursor-pointer disabled:opacity-50"
              >
                {deleting ? "Siliniyor..." : "Evet, Kalıcı Sil"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
