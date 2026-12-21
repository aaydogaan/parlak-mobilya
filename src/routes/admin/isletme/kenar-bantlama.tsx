import { useEffect, useMemo, useState } from "react";
import { createFileRoute, useBlocker } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  Download,
  Edit3,
  FileText,
  Plus,
  Printer,
  Ruler,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { notifyError, notifySuccess, notifyWarning } from "@/lib/admin/notify";
import { formatTrDate, useBizBundle, useBodyScrollLock } from "@/lib/admin/useBizBundle";
import {
  buildEdgeListPdf,
  edgeListFileName,
  edgeTotals,
  formatMeasure,
  formatMeters,
  type EdgeListDraft,
} from "@/lib/admin/edgeListPdf";
import {
  deleteBizEdgeListServerFn,
  getBizEdgeListsServerFn,
  saveBizEdgeListServerFn,
  type BizCustomer,
  type BizEdgeItem,
  type BizEdgeList,
  type BizEdgeUnit,
  type BizOrder,
} from "@/lib/server/business";

const START_ROWS = 10;
const MAX_ROWS = 700;
const EDGE_LABELS = ["1. boy", "1. en", "2. boy", "2. en"];

export const Route = createFileRoute("/admin/isletme/kenar-bantlama")({
  component: KenarBantlamaPage,
  head: () => ({
    meta: [
      { title: "Kenar Bantlama - Parlak İşletme Yönetimi" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

interface RowDraft {
  boy: string;
  en: string;
  adet: string;
  bant: BizEdgeItem["bant"];
}

function emptyRow(): RowDraft {
  return { boy: "", en: "", adet: "", bant: [false, false, false, false] };
}

function isEmptyRow(r: RowDraft): boolean {
  return !r.boy && !r.en && !r.adet && !r.bant.some(Boolean);
}

/** Boş ya da sıfır girilen ölçü "eksik" sayılır. */
function toNumber(s: string): number | null {
  const n = Number(s.replace(",", "."));
  return n > 0 ? n : null;
}

function toItems(rows: RowDraft[]): BizEdgeItem[] {
  return rows
    .filter((r) => !isEmptyRow(r))
    .map((r) => ({ boy: toNumber(r.boy), en: toNumber(r.en), adet: toNumber(r.adet), bant: r.bant }));
}

function localToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

async function downloadPdf(list: EdgeListDraft) {
  try {
    const doc = await buildEdgeListPdf(list);
    doc.save(edgeListFileName(list));
  } catch (err) {
    notifyError(err, "PDF oluşturulamadı.");
  }
}

async function openPdfForPrint(list: EdgeListDraft) {
  // Sekme, açılır pencere engeline takılmaması için tıklama anında açılır.
  const tab = window.open("", "_blank");
  if (!tab) {
    notifyWarning("Tarayıcınız yeni sekmeyi engelledi. PDF İndir düğmesini kullanabilirsiniz.");
    return;
  }
  try {
    const doc = await buildEdgeListPdf(list);
    doc.autoPrint();
    tab.location.href = String(doc.output("bloburl"));
  } catch (err) {
    tab.close();
    notifyError(err, "PDF oluşturulamadı.");
  }
}

function KenarBantlamaPage() {
  const { bundle } = useBizBundle();
  const [lists, setLists] = useState<BizEdgeList[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<BizEdgeList | "new" | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BizEdgeList | null>(null);
  const [deleting, setDeleting] = useState(false);

  useBodyScrollLock(Boolean(deleteTarget));

  useEffect(() => {
    getBizEdgeListsServerFn()
      .then(setLists)
      .catch((err) => notifyError(err, "Kenar bantlama listeleri yüklenemedi."))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("tr-TR");
    if (!q) return lists;
    return lists.filter((l) =>
      [l.customerName, l.pvcColor, l.notes].some((v) => v?.toLocaleLowerCase("tr-TR").includes(q)),
    );
  }, [lists, search]);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      setLists(await deleteBizEdgeListServerFn({ data: { id: deleteTarget.id } }));
      setDeleteTarget(null);
    } catch (err) {
      notifyError(err, "Liste silinemedi.");
    } finally {
      setDeleting(false);
    }
  }

  if (editing) {
    return (
      <EdgeListEditor
        key={editing === "new" ? "new" : editing.id}
        list={editing === "new" ? null : editing}
        defaultUnit={lists[0]?.unit ?? "mm"}
        customers={bundle.customers}
        orders={bundle.orders}
        onSaved={(next, saved) => {
          setLists(next);
          setEditing(saved);
        }}
        onClose={() => setEditing(null)}
      />
    );
  }

  return (
    <AdminLayout
      title="Kenar Bantlama"
      subtitle="Parça ölçüleri ve bant çekilecek kenarlar."
      actions={
        <button
          type="button"
          onClick={() => setEditing("new")}
          className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-[13.5px] font-semibold text-white hover:bg-zinc-800 transition cursor-pointer"
        >
          <Plus className="size-4" />
          <span>Yeni Liste</span>
        </button>
      }
    >
      <div className="bg-white rounded-xl p-3.5 border border-zinc-200 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Müşteri, PVC rengi veya açıklama ara..."
            className="w-full rounded-lg bg-zinc-50 border border-zinc-200 py-2 pl-9 pr-3.5 text-[13.5px] focus:bg-white focus:border-zinc-400 focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() =>
            downloadPdf({
              customerName: "",
              listDate: "",
              pvcColor: null,
              pvcThickness: null,
              unit: lists[0]?.unit ?? "mm",
              notes: null,
              items: [],
            })
          }
          className="px-3.5 py-2 rounded-lg text-[13px] font-medium border border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 cursor-pointer inline-flex items-center justify-center gap-1.5"
        >
          <FileText className="size-3.5" />
          <span>Boş Form İndir</span>
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl p-12 text-center text-zinc-500 border border-zinc-200">
          Yükleniyor...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center border border-zinc-200">
          <Ruler className="size-9 text-zinc-300 mx-auto mb-2.5" />
          <p className="text-[14.5px] font-medium text-zinc-600">
            {search ? "Aramaya uyan liste yok." : "Henüz kenar bantlama listesi yok."}
          </p>
        </div>
      ) : (
        <ul className="bg-white rounded-xl border border-zinc-200 divide-y divide-zinc-100">
          {filtered.map((l) => {
            const t = edgeTotals(l.items, l.unit);
            const pvc = [l.pvcColor, l.pvcThickness].filter(Boolean).join(" · ");
            return (
              <li key={l.id} className="p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                <button
                  type="button"
                  onClick={() => setEditing(l)}
                  className="flex-1 min-w-0 text-left cursor-pointer group"
                >
                  <span className="block font-semibold text-[14.5px] text-zinc-900 group-hover:underline truncate">
                    {l.customerName}
                  </span>
                  <span className="block text-[12.5px] text-zinc-500 truncate">
                    {[formatTrDate(l.listDate), pvc, l.notes].filter(Boolean).join(" · ")}
                  </span>
                </button>
                <span className="text-[13px] text-zinc-700 whitespace-nowrap">
                  {t.pieces} parça · <strong>{formatMeters(t.meters)}</strong> bant
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => downloadPdf(l)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 text-white text-[12.5px] font-medium hover:bg-zinc-800 cursor-pointer"
                  >
                    <Download className="size-3.5" />
                    <span>PDF İndir</span>
                  </button>
                  <IconButton label="Yazdır" onClick={() => openPdfForPrint(l)}>
                    <Printer className="size-3.5" />
                  </IconButton>
                  <IconButton label="Düzenle" onClick={() => setEditing(l)}>
                    <Edit3 className="size-3.5" />
                  </IconButton>
                  <IconButton label="Sil" danger onClick={() => setDeleteTarget(l)}>
                    <Trash2 className="size-3.5" />
                  </IconButton>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {deleteTarget && (
        <ConfirmModal
          title="Listeyi Kalıcı Olarak Sil?"
          confirmLabel={deleting ? "Siliniyor..." : "Evet, Kalıcı Sil"}
          disabled={deleting}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        >
          <strong>{deleteTarget.customerName}</strong> için {formatTrDate(deleteTarget.listDate)} tarihli kenar
          bantlama listesi silinecek. Bu işlem geri alınamaz.
        </ConfirmModal>
      )}
    </AdminLayout>
  );
}

function EdgeListEditor({
  list,
  defaultUnit,
  customers,
  orders,
  onSaved,
  onClose,
}: {
  list: BizEdgeList | null;
  defaultUnit: BizEdgeUnit;
  customers: BizCustomer[];
  orders: BizOrder[];
  onSaved: (lists: BizEdgeList[], saved: BizEdgeList) => void;
  onClose: () => void;
}) {
  const [customerName, setCustomerName] = useState(list?.customerName ?? "");
  const [orderId, setOrderId] = useState<number | null>(list?.orderId ?? null);
  const [listDate, setListDate] = useState(list?.listDate ?? localToday());
  const [pvcColor, setPvcColor] = useState(list?.pvcColor ?? "");
  const [pvcThickness, setPvcThickness] = useState(list?.pvcThickness ?? "");
  const [unit, setUnit] = useState<BizEdgeUnit>(list?.unit ?? defaultUnit);
  const [notes, setNotes] = useState(list?.notes ?? "");
  const [rows, setRows] = useState<RowDraft[]>(() => {
    const filled: RowDraft[] = (list?.items ?? []).map((i) => ({
      boy: formatMeasure(i.boy),
      en: formatMeasure(i.en),
      adet: formatMeasure(i.adet),
      bant: i.bant,
    }));
    const blanks = Math.max(1, START_ROWS - filled.length);
    return [...filled, ...Array.from({ length: blanks }, emptyRow)].slice(0, MAX_ROWS);
  });
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);

  // Kaydedilmemiş ölçüler varken menüden ya da sekmeyi kapatarak çıkışta sor.
  const blocker = useBlocker({
    shouldBlockFn: () => dirty,
    enableBeforeUnload: () => dirty,
    withResolver: true,
  });

  const items = useMemo(() => toItems(rows), [rows]);
  const totals = edgeTotals(items, unit);

  const trimmedName = customerName.trim();
  // Aynı isimde birden çok müşteri varsa kayıtlı bağlantı korunur, yoksa ilk eşleşen alınır.
  const matches = customers.filter((c) => c.name === trimmedName);
  const customer = matches.find((c) => c.id === list?.customerId) ?? matches[0] ?? null;
  const customerOrders = orders.filter(
    (o) =>
      o.id === orderId ||
      (!o.archived && trimmedName && (o.customerName === trimmedName || (customer && o.customerId === customer.id))),
  );

  function edit(fn: () => void) {
    fn();
    setDirty(true);
  }

  function updateRow(index: number, patch: Partial<RowDraft>) {
    edit(() =>
      setRows((prev) => {
        const next = prev.map((r, i) => (i === index ? { ...r, ...patch } : r));
        // Son satıra yazılınca altına yeni satır aç
        if (index === prev.length - 1 && !isEmptyRow(next[index]) && next.length < MAX_ROWS) next.push(emptyRow());
        return next;
      }),
    );
  }

  function handleMeasure(index: number, key: "boy" | "en" | "adet", raw: string) {
    const value = raw.replace(".", ",");
    const pattern = key === "adet" ? /^\d{0,4}$/ : /^\d{0,5}(,\d?)?$/;
    if (pattern.test(value)) updateRow(index, { [key]: value });
  }

  /** Enter: sıradaki ölçü hücresine geçer. */
  function handleEnter(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const cells = Array.from(document.querySelectorAll<HTMLInputElement>("[data-edge-cell]"));
    cells[cells.indexOf(e.currentTarget) + 1]?.focus();
  }

  const draft: EdgeListDraft = {
    customerName: trimmedName,
    listDate,
    pvcColor: pvcColor.trim() || null,
    pvcThickness: pvcThickness.trim() || null,
    unit,
    notes: notes.trim() || null,
    items,
  };

  async function handleSave() {
    if (trimmedName.length < 2) return notifyWarning("Müşterinin adını yazın.");
    if (!listDate) return notifyWarning("Tarih seçin.");
    if (items.length === 0) return notifyWarning("En az bir parça ölçüsü girin.");
    setSaving(true);
    try {
      const res = await saveBizEdgeListServerFn({
        data: { ...draft, id: list?.id, customerId: customer?.id ?? null, orderId },
      });
      setDirty(false);
      const saved = res.lists.find((l) => l.id === res.id);
      if (saved) onSaved(res.lists, saved);
      notifySuccess("Liste kaydedildi.");
    } catch (err) {
      notifyError(err, "Liste kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-[14px] focus:border-zinc-900 focus:outline-none";
  const labelClass = "block text-[12.5px] font-medium text-zinc-700 mb-1";
  const cellClass =
    "w-full min-w-0 rounded-md border border-zinc-300 bg-white px-1 sm:px-2 py-2 text-center text-[15px] tabular-nums focus:border-zinc-900 focus:outline-none";

  return (
    <AdminLayout
      title={list ? "Kenar Bantlama Listesi" : "Yeni Kenar Bantlama Listesi"}
      subtitle="Ölçüleri girin, bant çekilecek kenarları işaretleyin."
      actions={
        <button
          type="button"
          onClick={() => (dirty ? setConfirmClose(true) : onClose())}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-[13.5px] font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
        >
          <ArrowLeft className="size-4" />
          <span>Listelere Dön</span>
        </button>
      }
    >
      <div className="max-w-4xl">
        <div className="bg-white rounded-xl border border-zinc-200 p-4 sm:p-5 mb-4 grid grid-cols-2 sm:grid-cols-6 gap-3.5">
          <label className="col-span-2 sm:col-span-4">
            <span className={labelClass}>Müşterinin Adı Soyadı *</span>
            <input
              type="text"
              list="edge-customers"
              value={customerName}
              maxLength={160}
              onChange={(e) =>
                edit(() => {
                  setCustomerName(e.target.value);
                  setOrderId(null);
                })
              }
              placeholder="Kayıtlı müşteri seçin veya yazın"
              className={inputClass}
            />
            <datalist id="edge-customers">
              {customers
                .filter((c) => !c.archived)
                .map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.phone}
                  </option>
                ))}
            </datalist>
          </label>
          <label className="col-span-2">
            <span className={labelClass}>Tarih *</span>
            <input
              type="date"
              value={listDate}
              onChange={(e) => edit(() => setListDate(e.target.value))}
              className={inputClass}
            />
          </label>
          <label className="col-span-2">
            <span className={labelClass}>PVC Rengi</span>
            <input
              type="text"
              value={pvcColor}
              maxLength={120}
              onChange={(e) => edit(() => setPvcColor(e.target.value))}
              className={inputClass}
            />
          </label>
          <label>
            <span className={labelClass}>PVC Kalınlığı</span>
            <input
              type="text"
              value={pvcThickness}
              maxLength={60}
              onChange={(e) => edit(() => setPvcThickness(e.target.value))}
              placeholder="0,8 mm"
              className={inputClass}
            />
          </label>
          <label>
            <span className={labelClass}>Ölçü Birimi</span>
            <select
              value={unit}
              onChange={(e) => edit(() => setUnit(e.target.value as BizEdgeUnit))}
              className={inputClass}
            >
              <option value="mm">mm</option>
              <option value="cm">cm</option>
            </select>
          </label>
          <label className="col-span-2">
            <span className={labelClass}>Açıklama</span>
            <input
              type="text"
              value={notes}
              maxLength={300}
              onChange={(e) => edit(() => setNotes(e.target.value))}
              placeholder="Örn. mutfak alt dolaplar"
              className={inputClass}
            />
          </label>
          {customerOrders.length > 0 && (
            <label className="col-span-2 sm:col-span-6">
              <span className={labelClass}>Bağlı Sipariş</span>
              <select
                value={orderId ?? ""}
                onChange={(e) => edit(() => setOrderId(e.target.value ? Number(e.target.value) : null))}
                className={inputClass}
              >
                <option value="">Siparişe bağlama</option>
                {customerOrders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.productName}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        <div className="bg-white rounded-xl border border-zinc-200 overflow-hidden">
          <table className="w-full table-fixed border-collapse text-[13px]">
            <colgroup>
              <col className="w-8 sm:w-12" />
              <col />
              <col />
              <col className="w-[15%]" />
              <col className="w-9 sm:w-14" />
              <col className="w-9 sm:w-14" />
              <col className="w-9 sm:w-14" />
              <col className="w-9 sm:w-14" />
              <col className="hidden sm:table-column sm:w-11" />
            </colgroup>
            <thead>
              <tr className="text-[11px] font-semibold text-zinc-500">
                <th />
                <th colSpan={3} className="pt-3 pb-1.5">
                  Genel Özellikler ({unit})
                </th>
                <th colSpan={4} className="pt-3 pb-1.5">
                  Bantlama
                </th>
                <th className="hidden sm:table-cell" />
              </tr>
              <tr className="bg-zinc-900 text-white text-[12px] font-medium">
                <th className="py-2">No</th>
                <th>Boy</th>
                <th>En</th>
                <th>Adet</th>
                <th>Boy</th>
                <th>En</th>
                <th>Boy</th>
                <th>En</th>
                <th className="hidden sm:table-cell" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {rows.map((row, i) => (
                <tr key={i}>
                  <td className="text-center text-[12px] font-semibold text-zinc-500 tabular-nums">
                    {String(i + 1).padStart(2, "0")}
                  </td>
                  {(["boy", "en", "adet"] as const).map((key) => (
                    <td key={key} className="p-0.5 sm:p-1">
                      <input
                        data-edge-cell
                        type="text"
                        inputMode={key === "adet" ? "numeric" : "decimal"}
                        autoComplete="off"
                        aria-label={`${i + 1}. satır ${key}`}
                        value={row[key]}
                        onChange={(e) => handleMeasure(i, key, e.target.value)}
                        onKeyDown={handleEnter}
                        className={cellClass}
                      />
                    </td>
                  ))}
                  {EDGE_LABELS.map((label, b) => (
                    <td key={label} className="p-0">
                      <label className="flex h-11 items-center justify-center cursor-pointer">
                        <input
                          type="checkbox"
                          aria-label={`${i + 1}. satır ${label} bantlı`}
                          checked={row.bant[b]}
                          onChange={(e) => {
                            const bant: RowDraft["bant"] = [...row.bant];
                            bant[b] = e.target.checked;
                            updateRow(i, { bant });
                          }}
                          className="size-5 accent-zinc-900 cursor-pointer"
                        />
                      </label>
                    </td>
                  ))}
                  <td className="hidden sm:table-cell text-center">
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label={`${i + 1}. satırı sil`}
                      title="Satırı sil"
                      onClick={() =>
                        edit(() =>
                          setRows((prev) => {
                            const next = prev.filter((_, x) => x !== i);
                            return next.length ? next : [emptyRow()];
                          }),
                        )
                      }
                      className="p-1.5 text-zinc-400 hover:text-red-600 cursor-pointer"
                    >
                      <X className="size-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="sticky bottom-3 mt-4 bg-white rounded-xl border border-zinc-300 shadow-lg p-3 sm:px-4 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1 text-[13px] text-zinc-700">
            <span>
              {totals.pieces} parça · <strong>{formatMeters(totals.meters)}</strong> bant
            </span>
            {totals.incomplete > 0 && (
              <span className="block text-[12px] text-amber-700">
                {totals.incomplete} satırda boy, en veya adet eksik; bant toplamına katılmadı.
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openPdfForPrint(draft)}
              aria-label="Yazdır"
              title="Yazdır"
              className="p-2.5 rounded-lg border border-zinc-300 text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            >
              <Printer className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => downloadPdf(draft)}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-zinc-300 text-[13.5px] font-medium text-zinc-800 hover:bg-zinc-50 cursor-pointer"
            >
              <Download className="size-4" />
              <span>PDF İndir</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="flex-1 sm:flex-none px-5 py-2 rounded-lg bg-zinc-900 text-white text-[13.5px] font-semibold hover:bg-zinc-800 cursor-pointer disabled:opacity-50"
            >
              {saving ? "Kaydediliyor..." : "Kaydet"}
            </button>
          </div>
        </div>
      </div>

      {(confirmClose || blocker.status === "blocked") && (
        <ConfirmModal
          title="Kaydetmeden Çıkılsın mı?"
          confirmLabel="Kaydetmeden Çık"
          onConfirm={() => (blocker.status === "blocked" ? blocker.proceed() : onClose())}
          onCancel={() => {
            setConfirmClose(false);
            if (blocker.status === "blocked") blocker.reset();
          }}
        >
          Bu listede kaydedilmemiş değişiklikler var. Çıkarsanız kaybolacak.
        </ConfirmModal>
      )}
    </AdminLayout>
  );
}

function IconButton({
  label,
  danger,
  onClick,
  children,
}: {
  label: string;
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`p-2 rounded-lg border border-zinc-200 cursor-pointer ${
        danger ? "text-red-600 hover:bg-red-50" : "text-zinc-600 hover:bg-zinc-100"
      }`}
    >
      {children}
    </button>
  );
}

function ConfirmModal({
  title,
  confirmLabel,
  disabled,
  onConfirm,
  onCancel,
  children,
}: {
  title: string;
  confirmLabel: string;
  disabled?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl border border-zinc-200 text-center"
      >
        <div className="mx-auto size-11 rounded-full bg-red-50 text-red-600 flex items-center justify-center mb-3">
          <AlertTriangle className="size-5" />
        </div>
        <h3 className="font-display font-semibold text-[18px] text-zinc-900">{title}</h3>
        <p className="mt-2 text-[13.5px] text-zinc-600">{children}</p>
        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-lg border border-zinc-300 py-2 text-[13.5px] font-medium text-zinc-700 cursor-pointer"
          >
            Vazgeç
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={onConfirm}
            className="flex-1 rounded-lg bg-red-600 py-2 text-[13.5px] font-semibold text-white hover:bg-red-700 cursor-pointer disabled:opacity-50"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
