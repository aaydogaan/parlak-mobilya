import { useMemo, useState } from "react";
import { notifyError, notifyWarning } from "@/lib/admin/notify";
import { createFileRoute } from "@tanstack/react-router";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { formatTL, formatTrDate, formatWhatsAppUrl, useBizBundle, useBodyScrollLock } from "@/lib/admin/useBizBundle";
import {
  archiveBizOrderServerFn,
  deleteBizOrderServerFn,
  saveBizOrderServerFn,
  updateBizOrderStatusServerFn,
  type BizOrder,
  type BizOrderStatus,
} from "@/lib/server/business";
import { AlertTriangle, Archive, ChevronLeft, ChevronRight, Edit3, FileText, MessageCircle, Package, Plus, Printer, Search, Trash2, X } from "lucide-react";

const PAGE_SIZE = 20;

export const Route = createFileRoute("/admin/isletme/siparisler")({
  component: BizSiparislerPage,
  head: () => ({
    meta: [
      { title: "Satışlar & Siparişler - Parlak İşletme Yönetimi" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

const STATUS_OPTIONS: BizOrderStatus[] = [
  "Hazırlanıyor",
  "Üretimde",
  "Montajda",
  "Teslim Edildi",
  "İptal",
];

function BizSiparislerPage() {
  const { bundle, setBundle, loading } = useBizBundle();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showArchived, setShowArchived] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalStep, setModalStep] = useState<1 | 2>(1);
  const [editing, setEditing] = useState<BizOrder | null>(null);
  const [customerId, setCustomerId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [productName, setProductName] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [depositAmount, setDepositAmount] = useState("");
  const [costAmount, setCostAmount] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState<BizOrderStatus>("Hazırlanıyor");
  const [notes, setNotes] = useState("");
  const [addToCalendar, setAddToCalendar] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmEditUpdate, setConfirmEditUpdate] = useState(false);
  const [printOrder, setPrintOrder] = useState<BizOrder | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BizOrder | null>(null);
  const [page, setPage] = useState(1);

  useBodyScrollLock(modalOpen || Boolean(printOrder) || Boolean(deleteTarget) || confirmEditUpdate);

  const activeCustomers = bundle.customers.filter((c) => !c.archived);

  const filtered = useMemo(() => {
    return bundle.orders.filter((o) => {
      if (showArchived ? !o.archived : o.archived) return false;
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        o.customerName.toLowerCase().includes(q) ||
        o.productName.toLowerCase().includes(q)
      );
    });
  }, [bundle.orders, showArchived, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function openCreate() {
    setEditing(null);
    setCustomerId("");
    setCustomerName("");
    setProductName("");
    setTotalAmount("");
    setDepositAmount("0");
    setCostAmount("0");
    setDeliveryDate("");
    setDueDate("");
    setStatus("Hazırlanıyor");
    setNotes("");
    setAddToCalendar(true);
    setModalStep(1);
    setConfirmEditUpdate(false);
    setModalOpen(true);
  }

  function openEdit(o: BizOrder) {
    setEditing(o);
    setCustomerId(o.customerId ? String(o.customerId) : "");
    setCustomerName(o.customerName);
    setProductName(o.productName);
    setTotalAmount(String(o.totalAmount));
    setDepositAmount(String(o.depositAmount));
    setCostAmount(String(o.costAmount ?? 0));
    setDeliveryDate(o.deliveryDate || "");
    setDueDate("");
    setStatus(o.status);
    setNotes(o.notes || "");
    setAddToCalendar(false);
    setModalStep(1);
    setConfirmEditUpdate(false);
    setModalOpen(true);
  }

  async function executeSave() {
    if (!customerName.trim() || !productName.trim()) return;
    setSaving(true);
    try {
      const next = await saveBizOrderServerFn({
        data: {
          id: editing?.id,
          customerId: customerId ? Number(customerId) : null,
          customerName: customerName.trim(),
          productName: productName.trim(),
          totalAmount: Number(totalAmount || 0),
          depositAmount: Number(depositAmount || 0),
          costAmount: Number(costAmount || 0),
          deliveryDate: deliveryDate || null,
          dueDate: dueDate || null,
          status,
          notes: notes.trim() || null,
          addToCalendar: editing ? false : addToCalendar,
        },
      });
      setBundle(next);
      setConfirmEditUpdate(false);
      setModalOpen(false);
    } catch (err: any) {
      notifyError(err, "Sipariş kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!customerName.trim() || !productName.trim()) return;
    if (editing) {
      const linked = bundle.receivables.find((r) => r.orderId === editing.id);
      const amountChanged = Number(totalAmount || 0) !== editing.totalAmount;
      const partyChanged = customerName.trim() !== editing.customerName;
      const productChanged = productName.trim() !== editing.productName;
      if ((linked || editing.totalAmount > 0) && (amountChanged || partyChanged || productChanged) && !confirmEditUpdate) {
        setConfirmEditUpdate(true);
        return;
      }
    }
    await executeSave();
  }

  async function handleQuickStatus(o: BizOrder, nextStatus: BizOrderStatus) {
    try {
      const next = await updateBizOrderStatusServerFn({ data: { id: o.id, status: nextStatus } });
      setBundle(next);
    } catch (err: any) {
      notifyError(err, "Durum güncellenemedi.");
    }
  }

  function resolveOrderCustomer(o: BizOrder) {
    return (
      (o.customerId ? bundle.customers.find((c) => c.id === o.customerId) : undefined) ??
      bundle.customers.find((c) => c.name === o.customerName)
    );
  }

  async function handleArchive(o: BizOrder) {
    try {
      const next = await archiveBizOrderServerFn({ data: { id: o.id, archived: !o.archived } });
      setBundle(next);
    } catch (err: any) {
      notifyError(err, "İşlem başarısız.");
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      const next = await deleteBizOrderServerFn({ data: { id: deleteTarget.id } });
      setBundle(next);
      setDeleteTarget(null);
    } catch (err: any) {
      notifyError(err, "Sipariş silinemedi.");
    }
  }

  return (
    <AdminLayout
      title="Satışlar & Siparişler"
      subtitle="Mobilya satışları, alınan kapora, kalan ödeme (otomatik Alacaklar'a işlenir) ve teslimat takibi."
      actions={
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-full bg-black px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-zinc-800 transition shadow-sm cursor-pointer"
        >
          <Plus className="size-4" />
          <span>Yeni Satış / Sipariş</span>
        </button>
      }
    >
      <div className="bg-white rounded-[20px] p-4 border border-black/5 shadow-sm mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium cursor-pointer ${
              statusFilter === "all" ? "bg-black text-white" : "bg-[#f7f6f1] text-black/70"
            }`}
          >
            Tümü
          </button>
          {STATUS_OPTIONS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium cursor-pointer ${
                statusFilter === st ? "bg-black text-white" : "bg-[#f7f6f1] text-black/70"
              }`}
            >
              {st}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowArchived((v) => !v)}
            className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium cursor-pointer inline-flex items-center gap-1.5 ${
              showArchived ? "bg-amber-100 text-amber-900" : "bg-[#f7f6f1] text-black/60"
            }`}
          >
            <Archive className="size-3.5" />
            <span>{showArchived ? "Arşivdekiler" : "Arşiv"}</span>
          </button>
        </div>
        <div className="relative w-full lg:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-black/40" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Müşteri veya ürün ara..."
            className="w-full rounded-full bg-[#f7f6f1] border border-black/5 py-2 pl-10 pr-4 text-[13.5px] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl p-12 text-center text-zinc-500 border border-zinc-200">
          Yükleniyor...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center border border-zinc-200">
          <Package className="size-9 text-zinc-300 mx-auto mb-2.5" />
          <p className="text-[14.5px] font-medium text-zinc-600">Sipariş kaydı bulunamadı.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-zinc-50 border-b border-zinc-200 text-[11px] font-semibold text-zinc-500 uppercase">
                  <th className="py-3 px-4">Müşteri</th>
                  <th className="py-3 px-4">Ürün / Proje</th>
                  <th className="py-3 px-4 text-right">Satış</th>
                  <th className="py-3 px-4 text-right">Alınan</th>
                  <th className="py-3 px-4 text-right">Kalan</th>
                  <th className="py-3 px-4 text-right">Kâr</th>
                  <th className="py-3 px-4">Teslimat</th>
                  <th className="py-3 px-4">Durum</th>
                  <th className="py-3 px-4 text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {paged.map((o) => {
                  const linkedReceivable = bundle.receivables.find((r) => r.orderId === o.id);
                  const paid = linkedReceivable ? linkedReceivable.paidAmount : o.depositAmount;
                  const remaining = Math.max(0, o.totalAmount - paid);
                  const profit = o.totalAmount - (o.costAmount || 0);
                  const cust = resolveOrderCustomer(o);
                  return (
                    <tr key={o.id} className="hover:bg-zinc-50/70 transition">
                      <td className="py-3 px-4 font-semibold text-zinc-900 whitespace-nowrap">
                        {o.customerName}
                      </td>
                      <td className="py-3 px-4 text-zinc-600 max-w-[220px] truncate">
                        {o.productName}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap font-medium">
                        {formatTL(o.totalAmount)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap font-semibold text-emerald-700">
                        {formatTL(paid)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap font-bold text-amber-700">
                        {formatTL(remaining)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap text-[12px] font-semibold">
                        {o.costAmount > 0 ? (
                          <span className={profit >= 0 ? "text-emerald-700" : "text-red-600"}>
                            {formatTL(profit)}
                          </span>
                        ) : (
                          <span className="text-zinc-400">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-[12px] text-zinc-500">
                        {formatTrDate(o.deliveryDate)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <select
                          value={o.status}
                          onChange={(e) => handleQuickStatus(o, e.target.value as BizOrderStatus)}
                          className="px-2 py-1 rounded-md border border-zinc-200 bg-zinc-50 text-zinc-800 text-[11.5px] font-semibold cursor-pointer"
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {cust?.phone && (
                            <a
                              href={formatWhatsAppUrl(
                                cust.phone,
                                `Merhaba ${o.customerName}, Parlak Mobilya siparişiniz (${o.productName}) hakkında bilgi vermek istedik. Güncel durum: ${o.status}.`,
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
                            onClick={() => setPrintOrder(o)}
                            className="p-1.5 rounded-md border border-zinc-200 text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                            title="Sipariş Fişi (A4)"
                          >
                            <FileText className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(o)}
                            className="p-1.5 rounded-md border border-zinc-200 text-zinc-600 hover:bg-zinc-100 cursor-pointer"
                            title="Düzenle"
                          >
                            <Edit3 className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleArchive(o)}
                            className="p-1.5 rounded-md border border-zinc-200 text-zinc-500 hover:bg-zinc-100 cursor-pointer"
                            title="Arşivle"
                          >
                            <Archive className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(o)}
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
            {paged.map((o) => {
              const linkedReceivable = bundle.receivables.find((r) => r.orderId === o.id);
              const paid = linkedReceivable ? linkedReceivable.paidAmount : o.depositAmount;
              const remaining = Math.max(0, o.totalAmount - paid);
              return (
                <div key={o.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-semibold text-[14.5px] text-zinc-900 block truncate">
                        {o.customerName}
                      </span>
                      <span className="text-[12.5px] text-zinc-500 block truncate">
                        {o.productName} · {formatTrDate(o.deliveryDate)}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-zinc-100 text-[11px] font-semibold shrink-0">
                      {o.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[12px] pt-1">
                    <span>
                      Satış: <strong>{formatTL(o.totalAmount)}</strong> · Kalan:{" "}
                      <strong className="text-amber-700">{formatTL(remaining)}</strong>
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setPrintOrder(o)}
                        className="p-1.5 rounded-lg border border-zinc-200 text-zinc-700 cursor-pointer"
                        title="Sipariş Fişi"
                      >
                        <FileText className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(o)}
                        className="p-1.5 rounded-lg border border-zinc-200 text-zinc-600 cursor-pointer"
                      >
                        <Edit3 className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleArchive(o)}
                        className="p-1.5 rounded-lg border border-zinc-200 text-zinc-500 cursor-pointer"
                      >
                        <Archive className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(o)}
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
                Toplam <strong>{filtered.length}</strong> sipariş · Sayfa{" "}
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
            <h3 className="font-display font-semibold text-[18px]">Siparişi Kalıcı Sil?</h3>
            <p className="mt-2 text-[13.5px] text-zinc-600">
              <strong>{deleteTarget.customerName} — {deleteTarget.productName}</strong> siparişi kalıcı olarak silinecektir.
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

      {printOrder && (() => {
        const linkedRec = bundle.receivables.find((r) => r.orderId === printOrder.id);
        const paid = linkedRec ? linkedRec.paidAmount : printOrder.depositAmount;
        const remaining = Math.max(0, printOrder.totalAmount - paid);
        const cust = resolveOrderCustomer(printOrder);
        return (
          <div className="print-modal-root fixed inset-0 z-[105] flex items-center justify-center bg-black/70 p-3 sm:p-4 overscroll-contain">
            <div className="print-modal-card relative w-full max-w-2xl rounded-xl bg-white shadow-2xl border border-zinc-200 p-5 sm:p-8 space-y-6 max-h-[88dvh] overflow-y-auto overflow-x-hidden overscroll-contain">
              <div className="flex items-start justify-between border-b-2 border-zinc-900 pb-4">
                <div>
                  <h2 className="text-[20px] font-bold text-zinc-900">Parlak Mobilya &amp; Dekorasyon</h2>
                  <p className="text-[11.5px] text-zinc-600 mt-0.5">
                    Horozluhan Mah. Saraycık Sok. No:50, Selçuklu / Konya · Tel: 0507 172 11 96
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[13px] font-bold text-zinc-900 block">
                    Sipariş &amp; Teslimat Fişi
                  </span>
                  <span className="text-[11px] text-zinc-500 block">
                    Fiş No: #PM-{printOrder.id} · {formatTrDate(printOrder.createdAt.slice(0, 10))}
                  </span>
                  <div className="no-print mt-2 flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-zinc-900 text-white text-[12px] font-medium cursor-pointer"
                    >
                      <Printer className="size-3.5" />
                      <span>A4 Yazdır</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPrintOrder(null)}
                      className="p-1 text-zinc-400 hover:text-zinc-800 cursor-pointer"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-[13px]">
                <div>
                  <span className="text-[11px] font-semibold text-zinc-500 uppercase block">Müşteri Bilgileri</span>
                  <p className="font-bold text-zinc-900 mt-1">{printOrder.customerName}</p>
                  {cust?.phone && <p className="text-zinc-600">Tel: {cust.phone}</p>}
                  {cust?.address && <p className="text-zinc-600">Adres: {cust.address}</p>}
                </div>
                <div className="sm:text-right">
                  <span className="text-[11px] font-semibold text-zinc-500 uppercase block">Teslimat &amp; Durum</span>
                  <p className="font-semibold text-zinc-900 mt-1">
                    Teslim Tarihi: {formatTrDate(printOrder.deliveryDate)}
                  </p>
                  <p className="text-zinc-600">Durum: {printOrder.status}</p>
                </div>
              </div>

              <div className="overflow-hidden rounded-lg border border-zinc-200">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="bg-zinc-50 border-b border-zinc-200 text-[11px] font-semibold text-zinc-600 uppercase">
                      <th className="py-2.5 px-4">Ürün / Proje Açıklaması</th>
                      <th className="py-2.5 px-4 text-right">Satış Bedeli</th>
                      <th className="py-2.5 px-4 text-right">Alınan / Kapora</th>
                      <th className="py-2.5 px-4 text-right">Kalan Bakiye</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="py-3.5 px-4 font-medium text-zinc-900">{printOrder.productName}</td>
                      <td className="py-3.5 px-4 text-right font-medium">{formatTL(printOrder.totalAmount)}</td>
                      <td className="py-3.5 px-4 text-right font-semibold text-emerald-700">{formatTL(paid)}</td>
                      <td className="py-3.5 px-4 text-right font-bold text-zinc-900">{formatTL(remaining)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {printOrder.notes && (
                <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 text-[12.5px] text-zinc-700">
                  <strong className="text-zinc-900">Ölçü / Sipariş Notları:</strong> {printOrder.notes}
                </div>
              )}

              <div className="pt-6 border-t border-zinc-200 grid grid-cols-2 gap-8 text-[11.5px] text-zinc-600">
                <div>
                  <p className="font-semibold text-zinc-900">Parlak Mobilya &amp; Dekorasyon</p>
                  <p className="mt-10 border-t border-zinc-300 pt-1.5 w-44">Yetkili İmza / Kaşe</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-zinc-900">Müşteri Onay / Teslim Alan</p>
                  <p className="mt-10 border-t border-zinc-300 pt-1.5 w-44 ml-auto">Ad Soyad / İmza</p>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 overscroll-contain">
          <div className="relative w-full max-w-lg rounded-xl bg-white p-5 sm:p-6 shadow-2xl border border-zinc-200 max-h-[88dvh] overflow-y-auto overflow-x-hidden overscroll-contain">
            <div className="flex items-center justify-between pb-3.5 border-b border-zinc-200">
              <div>
                <h3 className="font-display font-bold text-[18px] text-zinc-900">
                  {editing ? "Siparişi Düzenle" : "Yeni Satış & Sipariş"}
                </h3>
                <span className="text-[11.5px] font-medium text-zinc-500">
                  Adım {modalStep} / 2 · {modalStep === 1 ? "Müşteri ve Ürün Bilgileri" : "Tutar, Teslimat ve Notlar"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-zinc-400 hover:text-zinc-900 cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="mt-4 space-y-4 text-[14px]">
              {modalStep === 1 ? (
                <>
                  {activeCustomers.length > 0 && (
                    <div>
                      <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">
                        Kayıtlı Müşteri Seç (Opsiyonel)
                      </label>
                      <select
                        value={customerId}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCustomerId(val);
                          const found = activeCustomers.find((c) => String(c.id) === val);
                          if (found) setCustomerName(found.name);
                        }}
                        className="w-full min-w-0 rounded-lg border border-zinc-300 px-3.5 py-2.5 bg-zinc-50"
                      >
                        <option value="">Manuel müşteri adı gir...</option>
                        {activeCustomers.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} ({c.phone})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">Müşteri Adı *</label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full min-w-0 rounded-lg border border-zinc-300 px-3.5 py-2 focus:border-zinc-900 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">Ürün / Proje *</label>
                    <input
                      type="text"
                      required
                      value={productName}
                      onChange={(e) => setProductName(e.target.value)}
                      placeholder="Örn: Salon Takımı + TV Ünitesi"
                      className="w-full min-w-0 rounded-lg border border-zinc-300 px-3.5 py-2 focus:border-zinc-900 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">Sipariş Durumu</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as BizOrderStatus)}
                      className="w-full min-w-0 rounded-lg border border-zinc-300 px-3.5 py-2 bg-white"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="pt-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="px-4 py-2 rounded-lg border border-zinc-300 text-[13.5px] font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                    >
                      İptal
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!customerName.trim() || !productName.trim()) {
                          notifyWarning("Lütfen müşteri adı ve ürün/proje bilgisini girin.");
                          return;
                        }
                        setModalStep(2);
                      }}
                      className="px-5 py-2 rounded-lg bg-zinc-900 text-white text-[13.5px] font-semibold hover:bg-zinc-800 cursor-pointer"
                    >
                      Devam Et
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">Satış Tutarı (₺) *</label>
                      <input
                        type="number"
                        required
                        min={0}
                        step="0.01"
                        value={totalAmount}
                        onChange={(e) => setTotalAmount(e.target.value)}
                        className="w-full min-w-0 rounded-lg border border-zinc-300 px-3 py-2 focus:border-zinc-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">
                        {editing ? "Alınan Toplam (₺)" : "Alınan Kapora (₺)"}
                      </label>
                      {editing && bundle.receivables.some((r) => r.orderId === editing.id) ? (
                        <div className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-zinc-700 font-semibold">
                          {formatTL(bundle.receivables.find((r) => r.orderId === editing.id)?.paidAmount ?? editing.depositAmount)}
                        </div>
                      ) : (
                        <input
                          type="number"
                          min={0}
                          step="0.01"
                          value={depositAmount}
                          onChange={(e) => setDepositAmount(e.target.value)}
                          className="w-full min-w-0 rounded-lg border border-zinc-300 px-3 py-2 focus:border-zinc-900 focus:outline-none"
                        />
                      )}
                    </div>
                    <div>
                      <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">Maliyet (₺)</label>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={costAmount}
                        onChange={(e) => setCostAmount(e.target.value)}
                        className="w-full min-w-0 rounded-lg border border-zinc-300 px-3 py-2 focus:border-zinc-900 focus:outline-none"
                      />
                    </div>
                  </div>
                  {Number(costAmount) > 0 && (
                    <div className="rounded-lg bg-zinc-50 border border-zinc-200 px-3.5 py-2 text-[12.5px] flex items-center justify-between">
                      <span className="text-zinc-600">Tahmini Net Kâr:</span>
                      <strong className={Number(totalAmount || 0) - Number(costAmount || 0) >= 0 ? "text-emerald-700" : "text-red-600"}>
                        {formatTL(Number(totalAmount || 0) - Number(costAmount || 0))}
                      </strong>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="min-w-0">
                      <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">Teslimat Tarihi</label>
                      <input
                        type="date"
                        value={deliveryDate}
                        onChange={(e) => setDeliveryDate(e.target.value)}
                        className="w-full min-w-0 max-w-full rounded-lg border border-zinc-300 px-3 py-2 bg-white"
                      />
                    </div>
                    {!editing && (
                      <div className="min-w-0">
                        <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">
                          Kalan Ödeme Vadesi
                        </label>
                        <input
                          type="date"
                          value={dueDate}
                          onChange={(e) => setDueDate(e.target.value)}
                          className="w-full min-w-0 max-w-full rounded-lg border border-zinc-300 px-3 py-2 bg-white"
                        />
                      </div>
                    )}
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

                  {!editing && deliveryDate && (
                    <label className="flex items-center gap-2 text-[13px] text-zinc-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={addToCalendar}
                        onChange={(e) => setAddToCalendar(e.target.checked)}
                      />
                      <span>Teslimat tarihini Genel Takvim'e otomatik hatırlatma olarak ekle</span>
                    </label>
                  )}

                  <div className="pt-2 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setModalStep(1)}
                      className="px-4 py-2 rounded-lg border border-zinc-300 text-[13.5px] font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                    >
                      Geri
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setModalOpen(false)}
                        className="px-4 py-2 rounded-lg border border-zinc-300 text-[13.5px] font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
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
                  </div>
                </>
              )}
            </form>
          </div>
        </div>
      )}

      {confirmEditUpdate && editing && (() => {
        const linked = bundle.receivables.find((r) => r.orderId === editing.id);
        const paid = linked ? linked.paidAmount : editing.depositAmount;
        const newTotal = Number(totalAmount || 0);
        const newRemaining = Math.max(0, newTotal - paid);
        return (
          <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
            <div className="w-full max-w-md rounded-xl bg-white shadow-2xl border border-zinc-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-zinc-200 bg-zinc-50 flex items-center justify-between">
                <h4 className="font-display font-semibold text-[16px] text-zinc-900">
                  Sipariş Güncelleme Onayı
                </h4>
                <button
                  type="button"
                  onClick={() => setConfirmEditUpdate(false)}
                  className="p-1 text-zinc-400 hover:text-zinc-800 cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="p-5 space-y-4 text-[13.5px]">
                <p className="text-zinc-600 leading-relaxed">
                  Bu siparişi güncellediğinizde bağlı <strong className="text-zinc-900">Alacaklar</strong> ve{" "}
                  <strong className="text-zinc-900">Müşteri Cari Ekstresi</strong> kayıtları da aşağıdaki şekilde güncellenecektir:
                </p>

                <div className="rounded-lg border border-zinc-200 divide-y divide-zinc-200 text-[13px]">
                  <div className="px-3.5 py-2.5 flex items-center justify-between">
                    <span className="text-zinc-500">Satış Tutarı</span>
                    <span>
                      <span className="line-through text-zinc-400 mr-2">{formatTL(editing.totalAmount)}</span>
                      <strong className="text-zinc-900">{formatTL(newTotal)}</strong>
                    </span>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-center justify-between">
                    <span className="text-zinc-500">Tahsil Edilmiş</span>
                    <strong className="text-emerald-700">{formatTL(paid)}</strong>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-center justify-between bg-zinc-50">
                    <span className="font-medium text-zinc-700">Yeni Kalan Bakiye</span>
                    <strong className="text-zinc-900">{formatTL(newRemaining)}</strong>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setConfirmEditUpdate(false)}
                    className="px-4 py-2 rounded-lg border border-zinc-300 bg-white text-[13px] font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                  >
                    Vazgeç
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={executeSave}
                    className="px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-[13px] font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {saving ? "Güncelleniyor..." : "Onayla ve Güncelle"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </AdminLayout>
  );
}
