import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { formatTL, formatTrDate, useBizBundle } from "@/lib/admin/useBizBundle";
import {
  archiveBizCustomerServerFn,
  saveBizCustomerServerFn,
  type BizCustomer,
} from "@/lib/server/business";
import { Archive, Mail, MapPin, Phone, Plus, Search, User, X } from "lucide-react";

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

  function getCustomerStats(c: BizCustomer) {
    const orders = bundle.orders.filter(
      (o) => !o.archived && (o.customerId === c.id || o.customerName === c.name),
    );
    const receivables = bundle.receivables.filter(
      (r) => !r.archived && (r.customerId === c.id || r.partyName === c.name),
    );
    const totalSales = receivables.reduce((s, r) => s + r.totalAmount, 0);
    const totalPaid = receivables.reduce((s, r) => s + r.paidAmount, 0);
    const remaining = receivables.reduce((s, r) => s + r.remainingAmount, 0);
    return { orders, receivables, totalSales, totalPaid, remaining };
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
      alert(err?.message || "Müşteri kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(c: BizCustomer) {
    try {
      const next = await archiveBizCustomerServerFn({ data: { id: c.id, archived: !c.archived } });
      setBundle(next);
    } catch (err: any) {
      alert(err?.message || "İşlem başarısız.");
    }
  }

  const detailStats = detailCustomer ? getCustomerStats(detailCustomer) : null;

  return (
    <AdminLayout
      title="Müşteriler & Cari Hesaplar"
      subtitle="Müşteri iletişim bilgileri, geçmiş siparişler, tahsilatlar ve açık alacak bakiyeleri."
      actions={
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-full bg-black px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-zinc-800 transition shadow-sm cursor-pointer"
        >
          <Plus className="size-4" />
          <span>Yeni Müşteri Ekle</span>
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
            placeholder="Müşteri adı, telefon veya adres ara..."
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
          <span>{showArchived ? "Arşivdeki Müşteriler" : "Arşivi Göster"}</span>
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-[22px] p-12 text-center text-black/50 border border-black/5">
          Yükleniyor...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-[22px] p-12 text-center border border-black/5">
          <User className="size-10 text-black/20 mx-auto mb-3" />
          <p className="text-[15px] font-medium text-black/70">Kayıtlı müşteri bulunamadı.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((c) => {
            const st = getCustomerStats(c);
            return (
              <div
                key={c.id}
                className="bg-white rounded-[22px] border border-black/5 p-5 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-[17px] font-display font-bold text-[#09090b]">{c.name}</h3>
                    {st.remaining > 0 && (
                      <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 text-[11.5px] font-semibold">
                        {formatTL(st.remaining)} Alacak
                      </span>
                    )}
                  </div>

                  <div className="mt-3 space-y-1.5 text-[13px] text-black/65">
                    <a
                      href={`tel:${c.phone.replace(/\s+/g, "")}`}
                      className="inline-flex items-center gap-2 text-emerald-700 font-medium hover:underline"
                    >
                      <Phone className="size-3.5" />
                      <span>{c.phone}</span>
                    </a>
                    {c.email && (
                      <div className="flex items-center gap-2">
                        <Mail className="size-3.5 text-black/40" />
                        <span className="truncate">{c.email}</span>
                      </div>
                    )}
                    {c.address && (
                      <div className="flex items-start gap-2">
                        <MapPin className="size-3.5 text-black/40 shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{c.address}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 rounded-[14px] bg-[#f7f6f1] p-3 text-center">
                    <div>
                      <span className="text-[11px] text-black/50 block">Toplam İşlem</span>
                      <span className="text-[13.5px] font-bold">{formatTL(st.totalSales)}</span>
                    </div>
                    <div>
                      <span className="text-[11px] text-black/50 block">Tahsil Edilen</span>
                      <span className="text-[13.5px] font-bold text-emerald-700">
                        {formatTL(st.totalPaid)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-black/5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setDetailCustomer(c)}
                    className="px-4 py-1.5 rounded-full bg-black text-white text-[12.5px] font-medium hover:bg-zinc-800 cursor-pointer"
                  >
                    Cari Hesap / Geçmiş
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(c)}
                      className="px-3 py-1.5 rounded-full border border-black/10 text-[12.5px] hover:bg-black/5 cursor-pointer"
                    >
                      Düzenle
                    </button>
                    <button
                      type="button"
                      onClick={() => handleArchive(c)}
                      className="p-2 rounded-full border border-black/10 text-black/50 hover:text-black cursor-pointer"
                      title={c.archived ? "Arşivden Çıkar" : "Arşivle"}
                    >
                      <Archive className="size-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-lg rounded-[24px] bg-white p-6 shadow-2xl border border-black/10">
            <div className="flex items-center justify-between pb-4 border-b border-black/10">
              <h3 className="font-display font-bold text-[19px]">
                {editing ? "Müşteriyi Düzenle" : "Yeni Müşteri Ekle"}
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
                <label className="block text-[12.5px] font-medium text-black/65 mb-1">Ad Soyad *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-[14px] border border-black/15 px-3.5 py-2.5"
                />
              </div>
              <div>
                <label className="block text-[12.5px] font-medium text-black/65 mb-1">Telefon *</label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-[14px] border border-black/15 px-3.5 py-2.5"
                />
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
                <label className="block text-[12.5px] font-medium text-black/65 mb-1">Özel Notlar</label>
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

      {/* Customer Cari Detail Modal */}
      {detailCustomer && detailStats && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="relative w-full max-w-2xl rounded-[24px] bg-white p-6 sm:p-7 shadow-2xl border border-black/10 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-black/10">
              <div>
                <h3 className="font-display font-bold text-[20px]">{detailCustomer.name}</h3>
                <p className="text-[13px] text-black/55">{detailCustomer.phone}</p>
              </div>
              <button
                type="button"
                onClick={() => setDetailCustomer(null)}
                className="p-1.5 text-black/40 hover:text-black cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3 rounded-[16px] bg-[#f7f6f1] p-4 text-center">
              <div>
                <span className="text-[11.5px] text-black/50 block">Toplam Satış / Alacak</span>
                <span className="text-[16px] font-bold">{formatTL(detailStats.totalSales)}</span>
              </div>
              <div>
                <span className="text-[11.5px] text-black/50 block">Alınan Ödemeler</span>
                <span className="text-[16px] font-bold text-emerald-700">
                  {formatTL(detailStats.totalPaid)}
                </span>
              </div>
              <div>
                <span className="text-[11.5px] text-black/50 block">Kalan Alacak</span>
                <span className="text-[16px] font-bold text-amber-700">
                  {formatTL(detailStats.remaining)}
                </span>
              </div>
            </div>

            {detailCustomer.notes && (
              <div className="mt-4 rounded-[14px] bg-amber-50/70 border border-amber-200/70 p-3 text-[13px] text-amber-950">
                <strong>Not:</strong> {detailCustomer.notes}
              </div>
            )}

            <div className="mt-5 space-y-4 max-h-80 overflow-y-auto pr-1">
              <div>
                <h4 className="text-[12.5px] font-semibold text-black/55 uppercase tracking-wider mb-2">
                  Siparişler ({detailStats.orders.length})
                </h4>
                {detailStats.orders.length === 0 ? (
                  <p className="text-[13px] text-black/45">Sipariş kaydı yok.</p>
                ) : (
                  <div className="space-y-2">
                    {detailStats.orders.map((o) => (
                      <div
                        key={o.id}
                        className="flex items-center justify-between rounded-[14px] bg-[#f7f6f1] px-4 py-2.5 text-[13px]"
                      >
                        <div>
                          <span className="font-semibold">{o.productName}</span>
                          <span className="text-black/50 block text-[12px]">
                            Durum: {o.status} · Teslimat: {formatTrDate(o.deliveryDate)}
                          </span>
                        </div>
                        <span className="font-bold">{formatTL(o.totalAmount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h4 className="text-[12.5px] font-semibold text-black/55 uppercase tracking-wider mb-2">
                  Alacak & Tahsilat Hareketleri ({detailStats.receivables.length})
                </h4>
                {detailStats.receivables.length === 0 ? (
                  <p className="text-[13px] text-black/45">Alacak hareketi yok.</p>
                ) : (
                  <div className="space-y-2">
                    {detailStats.receivables.map((r) => (
                      <div key={r.id} className="rounded-[14px] border border-black/10 p-3 text-[13px]">
                        <div className="flex items-center justify-between font-semibold">
                          <span>{r.title}</span>
                          <span>
                            {formatTL(r.paidAmount)} / {formatTL(r.totalAmount)}
                          </span>
                        </div>
                        {r.payments.length > 0 && (
                          <div className="mt-2 pt-2 border-t border-black/5 space-y-1 text-[12px] text-black/65">
                            {r.payments.map((p) => (
                              <div key={p.id} className="flex justify-between">
                                <span>
                                  {formatTrDate(p.paymentDate)} · {p.paymentMethod}
                                </span>
                                <span className="text-emerald-700 font-semibold">
                                  +{formatTL(p.amount)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
