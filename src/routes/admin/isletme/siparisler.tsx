import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { formatTL, formatTrDate, useBizBundle } from "@/lib/admin/useBizBundle";
import {
  archiveBizOrderServerFn,
  deleteBizOrderServerFn,
  saveBizOrderServerFn,
  type BizOrder,
  type BizOrderStatus,
} from "@/lib/server/business";
import { AlertTriangle, Archive, Calendar, Package, Plus, Search, Trash2, X } from "lucide-react";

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
  const [editing, setEditing] = useState<BizOrder | null>(null);
  const [customerId, setCustomerId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [productName, setProductName] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [depositAmount, setDepositAmount] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState<BizOrderStatus>("Hazırlanıyor");
  const [notes, setNotes] = useState("");
  const [addToCalendar, setAddToCalendar] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<BizOrder | null>(null);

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

  function openCreate() {
    setEditing(null);
    setCustomerId("");
    setCustomerName("");
    setProductName("");
    setTotalAmount("");
    setDepositAmount("0");
    setDeliveryDate("");
    setDueDate("");
    setStatus("Hazırlanıyor");
    setNotes("");
    setAddToCalendar(true);
    setModalOpen(true);
  }

  function openEdit(o: BizOrder) {
    setEditing(o);
    setCustomerId(o.customerId ? String(o.customerId) : "");
    setCustomerName(o.customerName);
    setProductName(o.productName);
    setTotalAmount(String(o.totalAmount));
    setDepositAmount(String(o.depositAmount));
    setDeliveryDate(o.deliveryDate || "");
    setDueDate("");
    setStatus(o.status);
    setNotes(o.notes || "");
    setAddToCalendar(false);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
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
          deliveryDate: deliveryDate || null,
          dueDate: dueDate || null,
          status,
          notes: notes.trim() || null,
          addToCalendar: editing ? false : addToCalendar,
        },
      });
      setBundle(next);
      setModalOpen(false);
    } catch (err: any) {
      alert(err?.message || "Sipariş kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(o: BizOrder) {
    try {
      const next = await archiveBizOrderServerFn({ data: { id: o.id, archived: !o.archived } });
      setBundle(next);
    } catch (err: any) {
      alert(err?.message || "İşlem başarısız.");
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      const next = await deleteBizOrderServerFn({ data: { id: deleteTarget.id } });
      setBundle(next);
      setDeleteTarget(null);
    } catch (err: any) {
      alert(err?.message || "Sipariş silinemedi.");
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
        <div className="bg-white rounded-[22px] p-12 text-center text-black/50 border border-black/5">
          Yükleniyor...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-[22px] p-12 text-center border border-black/5">
          <Package className="size-10 text-black/20 mx-auto mb-3" />
          <p className="text-[15px] font-medium text-black/70">Sipariş kaydı bulunamadı.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((o) => {
            const linkedReceivable = bundle.receivables.find((r) => r.orderId === o.id);
            const paid = linkedReceivable ? linkedReceivable.paidAmount : o.depositAmount;
            const remaining = Math.max(0, o.totalAmount - paid);

            return (
              <div
                key={o.id}
                className="bg-white rounded-[22px] border border-black/5 p-5 sm:p-6 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[12px] font-semibold text-black/45 uppercase tracking-wider">
                        {o.customerName}
                      </span>
                      <h3 className="text-[17px] font-display font-bold text-[#09090b] mt-0.5">
                        {o.productName}
                      </h3>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-zinc-100 text-zinc-900 text-[12px] font-semibold shrink-0">
                      {o.status}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-[16px] bg-[#f7f6f1] p-3.5 text-center">
                    <div>
                      <span className="text-[11px] text-black/50 block">Satış Tutarı</span>
                      <span className="text-[14px] font-bold">{formatTL(o.totalAmount)}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-black/50 block">Alınan / Kapora</span>
                      <span className="text-[14px] font-bold text-emerald-700">
                        {formatTL(paid)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-black/50 block">Kalan Ödeme</span>
                      <span className="text-[14px] font-bold text-amber-700">
                        {formatTL(remaining)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-2 text-[12.5px] text-black/60">
                    <Calendar className="size-3.5" />
                    <span>Teslimat Tarihi: {formatTrDate(o.deliveryDate)}</span>
                  </div>
                  {o.notes && <p className="mt-2 text-[12.5px] text-black/55">{o.notes}</p>}
                </div>

                <div className="mt-4 pt-3 border-t border-black/5 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(o)}
                    className="px-4 py-1.5 rounded-full border border-black/10 text-[12.5px] font-medium hover:bg-black/5 cursor-pointer"
                  >
                    Düzenle / Durum
                  </button>
                  <button
                    type="button"
                    onClick={() => handleArchive(o)}
                    className="p-2 rounded-full border border-black/10 text-black/50 hover:text-black cursor-pointer"
                  >
                    <Archive className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(o)}
                    className="p-2 rounded-full border border-black/10 text-red-600 hover:bg-red-50 cursor-pointer"
                    title="Kalıcı Sil"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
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

      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-lg rounded-[24px] bg-white p-6 shadow-2xl border border-black/10 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-black/10">
              <h3 className="font-display font-bold text-[19px]">
                {editing ? "Siparişi Düzenle" : "Yeni Satış & Sipariş"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-black/40 hover:text-black cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="mt-5 space-y-4 text-[14px]">
              {activeCustomers.length > 0 && (
                <div>
                  <label className="block text-[12.5px] font-medium text-black/65 mb-1">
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
                    className="w-full rounded-[14px] border border-black/15 px-3.5 py-2.5 bg-[#f7f6f1]"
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
                <label className="block text-[12.5px] font-medium text-black/65 mb-1">Müşteri Adı *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-[14px] border border-black/15 px-3.5 py-2.5"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-black/65 mb-1">Ürün / Proje *</label>
                <input
                  type="text"
                  required
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="Örn: Salon Takımı + TV Ünitesi"
                  className="w-full rounded-[14px] border border-black/15 px-3.5 py-2.5"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12.5px] font-medium text-black/65 mb-1">Satış Tutarı (₺) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    step="0.01"
                    value={totalAmount}
                    onChange={(e) => setTotalAmount(e.target.value)}
                    className="w-full rounded-[14px] border border-black/15 px-3.5 py-2.5"
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-medium text-black/65 mb-1">Alınan Kapora (₺)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    className="w-full rounded-[14px] border border-black/15 px-3.5 py-2.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12.5px] font-medium text-black/65 mb-1">Teslimat Tarihi</label>
                  <input
                    type="date"
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="w-full rounded-[14px] border border-black/15 px-3.5 py-2.5"
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-medium text-black/65 mb-1">Sipariş Durumu</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as BizOrderStatus)}
                    className="w-full rounded-[14px] border border-black/15 px-3.5 py-2.5 bg-white"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {!editing && (
                <div>
                  <label className="block text-[12.5px] font-medium text-black/65 mb-1">
                    Kalan Ödeme Vadesi (Opsiyonel — boşsa teslimat tarihi)
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full rounded-[14px] border border-black/15 px-3.5 py-2.5"
                  />
                </div>
              )}

              <div>
                <label className="block text-[12.5px] font-medium text-black/65 mb-1">Notlar</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-[14px] border border-black/15 px-3.5 py-2"
                />
              </div>

              {!editing && deliveryDate && (
                <label className="flex items-center gap-2 text-[13px] text-black/75 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={addToCalendar}
                    onChange={(e) => setAddToCalendar(e.target.checked)}
                  />
                  <span>Teslimat tarihini Genel Takvim'e otomatik hatırlatma olarak ekle</span>
                </label>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-full border border-black/15 text-[13.5px] cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2 rounded-full bg-black text-white text-[13.5px] font-semibold cursor-pointer"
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
