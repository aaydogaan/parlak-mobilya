import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { formatTL, useBizBundle } from "@/lib/admin/useBizBundle";
import {
  archiveBizSupplierServerFn,
  deleteBizSupplierServerFn,
  saveBizSupplierServerFn,
  type BizSupplier,
} from "@/lib/server/business";
import { AlertTriangle, Archive, Building2, ChevronLeft, ChevronRight, Edit3, Phone, Plus, Search, Trash2, X } from "lucide-react";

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
  const [deleteTarget, setDeleteTarget] = useState<BizSupplier | null>(null);
  const [page, setPage] = useState(1);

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
    return {
      total: payables.reduce((sum, p) => sum + p.totalAmount, 0),
      paid: payables.reduce((sum, p) => sum + p.paidAmount, 0),
      remaining: payables.reduce((sum, p) => sum + p.remainingAmount, 0),
    };
  }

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
      alert(err?.message || "Tedarikçi kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(s: BizSupplier) {
    try {
      const next = await archiveBizSupplierServerFn({ data: { id: s.id, archived: !s.archived } });
      setBundle(next);
    } catch (err: any) {
      alert(err?.message || "İşlem başarısız.");
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      const next = await deleteBizSupplierServerFn({ data: { id: deleteTarget.id } });
      setBundle(next);
      setDeleteTarget(null);
    } catch (err: any) {
      alert(err?.message || "Tedarikçi silinemedi.");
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

      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-lg rounded-[24px] bg-white p-6 shadow-2xl border border-black/10">
            <div className="flex items-center justify-between pb-4 border-b border-black/10">
              <h3 className="font-display font-bold text-[19px]">
                {editing ? "Tedarikçiyi Düzenle" : "Yeni Tedarikçi Ekle"}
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
              <div>
                <label className="block text-[12.5px] font-medium text-black/65 mb-1">Firma / Kişi Adı *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-[14px] border border-black/15 px-3.5 py-2.5"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12.5px] font-medium text-black/65 mb-1">Yetkili Kişi</label>
                  <input
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="w-full rounded-[14px] border border-black/15 px-3.5 py-2.5"
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-medium text-black/65 mb-1">Telefon</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-[14px] border border-black/15 px-3.5 py-2.5"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[12.5px] font-medium text-black/65 mb-1">E-posta</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-[14px] border border-black/15 px-3.5 py-2.5"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-medium text-black/65 mb-1">Adres</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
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
