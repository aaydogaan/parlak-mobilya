import { useMemo, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { formatTL, formatTrDate, todayIso, useBizBundle } from "@/lib/admin/useBizBundle";
import {
  addBizLedgerPaymentServerFn,
  archiveBizLedgerServerFn,
  deleteBizLedgerPaymentServerFn,
  deleteBizLedgerServerFn,
  saveBizLedgerServerFn,
  type BizLedgerItem,
  type BizLedgerType,
} from "@/lib/server/business";
import {
  AlertTriangle,
  Archive,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  History,
  Plus,
  Search,
  Trash2,
  Wallet,
  X,
} from "lucide-react";

interface Props {
  type: BizLedgerType;
}

export function BizLedgerView({ type }: Props) {
  const isReceivable = type === "receivable";
  const pageTitle = isReceivable ? "Alacaklar" : "Borçlar";
  const pageSubtitle = isReceivable
    ? "Müşterilerden tahsil edilecek tutarlar, kısmi tahsilatlar ve ödeme tarihçesi."
    : "Tedarikçilere ve firmalara ödenecek borçlar, kısmi ödemeler ve vade takibi.";

  const { bundle, setBundle, loading } = useBizBundle();
  const items = isReceivable ? bundle.receivables : bundle.payables;

  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [showArchived, setShowArchived] = useState(false);
  const [search, setSearch] = useState("");

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<BizLedgerItem | null>(null);
  const [partyName, setPartyName] = useState("");
  const [selectedPartyId, setSelectedPartyId] = useState<string>("");
  const [title, setTitle] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [initialPaid, setInitialPaid] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [addReminder, setAddReminder] = useState(true);
  const [saving, setSaving] = useState(false);

  // Payment Drawer / Modal
  const [paymentTarget, setPaymentTarget] = useState<BizLedgerItem | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(todayIso());
  const [payMethod, setPayMethod] = useState("Nakit");
  const [payNote, setPayNote] = useState("");
  const [paySaving, setPaySaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<BizLedgerItem | null>(null);

  const partyOptions = isReceivable
    ? bundle.customers.filter((c) => !c.archived)
    : bundle.suppliers.filter((s) => !s.archived);

  const visibleItems = useMemo(() => {
    const today = todayIso();
    return items.filter((item) => {
      if (!showArchived && item.archived) return false;
      if (showArchived && !item.archived) return false;
      if (filterStatus === "overdue") {
        if (item.status === "Tamamlandı" || !item.dueDate || item.dueDate >= today) return false;
      } else if (filterStatus !== "all" && item.status !== filterStatus) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          item.partyName.toLowerCase().includes(q) ||
          item.title.toLowerCase().includes(q) ||
          (item.notes || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, showArchived, filterStatus, search]);

  const summary = useMemo(() => {
    const active = items.filter((i) => !i.archived);
    const total = active.reduce((s, i) => s + i.totalAmount, 0);
    const paid = active.reduce((s, i) => s + i.paidAmount, 0);
    const remaining = active.reduce((s, i) => s + i.remainingAmount, 0);
    const today = todayIso();
    const overdueCount = active.filter(
      (i) => i.status !== "Tamamlandı" && i.dueDate && i.dueDate < today,
    ).length;
    return { total, paid, remaining, overdueCount };
  }, [items]);

  function openCreate() {
    setEditingItem(null);
    setSelectedPartyId("");
    setPartyName("");
    setTitle("");
    setTotalAmount("");
    setInitialPaid("");
    setDueDate("");
    setNotes("");
    setAddReminder(true);
    setModalOpen(true);
  }

  function openEdit(item: BizLedgerItem) {
    setEditingItem(item);
    setSelectedPartyId(
      isReceivable
        ? item.customerId
          ? String(item.customerId)
          : ""
        : item.supplierId
          ? String(item.supplierId)
          : "",
    );
    setPartyName(item.partyName);
    setTitle(item.title);
    setTotalAmount(String(item.totalAmount));
    setInitialPaid(String(item.paidAmount));
    setDueDate(item.dueDate || "");
    setNotes(item.notes || "");
    setAddReminder(false);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const numTotal = Number(totalAmount);
    if (!partyName.trim() || !title.trim() || !(numTotal > 0)) return;

    setSaving(true);
    try {
      const next = await saveBizLedgerServerFn({
        data: {
          id: editingItem?.id,
          type,
          customerId: isReceivable && selectedPartyId ? Number(selectedPartyId) : null,
          supplierId: !isReceivable && selectedPartyId ? Number(selectedPartyId) : null,
          partyName: partyName.trim(),
          title: title.trim(),
          totalAmount: numTotal,
          initialPaidAmount: editingItem ? undefined : Number(initialPaid || 0),
          dueDate: dueDate || null,
          notes: notes.trim() || null,
          addReminder: editingItem ? false : addReminder,
        },
      });
      setBundle(next);
      setModalOpen(false);
    } catch (err: any) {
      alert(err?.message || "Kayıt kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!paymentTarget) return;
    const amt = Number(payAmount);
    if (!(amt > 0)) return;

    setPaySaving(true);
    try {
      const next = await addBizLedgerPaymentServerFn({
        data: {
          ledgerId: paymentTarget.id,
          amount: amt,
          paymentDate: payDate,
          paymentMethod: payMethod,
          note: payNote.trim() || null,
        },
      });
      setBundle(next);
      const updatedList = isReceivable ? next.receivables : next.payables;
      setPaymentTarget(updatedList.find((x) => x.id === paymentTarget.id) || null);
      setPayAmount("");
      setPayNote("");
    } catch (err: any) {
      alert(err?.message || "Ödeme kaydedilemedi.");
    } finally {
      setPaySaving(false);
    }
  }

  async function handleDeletePayment(paymentId: number, ledgerId: number) {
    try {
      const next = await deleteBizLedgerPaymentServerFn({ data: { paymentId, ledgerId } });
      setBundle(next);
      const updatedList = isReceivable ? next.receivables : next.payables;
      setPaymentTarget(updatedList.find((x) => x.id === ledgerId) || null);
    } catch (err: any) {
      alert(err?.message || "Ödeme silinemedi.");
    }
  }

  async function handleArchive(item: BizLedgerItem) {
    try {
      const next = await archiveBizLedgerServerFn({
        data: { id: item.id, archived: !item.archived },
      });
      setBundle(next);
    } catch (err: any) {
      alert(err?.message || "İşlem başarısız.");
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      const next = await deleteBizLedgerServerFn({ data: { id: deleteTarget.id } });
      setBundle(next);
      setDeleteTarget(null);
    } catch (err: any) {
      alert(err?.message || "Kayıt silinemedi.");
    }
  }

  const today = todayIso();

  return (
    <AdminLayout
      title={pageTitle}
      subtitle={pageSubtitle}
      actions={
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-full bg-black px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-zinc-800 transition shadow-sm cursor-pointer"
        >
          <Plus className="size-4" />
          <span>{isReceivable ? "Yeni Alacak Ekle" : "Yeni Borç Ekle"}</span>
        </button>
      }
    >
      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="rounded-xl bg-white p-5 border border-zinc-200">
          <span className="text-[12px] font-medium text-zinc-500 uppercase tracking-wider">
            {isReceivable ? "Toplam İşlem Tutarı" : "Toplam Borç Tutarı"}
          </span>
          <p className="mt-2 text-[26px] font-display font-bold text-zinc-900">
            {formatTL(summary.total)}
          </p>
          <span className="text-[11.5px] text-zinc-400 mt-0.5 block">
            Açılan tüm kayıtların toplamı
          </span>
        </div>
        <div className="rounded-xl bg-white p-5 border border-zinc-200">
          <span className="text-[12px] font-medium text-zinc-500 uppercase tracking-wider">
            {isReceivable ? "Tahsil Edilen" : "Ödenen Tutar"}
          </span>
          <p className="mt-2 text-[26px] font-display font-bold text-emerald-700">
            {formatTL(summary.paid)}
          </p>
          <span className="text-[11.5px] text-zinc-400 mt-0.5 block">
            {isReceivable ? "Kasaya giren toplam" : "Tedarikçiye ödenen"}
          </span>
        </div>
        <div className="rounded-xl bg-white p-5 border border-zinc-200">
          <span className="text-[12px] font-medium text-zinc-500 uppercase tracking-wider">
            {isReceivable ? "Kalan (Bekleyen) Alacak" : "Kalan (Ödenecek) Borç"}
          </span>
          <p className="mt-2 text-[26px] font-display font-bold text-amber-700">
            {formatTL(summary.remaining)}
          </p>
          <span className="text-[11.5px] text-zinc-400 mt-0.5 block">
            {isReceivable ? "Müşteriden tahsil edilecek" : "Henüz ödenmemiş bakiye"}
          </span>
        </div>
        <div className="rounded-xl bg-white p-5 border border-zinc-200">
          <span className="text-[12px] font-medium text-zinc-500 uppercase tracking-wider">
            Vadesi Geçen
          </span>
          <p className="mt-2 text-[26px] font-display font-bold text-red-600">
            {summary.overdueCount} Kayıt
          </p>
          <span className="text-[11.5px] text-zinc-400 mt-0.5 block">
            Vade tarihi geçmiş açık kayıtlar
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-[20px] p-4 border border-black/5 shadow-sm mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "all", label: "Tümü" },
            { id: "Bekliyor", label: "Bekleyenler" },
            { id: "Kısmi Ödendi", label: "Kısmi Ödenenler" },
            { id: "Tamamlandı", label: "Tamamlananlar" },
            { id: "overdue", label: "Vadesi Geçenler" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterStatus(f.id)}
              className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium transition cursor-pointer ${
                filterStatus === f.id
                  ? "bg-black text-white"
                  : "bg-[#f7f6f1] text-black/70 hover:bg-black/10"
              }`}
            >
              {f.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowArchived((v) => !v)}
            className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium transition cursor-pointer inline-flex items-center gap-1.5 ${
              showArchived ? "bg-amber-100 text-amber-900" : "bg-[#f7f6f1] text-black/60"
            }`}
          >
            <Archive className="size-3.5" />
            <span>{showArchived ? "Arşivdekiler" : "Arşivi Göster"}</span>
          </button>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-black/40" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isReceivable ? "Müşteri veya açıklama ara..." : "Firma veya açıklama ara..."}
            className="w-full rounded-full bg-[#f7f6f1] border border-black/5 py-2 pl-10 pr-4 text-[13.5px] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Ledger Cards */}
      {loading ? (
        <div className="bg-white rounded-[22px] p-12 text-center text-black/50 border border-black/5">
          Yükleniyor...
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="bg-white rounded-[22px] p-12 text-center border border-black/5">
          <Wallet className="size-10 text-black/20 mx-auto mb-3" />
          <p className="text-[15px] font-medium text-black/70">
            Gösterilecek {isReceivable ? "alacak" : "borç"} kaydı bulunamadı.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {visibleItems.map((item) => {
            const pct =
              item.totalAmount > 0
                ? Math.min(100, Math.round((item.paidAmount / item.totalAmount) * 100))
                : 0;
            const isOverdue =
              item.status !== "Tamamlandı" && item.dueDate && item.dueDate < today;

            return (
              <div
                key={item.id}
                className="bg-white rounded-[22px] border border-black/5 p-5 sm:p-6 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[12px] font-semibold text-black/45 uppercase tracking-wider">
                        {item.partyName}
                      </span>
                      <h3 className="text-[17px] font-display font-bold text-[#09090b] mt-0.5">
                        {item.title}
                      </h3>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-[11.5px] font-semibold shrink-0 ${
                        item.status === "Tamamlandı"
                          ? "bg-emerald-50 text-emerald-700"
                          : isOverdue
                            ? "bg-red-50 text-red-700"
                            : item.status === "Kısmi Ödendi"
                              ? "bg-amber-50 text-amber-800"
                              : "bg-zinc-100 text-zinc-800"
                      }`}
                    >
                      {isOverdue ? "Vadesi Geçti" : item.status}
                    </span>
                  </div>

                  {/* Amounts */}
                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-[16px] bg-[#f7f6f1] p-3.5 text-center">
                    <div>
                      <span className="text-[11px] text-black/50 block">Toplam</span>
                      <span className="text-[14px] font-bold text-[#09090b]">
                        {formatTL(item.totalAmount)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-black/50 block">
                        {isReceivable ? "Alınan" : "Ödenen"}
                      </span>
                      <span className="text-[14px] font-bold text-emerald-700">
                        {formatTL(item.paidAmount)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-black/50 block">Kalan</span>
                      <span className="text-[14px] font-bold text-amber-700">
                        {formatTL(item.remainingAmount)}
                      </span>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-[11.5px] text-black/50 mb-1">
                      <span>{isReceivable ? "Tahsilat Oranı" : "Ödeme Oranı"}</span>
                      <span className="font-semibold text-black/75">%{pct}</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-black/5 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {/* Meta & Latest Payments */}
                  <div className="mt-4 flex flex-wrap items-center gap-4 text-[12.5px] text-black/55">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="size-3.5" />
                      <span>Vade: {formatTrDate(item.dueDate)}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <History className="size-3.5" />
                      <span>{item.payments.length} ödeme hareketi</span>
                    </span>
                  </div>

                  {item.payments.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-black/5 space-y-1.5">
                      {item.payments.slice(0, 2).map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between text-[12px] text-black/65"
                        >
                          <span>
                            {formatTrDate(p.paymentDate)} · {p.paymentMethod}
                          </span>
                          <span className="font-semibold text-emerald-700">
                            +{formatTL(p.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="mt-5 pt-4 border-t border-black/5 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentTarget(item);
                      setPayAmount(item.remainingAmount > 0 ? String(item.remainingAmount) : "");
                      setPayDate(todayIso());
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 hover:bg-emerald-800 px-4 py-2 text-[12.5px] font-semibold text-white transition cursor-pointer"
                  >
                    <CreditCard className="size-3.5" />
                    <span>
                      {item.remainingAmount > 0
                        ? isReceivable
                          ? "Tahsilat Ekle / Geçmiş"
                          : "Ödeme Yap / Geçmiş"
                        : "Ödeme Geçmişi"}
                    </span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="px-3 py-1.5 rounded-full border border-black/10 text-[12.5px] font-medium hover:bg-black/5 cursor-pointer"
                    >
                      Düzenle
                    </button>
                    <button
                      type="button"
                      onClick={() => handleArchive(item)}
                      className="p-2 rounded-full border border-black/10 text-black/50 hover:text-black hover:bg-black/5 cursor-pointer"
                      title={item.archived ? "Arşivden Çıkar" : "Arşivle"}
                    >
                      <Archive className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="p-2 rounded-full border border-black/10 text-red-600 hover:bg-red-50 cursor-pointer"
                      title="Kalıcı Sil"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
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
            <h3 className="font-display font-semibold text-[18px]">Kaydı Kalıcı Sil?</h3>
            <p className="mt-2 text-[13.5px] text-zinc-600">
              <strong>{deleteTarget.partyName} — {deleteTarget.title}</strong> kaydı ve tüm ödeme geçmişi silinecektir.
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

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-start sm:items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-lg rounded-[24px] bg-white p-5 sm:p-7 shadow-2xl border border-black/10 my-4 sm:my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-black/10">
              <h3 className="font-display font-bold text-[19px]">
                {editingItem
                  ? isReceivable
                    ? "Alacağı Düzenle"
                    : "Borcu Düzenle"
                  : isReceivable
                    ? "Yeni Alacak Kaydı"
                    : "Yeni Borç Kaydı"}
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
              {partyOptions.length > 0 && (
                <div>
                  <label className="block text-[12.5px] font-medium text-black/65 mb-1">
                    {isReceivable ? "Kayıtlı Müşteriden Seç (Opsiyonel)" : "Kayıtlı Tedarikçiden Seç (Opsiyonel)"}
                  </label>
                  <select
                    value={selectedPartyId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedPartyId(val);
                      const found = partyOptions.find((p) => String(p.id) === val);
                      if (found) setPartyName(found.name);
                    }}
                    className="w-full rounded-[14px] border border-black/15 px-3.5 py-2.5 bg-[#f7f6f1]"
                  >
                    <option value="">Manuel isim gir...</option>
                    {partyOptions.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-[12.5px] font-medium text-black/65 mb-1">
                  {isReceivable ? "Müşteri / Kişi Adı *" : "Firma / Kişi Adı *"}
                </label>
                <input
                  type="text"
                  required
                  value={partyName}
                  onChange={(e) => setPartyName(e.target.value)}
                  placeholder={isReceivable ? "Örn: Ahmet Yılmaz" : "Örn: Yıldız Entegre / Hırdavat"}
                  className="w-full rounded-[14px] border border-black/15 px-3.5 py-2.5"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-black/65 mb-1">
                  İş / Açıklama *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Örn: L Tipi Lake Mutfak Dolabı"
                  className="w-full rounded-[14px] border border-black/15 px-3.5 py-2.5"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12.5px] font-medium text-black/65 mb-1">
                    Toplam Tutar (₺) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    step="0.01"
                    value={totalAmount}
                    onChange={(e) => setTotalAmount(e.target.value)}
                    className="w-full rounded-[14px] border border-black/15 px-3.5 py-2.5"
                  />
                </div>
                {!editingItem && (
                  <div>
                    <label className="block text-[12.5px] font-medium text-black/65 mb-1">
                      {isReceivable ? "Alınan Kapora / Peşinat (₺)" : "İlk Ödenen (₺)"}
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={initialPaid}
                      onChange={(e) => setInitialPaid(e.target.value)}
                      placeholder="0"
                      className="w-full rounded-[14px] border border-black/15 px-3.5 py-2.5"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-black/65 mb-1">
                  Vade / Son Ödeme Tarihi
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-[14px] border border-black/15 px-3.5 py-2.5"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-black/65 mb-1">Notlar</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-[14px] border border-black/15 px-3.5 py-2"
                />
              </div>

              {!editingItem && dueDate && (
                <label className="flex items-center gap-2 text-[13px] text-black/75 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={addReminder}
                    onChange={(e) => setAddReminder(e.target.checked)}
                    className="rounded"
                  />
                  <span>Vade tarihine otomatik takvim hatırlatması ekle</span>
                </label>
              )}

              <div className="pt-3 flex justify-end gap-2">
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
                  className="px-6 py-2 rounded-full bg-black text-white text-[13.5px] font-semibold cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Kaydediliyor..." : "Kaydet"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Partial Payment & History Modal */}
      {paymentTarget && (
        <div className="fixed inset-0 z-[100] flex items-start sm:items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-lg rounded-[24px] bg-white p-5 sm:p-7 shadow-2xl border border-black/10 my-4 sm:my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-black/10">
              <div>
                <span className="text-[12px] text-black/50">{paymentTarget.partyName}</span>
                <h3 className="font-display font-bold text-[18px]">{paymentTarget.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPaymentTarget(null)}
                className="p-1.5 text-black/40 hover:text-black cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Balance summary */}
            <div className="mt-4 grid grid-cols-3 gap-2 rounded-[16px] bg-[#f7f6f1] p-3.5 text-center">
              <div>
                <span className="text-[11px] text-black/50 block">Toplam</span>
                <span className="text-[14px] font-bold">{formatTL(paymentTarget.totalAmount)}</span>
              </div>
              <div>
                <span className="text-[11px] text-black/50 block">
                  {isReceivable ? "Tahsil Edilen" : "Ödenen"}
                </span>
                <span className="text-[14px] font-bold text-emerald-700">
                  {formatTL(paymentTarget.paidAmount)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-black/50 block">Kalan</span>
                <span className="text-[14px] font-bold text-amber-700">
                  {formatTL(paymentTarget.remainingAmount)}
                </span>
              </div>
            </div>

            {/* Add new partial payment */}
            {paymentTarget.remainingAmount > 0 && (
              <form onSubmit={handleAddPayment} className="mt-5 space-y-3 rounded-[18px] border border-black/10 p-4">
                <h4 className="text-[13.5px] font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-emerald-600" />
                  <span>{isReceivable ? "Yeni Tahsilat Ekle" : "Yeni Ödeme Ekle"}</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] text-black/60 mb-1">Tutar (₺) *</label>
                    <input
                      type="number"
                      required
                      min={1}
                      step="0.01"
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                      className="w-full rounded-[12px] border border-black/15 px-3 py-2 text-[13.5px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] text-black/60 mb-1">Ödeme Tarihi *</label>
                    <input
                      type="date"
                      required
                      value={payDate}
                      onChange={(e) => setPayDate(e.target.value)}
                      className="w-full rounded-[12px] border border-black/15 px-3 py-2 text-[13.5px]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] text-black/60 mb-1">Yöntem</label>
                    <select
                      value={payMethod}
                      onChange={(e) => setPayMethod(e.target.value)}
                      className="w-full rounded-[12px] border border-black/15 px-3 py-2 text-[13.5px] bg-white"
                    >
                      <option value="Nakit">Nakit</option>
                      <option value="Havale/EFT">Havale / EFT</option>
                      <option value="Kredi Kartı">Kredi Kartı</option>
                      <option value="Çek/Senet">Çek / Senet</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[12px] text-black/60 mb-1">Açıklama</label>
                    <input
                      type="text"
                      value={payNote}
                      onChange={(e) => setPayNote(e.target.value)}
                      placeholder="Örn: 2. taksit"
                      className="w-full rounded-[12px] border border-black/15 px-3 py-2 text-[13.5px]"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={paySaving}
                  className="w-full rounded-full bg-emerald-700 hover:bg-emerald-800 py-2.5 text-[13.5px] font-semibold text-white transition cursor-pointer disabled:opacity-50"
                >
                  {paySaving ? "İşleniyor..." : isReceivable ? "Tahsilatı Kaydet" : "Ödemeyi Kaydet"}
                </button>
              </form>
            )}

            {/* Payment history list */}
            <div className="mt-5">
              <h4 className="text-[13px] font-semibold text-black/60 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                <Clock className="size-3.5" />
                <span>Ödeme Tarihçesi ({paymentTarget.payments.length})</span>
              </h4>
              {paymentTarget.payments.length === 0 ? (
                <p className="text-[13px] text-black/45 py-4 text-center">
                  Henüz ödeme hareketi girilmemiş.
                </p>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {paymentTarget.payments.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-[14px] bg-[#f7f6f1] px-3.5 py-2.5 text-[13px]"
                    >
                      <div>
                        <span className="font-semibold text-emerald-700">
                          +{formatTL(p.amount)}
                        </span>
                        <span className="text-black/60 ml-2">
                          {formatTrDate(p.paymentDate)} · {p.paymentMethod}
                        </span>
                        {p.note && <p className="text-[12px] text-black/50 mt-0.5">{p.note}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeletePayment(p.id, paymentTarget.id)}
                        className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                        title="Hatalı ödemeyi sil"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
