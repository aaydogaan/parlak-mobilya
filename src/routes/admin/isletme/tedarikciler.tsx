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
import { AlertTriangle, Archive, Building2, Mail, MapPin, Phone, Plus, Search, Trash2, X } from "lucide-react";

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
        <div className="bg-white rounded-[22px] p-12 text-center text-black/50 border border-black/5">
          Yükleniyor...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-[22px] p-12 text-center border border-black/5">
          <Building2 className="size-10 text-black/20 mx-auto mb-3" />
          <p className="text-[15px] font-medium text-black/70">Kayıtlı tedarikçi bulunamadı.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((s) => {
            const st = getSupplierPayable(s);
            return (
              <div
                key={s.id}
                className="bg-white rounded-[22px] border border-black/5 p-5 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-[17px] font-display font-bold text-[#09090b]">{s.name}</h3>
                      {s.contactName && (
                        <span className="text-[12.5px] text-black/55">Yetkili: {s.contactName}</span>
                      )}
                    </div>
                    {st.remaining > 0 && (
                      <span className="px-2.5 py-1 rounded-full bg-red-50 text-red-700 text-[11.5px] font-semibold">
                        {formatTL(st.remaining)} Borç
                      </span>
                    )}
                  </div>

                  <div className="mt-3 space-y-1.5 text-[13px] text-black/65">
                    {s.phone && (
                      <a
                        href={`tel:${s.phone.replace(/\s+/g, "")}`}
                        className="inline-flex items-center gap-2 text-emerald-700 font-medium hover:underline"
                      >
                        <Phone className="size-3.5" />
                        <span>{s.phone}</span>
                      </a>
                    )}
                    {s.email && (
                      <div className="flex items-center gap-2">
                        <Mail className="size-3.5 text-black/40" />
                        <span>{s.email}</span>
                      </div>
                    )}
                    {s.address && (
                      <div className="flex items-start gap-2">
                        <MapPin className="size-3.5 text-black/40 shrink-0 mt-0.5" />
                        <span>{s.address}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-black/5 flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(s)}
                    className="px-3.5 py-1.5 rounded-full border border-black/10 text-[12.5px] hover:bg-black/5 cursor-pointer"
                  >
                    Düzenle
                  </button>
                  <button
                    type="button"
                    onClick={() => handleArchive(s)}
                    className="p-2 rounded-full border border-black/10 text-black/50 hover:text-black cursor-pointer"
                    title={s.archived ? "Arşivden Çıkar" : "Arşivle"}
                  >
                    <Archive className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(s)}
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
