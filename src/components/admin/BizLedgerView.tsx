import { useMemo, useState } from "react";
import { notifyError } from "@/lib/admin/notify";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { formatTL, formatTrDate, formatWhatsAppUrl, todayIso, useBizBundle, useBodyScrollLock } from "@/lib/admin/useBizBundle";
import {
  addBizLedgerPaymentServerFn,
  archiveBizLedgerServerFn,
  deleteBizLedgerPaymentServerFn,
  deleteBizLedgerServerFn,
  saveBizLedgerServerFn,
  updateBizLedgerPaymentServerFn,
  type BizLedgerItem,
  type BizLedgerPayment,
  type BizLedgerType,
} from "@/lib/server/business";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Edit3,
  MessageCircle,
  Plus,
  Search,
  Trash2,
  Wallet,
  X,
} from "lucide-react";

interface Props {
  type: BizLedgerType;
}

const PAGE_SIZE = 20;

export function BizLedgerView({ type }: Props) {
  const isReceivable = type === "receivable";
  const pageTitle = isReceivable ? "Alacaklar" : "Borçlar";
  const pageSubtitle = isReceivable
    ? "Müşterilerden tahsil edilecek tutarlar, kısmi tahsilatlar ve ödeme tarihçesi."
    : "Tedarikçilere ve firmalara ödenecek borçlar, kısmi ödemeler ve vade takibi.";

  const { bundle, setBundle, loading } = useBizBundle();
  const items = isReceivable ? bundle.receivables : bundle.payables;

  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [hideCompleted, setHideCompleted] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  // Create / Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<BizLedgerItem | null>(null);
  const [partyName, setPartyName] = useState("");
  const [selectedPartyRef, setSelectedPartyRef] = useState<string>(""); // "c:12" or "s:5"
  const [title, setTitle] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [initialPaid, setInitialPaid] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [addReminder, setAddReminder] = useState(true);
  const [saving, setSaving] = useState(false);

  // Payment Drawer / Modal (Add & Edit payment)
  const [paymentTarget, setPaymentTarget] = useState<BizLedgerItem | null>(null);
  const [editingPayment, setEditingPayment] = useState<BizLedgerPayment | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState(todayIso());
  const [payMethod, setPayMethod] = useState("Nakit");
  const [payNote, setPayNote] = useState("");
  const [paySaving, setPaySaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<BizLedgerItem | null>(null);

  useBodyScrollLock(modalOpen || Boolean(paymentTarget) || Boolean(deleteTarget));

  const activeCustomers = bundle.customers.filter((c) => !c.archived);
  const activeSuppliers = bundle.suppliers.filter((s) => !s.archived);

  const visibleItems = useMemo(() => {
    const today = todayIso();
    return items.filter((item) => {
      if (!showArchived && item.archived) return false;
      if (showArchived && !item.archived) return false;
      if (hideCompleted && item.status === "Tamamlandı") return false;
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
  }, [items, showArchived, hideCompleted, filterStatus, search]);

  const totalPages = Math.max(1, Math.ceil(visibleItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedItems = visibleItems.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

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

  function resolvePartyPhone(item: BizLedgerItem): string | null {
    if (item.customerId) {
      const c = bundle.customers.find((x) => x.id === item.customerId);
      if (c?.phone) return c.phone;
    }
    if (item.supplierId) {
      const s = bundle.suppliers.find((x) => x.id === item.supplierId);
      if (s?.phone) return s.phone;
    }
    const cByName = bundle.customers.find((x) => x.name === item.partyName);
    if (cByName?.phone) return cByName.phone;
    const sByName = bundle.suppliers.find((x) => x.name === item.partyName);
    return sByName?.phone ?? null;
  }

  function openCreate() {
    setEditingItem(null);
    setSelectedPartyRef("");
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
    setSelectedPartyRef(
      item.customerId
        ? `c:${item.customerId}`
        : item.supplierId
          ? `s:${item.supplierId}`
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

  function openPaymentModal(item: BizLedgerItem) {
    setPaymentTarget(item);
    setEditingPayment(null);
    setPayAmount(""); // Never auto-fill 100% so user enters exact partial amount safely
    setPayDate(todayIso());
    setPayMethod("Nakit");
    setPayNote("");
  }

  function startEditPayment(p: BizLedgerPayment) {
    setEditingPayment(p);
    setPayAmount(String(p.amount));
    setPayDate(p.paymentDate);
    setPayMethod(p.paymentMethod);
    setPayNote(p.note || "");
  }

  function cancelEditPayment() {
    setEditingPayment(null);
    setPayAmount("");
    setPayDate(todayIso());
    setPayMethod("Nakit");
    setPayNote("");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const numTotal = Number(totalAmount);
    if (!partyName.trim() || !title.trim() || !(numTotal > 0)) return;

    setSaving(true);
    const parsedCustomerId = selectedPartyRef.startsWith("c:")
      ? Number(selectedPartyRef.slice(2))
      : null;
    const parsedSupplierId = selectedPartyRef.startsWith("s:")
      ? Number(selectedPartyRef.slice(2))
      : null;

    try {
      const next = await saveBizLedgerServerFn({
        data: {
          id: editingItem?.id,
          type,
          customerId: parsedCustomerId,
          supplierId: parsedSupplierId,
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
      notifyError(err, "Kayıt kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSavePayment(e: React.FormEvent) {
    e.preventDefault();
    if (!paymentTarget) return;
    const amt = Number(payAmount);
    if (!(amt > 0)) return;

    setPaySaving(true);
    try {
      const next = editingPayment
        ? await updateBizLedgerPaymentServerFn({
            data: {
              paymentId: editingPayment.id,
              ledgerId: paymentTarget.id,
              amount: amt,
              paymentDate: payDate,
              paymentMethod: payMethod,
              note: payNote.trim() || null,
            },
          })
        : await addBizLedgerPaymentServerFn({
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
      cancelEditPayment();
    } catch (err: any) {
      notifyError(err, "Ödeme kaydedilemedi.");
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
      if (editingPayment?.id === paymentId) {
        cancelEditPayment();
      }
    } catch (err: any) {
      notifyError(err, "Ödeme silinemedi.");
    }
  }

  async function handleArchive(item: BizLedgerItem) {
    try {
      const next = await archiveBizLedgerServerFn({
        data: { id: item.id, archived: !item.archived },
      });
      setBundle(next);
    } catch (err: any) {
      notifyError(err, "İşlem başarısız.");
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      const next = await deleteBizLedgerServerFn({ data: { id: deleteTarget.id } });
      setBundle(next);
      setDeleteTarget(null);
    } catch (err: any) {
      notifyError(err, "Kayıt silinemedi.");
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
          className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-[13.5px] font-semibold text-white hover:bg-zinc-800 transition cursor-pointer"
        >
          <Plus className="size-4" />
          <span>{isReceivable ? "Yeni Alacak Ekle" : "Yeni Borç Ekle"}</span>
        </button>
      }
    >
      {/* Compact KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <div className="rounded-xl bg-white p-4 border border-zinc-200">
          <span className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider">
            {isReceivable ? "Toplam İşlem Tutarı" : "Toplam Borç Tutarı"}
          </span>
          <p className="mt-1.5 text-[22px] sm:text-[24px] font-display font-bold text-zinc-900">
            {formatTL(summary.total)}
          </p>
          <span className="text-[11px] text-zinc-400">Açılan tüm kayıtlar</span>
        </div>
        <div className="rounded-xl bg-white p-4 border border-zinc-200">
          <span className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider">
            {isReceivable ? "Tahsil Edilen" : "Ödenen Tutar"}
          </span>
          <p className="mt-1.5 text-[22px] sm:text-[24px] font-display font-bold text-emerald-700">
            {formatTL(summary.paid)}
          </p>
          <span className="text-[11px] text-zinc-400">
            {isReceivable ? "Kasaya giren toplam" : "Tedarikçiye ödenen"}
          </span>
        </div>
        <div className="rounded-xl bg-white p-4 border border-zinc-200">
          <span className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider">
            {isReceivable ? "Kalan (Bekleyen) Alacak" : "Kalan (Ödenecek) Borç"}
          </span>
          <p className="mt-1.5 text-[22px] sm:text-[24px] font-display font-bold text-amber-700">
            {formatTL(summary.remaining)}
          </p>
          <span className="text-[11px] text-zinc-400">
            {isReceivable ? "Müşteriden alınacak" : "Kalan bakiye"}
          </span>
        </div>
        <div className="rounded-xl bg-white p-4 border border-zinc-200">
          <span className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider">
            Vadesi Geçen
          </span>
          <p className="mt-1.5 text-[22px] sm:text-[24px] font-display font-bold text-red-600">
            {summary.overdueCount} Kayıt
          </p>
          <span className="text-[11px] text-zinc-400">Vade tarihi geçmiş</span>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white rounded-xl p-3.5 border border-zinc-200 mb-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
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
              onClick={() => {
                setFilterStatus(f.id);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium transition cursor-pointer ${
                filterStatus === f.id
                  ? "bg-zinc-900 text-white"
                  : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
              }`}
            >
              {f.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setHideCompleted((v) => !v);
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium border cursor-pointer ${
              hideCompleted
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-white border-zinc-200 text-zinc-600"
            }`}
          >
            Tamamlananları Gizle
          </button>
          <button
            type="button"
            onClick={() => {
              setShowArchived((v) => !v);
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium border cursor-pointer inline-flex items-center gap-1.5 ${
              showArchived
                ? "bg-amber-50 border-amber-200 text-amber-900"
                : "bg-white border-zinc-200 text-zinc-600"
            }`}
          >
            <Archive className="size-3.5" />
            <span>{showArchived ? "Arşiv" : "Arşiv"}</span>
          </button>
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={isReceivable ? "Müşteri veya iş ara..." : "Firma veya iş ara..."}
            className="w-full rounded-lg bg-zinc-50 border border-zinc-200 py-1.5 pl-9 pr-3 text-[13px] focus:bg-white focus:border-zinc-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Compact Corporate Table (Desktop) + Compact Cards (Mobile) */}
      {loading ? (
        <div className="bg-white rounded-xl p-12 text-center text-zinc-500 border border-zinc-200">
          Yükleniyor...
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center border border-zinc-200">
          <Wallet className="size-9 text-zinc-300 mx-auto mb-2.5" />
          <p className="text-[14.5px] font-medium text-zinc-600">
            Gösterilecek {isReceivable ? "alacak" : "borç"} kaydı bulunamadı.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-zinc-50 border-b border-zinc-200 text-[11px] font-semibold text-zinc-500 uppercase">
                  <th className="py-3 px-4">{isReceivable ? "Müşteri" : "Firma / Kişi"}</th>
                  <th className="py-3 px-4">İş / Açıklama</th>
                  <th className="py-3 px-4 text-right">Toplam</th>
                  <th className="py-3 px-4 text-right">{isReceivable ? "Alınan" : "Ödenen"}</th>
                  <th className="py-3 px-4 text-right">Kalan</th>
                  <th className="py-3 px-4">Vade</th>
                  <th className="py-3 px-4">Durum</th>
                  <th className="py-3 px-4 text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {pagedItems.map((item) => {
                  const isOverdue =
                    item.status !== "Tamamlandı" && item.dueDate && item.dueDate < today;
                  return (
                    <tr key={item.id} className="hover:bg-zinc-50/70 transition">
                      <td className="py-3 px-4 font-semibold text-zinc-900 whitespace-nowrap">
                        {item.partyName}
                      </td>
                      <td className="py-3 px-4 text-zinc-600 max-w-[240px]">
                        <span className="truncate block">{item.title}</span>
                        <span className="text-[11px] text-zinc-400">
                          {item.payments.length} hareket
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap font-medium text-zinc-800">
                        {formatTL(item.totalAmount)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap font-semibold text-emerald-700">
                        {formatTL(item.paidAmount)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap font-bold text-amber-700">
                        {formatTL(item.remainingAmount)}
                      </td>
                      <td
                        className={`py-3 px-4 whitespace-nowrap text-[12px] ${
                          isOverdue ? "text-red-600 font-semibold" : "text-zinc-500"
                        }`}
                      >
                        {formatTrDate(item.dueDate)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                            item.status === "Tamamlandı"
                              ? "bg-emerald-50 text-emerald-700"
                              : isOverdue
                                ? "bg-red-50 text-red-700"
                                : item.status === "Kısmi Ödendi"
                                  ? "bg-amber-50 text-amber-800"
                                  : "bg-zinc-100 text-zinc-700"
                          }`}
                        >
                          {isOverdue ? "Vadesi Geçti" : item.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          {(() => {
                            const phone = resolvePartyPhone(item);
                            if (!phone || item.remainingAmount <= 0) return null;
                            const msg = isReceivable
                              ? `Merhaba ${item.partyName}, Parlak Mobilya olarak "${item.title}" kaydınıza ait ${formatTL(item.remainingAmount)} tutarındaki bakiye hakkında bilgi vermek istedik.`
                              : `Merhaba ${item.partyName}, Parlak Mobilya olarak "${item.title}" ödemesi hakkında iletişime geçiyoruz.`;
                            return (
                              <a
                                href={formatWhatsAppUrl(phone, msg)}
                                target="_blank"
                                rel="noreferrer"
                                title="WhatsApp Hatırlatma"
                                className="p-1.5 rounded-md border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              >
                                <MessageCircle className="size-3.5" />
                              </a>
                            );
                          })()}
                          <button
                            type="button"
                            onClick={() => openPaymentModal(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-[11.5px] font-semibold cursor-pointer"
                          >
                            <CreditCard className="size-3" />
                            <span>{item.remainingAmount > 0 ? "Tahsilat/Ödeme" : "Geçmiş"}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            className="p-1.5 rounded-md border border-zinc-200 text-zinc-600 hover:bg-zinc-100 cursor-pointer"
                            title="Düzenle"
                          >
                            <Edit3 className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleArchive(item)}
                            className="p-1.5 rounded-md border border-zinc-200 text-zinc-500 hover:bg-zinc-100 cursor-pointer"
                            title={item.archived ? "Arşivden Çıkar" : "Arşivle"}
                          >
                            <Archive className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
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

          {/* Mobile Compact List */}
          <div className="md:hidden divide-y divide-zinc-200">
            {pagedItems.map((item) => {
              const isOverdue =
                item.status !== "Tamamlandı" && item.dueDate && item.dueDate < today;
              return (
                <div key={item.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-semibold text-[14.5px] text-zinc-900 block truncate">
                        {item.partyName}
                      </span>
                      <span className="text-[12.5px] text-zinc-500 block truncate">{item.title}</span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold shrink-0 ${
                        item.status === "Tamamlandı"
                          ? "bg-emerald-50 text-emerald-700"
                          : isOverdue
                            ? "bg-red-50 text-red-700"
                            : item.status === "Kısmi Ödendi"
                              ? "bg-amber-50 text-amber-800"
                              : "bg-zinc-100 text-zinc-700"
                      }`}
                    >
                      {isOverdue ? "Vadesi Geçti" : item.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-lg bg-zinc-50 border border-zinc-200 p-2 text-center text-[12px]">
                    <div>
                      <span className="text-zinc-500 block text-[10.5px]">Toplam</span>
                      <span className="font-semibold">{formatTL(item.totalAmount)}</span>
                    </div>
                    <div>
                      <span className="text-zinc-500 block text-[10.5px]">
                        {isReceivable ? "Alınan" : "Ödenen"}
                      </span>
                      <span className="font-semibold text-emerald-700">
                        {formatTL(item.paidAmount)}
                      </span>
                    </div>
                    <div>
                      <span className="text-zinc-500 block text-[10.5px]">Kalan</span>
                      <span className="font-bold text-amber-700">
                        {formatTL(item.remainingAmount)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openPaymentModal(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-[12px] font-semibold cursor-pointer"
                    >
                      <CreditCard className="size-3.5" />
                      <span>{item.remainingAmount > 0 ? "Tahsilat / Ödeme" : "Geçmiş"}</span>
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="p-1.5 rounded-lg border border-zinc-200 text-zinc-600 cursor-pointer"
                      >
                        <Edit3 className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleArchive(item)}
                        className="p-1.5 rounded-lg border border-zinc-200 text-zinc-500 cursor-pointer"
                      >
                        <Archive className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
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

          {/* Pagination Bar */}
          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-zinc-200 bg-zinc-50 flex items-center justify-between text-[12.5px] text-zinc-600">
              <span>
                Toplam <strong>{visibleItems.length}</strong> kayıt · Sayfa{" "}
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

      {/* Create / Edit Ledger Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 overscroll-contain">
          <div className="relative w-full max-w-lg rounded-xl bg-white p-5 sm:p-6 shadow-2xl border border-zinc-200 max-h-[88dvh] overflow-y-auto overflow-x-hidden overscroll-contain">
            <div className="flex items-center justify-between pb-3.5 border-b border-zinc-200">
              <h3 className="font-display font-semibold text-[18px]">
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
                className="p-1 text-zinc-400 hover:text-zinc-800 cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-3.5 text-[14px]">
              {(activeCustomers.length > 0 || activeSuppliers.length > 0) && (
                <div>
                  <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">
                    Rehberden Seç (Müşteri veya Tedarikçi — Opsiyonel)
                  </label>
                  <select
                    value={selectedPartyRef}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedPartyRef(val);
                      if (val.startsWith("c:")) {
                        const found = activeCustomers.find((c) => c.id === Number(val.slice(2)));
                        if (found) setPartyName(found.name);
                      } else if (val.startsWith("s:")) {
                        const found = activeSuppliers.find((s) => s.id === Number(val.slice(2)));
                        if (found) setPartyName(found.name);
                      }
                    }}
                    className="w-full rounded-lg border border-zinc-300 px-3.5 py-2 bg-zinc-50"
                  >
                    <option value="">Manuel isim gir...</option>
                    {activeCustomers.length > 0 && (
                      <optgroup label="Müşteriler">
                        {activeCustomers.map((c) => (
                          <option key={`c-${c.id}`} value={`c:${c.id}`}>
                            {c.name} ({c.phone})
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {activeSuppliers.length > 0 && (
                      <optgroup label="Tedarikçiler">
                        {activeSuppliers.map((s) => (
                          <option key={`s-${s.id}`} value={`s:${s.id}`}>
                            {s.name}
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">
                  {isReceivable ? "Müşteri / Kişi Adı *" : "Firma / Kişi Adı *"}
                </label>
                <input
                  type="text"
                  required
                  value={partyName}
                  onChange={(e) => setPartyName(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 px-3.5 py-2"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">
                  İş / Açıklama *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 px-3.5 py-2"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">
                    Toplam Tutar (₺) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    step="0.01"
                    value={totalAmount}
                    onChange={(e) => setTotalAmount(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 px-3.5 py-2"
                  />
                </div>
                {!editingItem && (
                  <div>
                    <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">
                      {isReceivable ? "Alınan Peşinat / Kapora (₺)" : "İlk Ödenen (₺)"}
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={initialPaid}
                      onChange={(e) => setInitialPaid(e.target.value)}
                      placeholder="0"
                      className="w-full rounded-lg border border-zinc-300 px-3.5 py-2"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">
                  Vade / Son Ödeme Tarihi
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 px-3.5 py-2"
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">Notlar</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 px-3.5 py-2"
                />
              </div>

              {!editingItem && dueDate && (
                <label className="flex items-center gap-2 text-[13px] text-zinc-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={addReminder}
                    onChange={(e) => setAddReminder(e.target.checked)}
                    className="rounded"
                  />
                  <span>Vade tarihine otomatik takvim hatırlatması ekle</span>
                </label>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-zinc-300 text-[13.5px] cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-zinc-900 text-white text-[13.5px] font-semibold cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Kaydediliyor..." : "Kaydet"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Partial Payment Add / Edit & History Modal */}
      {paymentTarget && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 overscroll-contain">
          <div className="relative w-full max-w-lg rounded-xl bg-white p-5 sm:p-6 shadow-2xl border border-zinc-200 max-h-[88dvh] overflow-y-auto overflow-x-hidden overscroll-contain">
            <div className="flex items-center justify-between pb-3.5 border-b border-zinc-200">
              <div>
                <span className="text-[11.5px] text-zinc-500 uppercase font-mono">
                  {paymentTarget.partyName}
                </span>
                <h3 className="font-display font-semibold text-[18px] text-zinc-900">
                  {paymentTarget.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPaymentTarget(null);
                  cancelEditPayment();
                }}
                className="p-1 text-zinc-400 hover:text-zinc-800 cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Balance summary */}
            <div className="mt-4 grid grid-cols-3 divide-x divide-zinc-200 rounded-lg border border-zinc-200 bg-zinc-50 text-center">
              <div className="p-2.5">
                <span className="text-[11px] text-zinc-500 block">Toplam</span>
                <span className="text-[14px] font-bold">{formatTL(paymentTarget.totalAmount)}</span>
              </div>
              <div className="p-2.5">
                <span className="text-[11px] text-zinc-500 block">
                  {isReceivable ? "Tahsil Edilen" : "Ödenen"}
                </span>
                <span className="text-[14px] font-bold text-emerald-700">
                  {formatTL(paymentTarget.paidAmount)}
                </span>
              </div>
              <div className="p-2.5">
                <span className="text-[11px] text-zinc-500 block">Kalan</span>
                <span className="text-[14px] font-bold text-amber-700">
                  {formatTL(paymentTarget.remainingAmount)}
                </span>
              </div>
            </div>

            {/* Add or Edit partial payment form */}
            {(paymentTarget.remainingAmount > 0 || editingPayment) && (
              <form
                onSubmit={handleSavePayment}
                className="mt-4 space-y-3 rounded-xl border border-zinc-200 bg-zinc-50/50 p-4"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-[13.5px] font-semibold flex items-center gap-1.5 text-zinc-900">
                      <CheckCircle2 className="size-4 text-emerald-700" />
                      <span>
                        {editingPayment
                          ? "Ödeme Kaydını Düzenle"
                          : isReceivable
                            ? "Tahsilat Girişi"
                            : "Ödeme Girişi"}
                      </span>
                    </h4>
                    {!editingPayment && (
                      <p className="text-[11.5px] text-zinc-500 mt-0.5">
                        {isReceivable
                          ? "Müşteriden şu an aldığınız tutarı aşağıdan seçin veya elle yazın."
                          : "Tedarikçiye şu an ödediğiniz tutarı aşağıdan seçin veya elle yazın."}
                      </p>
                    )}
                  </div>
                  {editingPayment && (
                    <button
                      type="button"
                      onClick={cancelEditPayment}
                      className="text-[12px] text-zinc-500 hover:text-zinc-900 underline cursor-pointer"
                    >
                      Vazgeç
                    </button>
                  )}
                </div>

                {!editingPayment && paymentTarget.remainingAmount > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setPayAmount(String(paymentTarget.remainingAmount))}
                      className={`px-3 py-2 rounded-lg border text-[12px] font-semibold text-left transition cursor-pointer ${
                        Number(payAmount) === paymentTarget.remainingAmount
                          ? "bg-emerald-700 border-emerald-700 text-white"
                          : "bg-white border-zinc-300 text-zinc-800 hover:bg-zinc-100"
                      }`}
                    >
                      <span className="block">Tamamını Kapat</span>
                      <span className={`text-[11px] font-normal ${Number(payAmount) === paymentTarget.remainingAmount ? "text-emerald-100" : "text-zinc-500"}`}>
                        {formatTL(paymentTarget.remainingAmount)}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPayAmount(String(Math.round((paymentTarget.remainingAmount / 2) * 100) / 100))
                      }
                      className={`px-3 py-2 rounded-lg border text-[12px] font-semibold text-left transition cursor-pointer ${
                        Number(payAmount) === Math.round((paymentTarget.remainingAmount / 2) * 100) / 100
                          ? "bg-zinc-900 border-zinc-900 text-white"
                          : "bg-white border-zinc-300 text-zinc-800 hover:bg-zinc-100"
                      }`}
                    >
                      <span className="block">Yarısını Gir (%50)</span>
                      <span className={`text-[11px] font-normal ${Number(payAmount) === Math.round((paymentTarget.remainingAmount / 2) * 100) / 100 ? "text-zinc-300" : "text-zinc-500"}`}>
                        {formatTL(Math.round((paymentTarget.remainingAmount / 2) * 100) / 100)}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPayAmount("")}
                      className={`px-3 py-2 rounded-lg border text-[12px] font-semibold text-left transition cursor-pointer ${
                        payAmount === "" || (Number(payAmount) !== paymentTarget.remainingAmount && Number(payAmount) !== Math.round((paymentTarget.remainingAmount / 2) * 100) / 100)
                          ? "bg-amber-50 border-amber-300 text-amber-900"
                          : "bg-white border-zinc-300 text-zinc-800 hover:bg-zinc-100"
                      }`}
                    >
                      <span className="block">Farklı Tutar Yaz</span>
                      <span className="text-[11px] font-normal text-zinc-500">Kısmi tutar gir</span>
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-zinc-700 mb-1">
                      {isReceivable ? "Alınan Tutar (₺) *" : "Ödenen Tutar (₺) *"}
                    </label>
                    <input
                      type="number"
                      required
                      min={0.01}
                      step="0.01"
                      placeholder={`Örn: ${paymentTarget.remainingAmount}`}
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-[13.5px] font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-zinc-700 mb-1">Ödeme Tarihi *</label>
                    <input
                      type="date"
                      required
                      value={payDate}
                      onChange={(e) => setPayDate(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-[13.5px]"
                    />
                  </div>
                </div>

                {!editingPayment && Number(payAmount) > 0 && (
                  <div className="rounded-lg bg-white border border-zinc-200 px-3 py-2 text-[12px] flex items-center justify-between">
                    <span className="text-zinc-600">Bu işlem sonrası kalacak bakiye:</span>
                    {paymentTarget.remainingAmount - Number(payAmount) <= 0 ? (
                      <strong className="text-emerald-700">0 ₺ (Hesap tamamen kapanacak)</strong>
                    ) : (
                      <strong className="text-amber-700">
                        {formatTL(paymentTarget.remainingAmount - Number(payAmount))}
                      </strong>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] text-zinc-600 mb-1">Yöntem</label>
                    <select
                      value={payMethod}
                      onChange={(e) => setPayMethod(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-[13.5px]"
                    >
                      <option value="Nakit">Nakit</option>
                      <option value="Havale/EFT">Havale / EFT</option>
                      <option value="Kredi Kartı">Kredi Kartı</option>
                      <option value="Çek/Senet">Çek / Senet</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[12px] text-zinc-600 mb-1">Açıklama</label>
                    <input
                      type="text"
                      value={payNote}
                      onChange={(e) => setPayNote(e.target.value)}
                      placeholder="Örn: 1. kısmi ödeme"
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-[13.5px]"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={paySaving}
                  className="w-full rounded-lg bg-emerald-700 hover:bg-emerald-800 py-2.5 text-[13.5px] font-semibold text-white transition cursor-pointer disabled:opacity-50"
                >
                  {paySaving
                    ? "Kaydediliyor..."
                    : editingPayment
                      ? "Değişiklikleri Kaydet"
                      : isReceivable
                        ? "Tahsilatı Kaydet"
                        : "Ödemeyi Kaydet"}
                </button>
              </form>
            )}

            {/* Payment history list with Edit & Delete */}
            <div className="mt-5">
              <h4 className="text-[12px] font-semibold text-zinc-500 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                <Clock className="size-3.5" />
                <span>Ödeme Tarihçesi ({paymentTarget.payments.length})</span>
              </h4>
              {paymentTarget.payments.length === 0 ? (
                <p className="text-[13px] text-zinc-500 py-4 text-center border border-zinc-200 rounded-lg">
                  Henüz ödeme hareketi girilmemiş.
                </p>
              ) : (
                <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-lg max-h-56 overflow-y-auto">
                  {paymentTarget.payments.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between px-3.5 py-2.5 text-[13px] bg-white"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-emerald-700">
                          +{formatTL(p.amount)}
                        </span>
                        <span className="text-zinc-600 ml-2 text-[12px]">
                          {formatTrDate(p.paymentDate)} · {p.paymentMethod}
                        </span>
                        {p.note && <p className="text-[11.5px] text-zinc-500 mt-0.5 truncate">{p.note}</p>}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEditPayment(p)}
                          className="p-1.5 text-zinc-600 hover:bg-zinc-100 rounded-md cursor-pointer"
                          title="Ödemeyi düzenle"
                        >
                          <Edit3 className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePayment(p.id, paymentTarget.id)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
                          title="Ödemeyi sil"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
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
              <strong>
                {deleteTarget.partyName} — {deleteTarget.title}
              </strong>{" "}
              kaydı ve tüm ödeme geçmişi silinecektir.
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
    </AdminLayout>
  );
}
