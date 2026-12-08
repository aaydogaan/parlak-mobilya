import { useEffect, useMemo, useState } from "react";
import { notifyError } from "@/lib/admin/notify";
import { createFileRoute } from "@tanstack/react-router";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { formatTrDate, todayIso, useBizBundle, useBodyScrollLock } from "@/lib/admin/useBizBundle";
import { getTurkishSpecialDays, type SpecialDayItem } from "@/lib/admin/specialDaysTr";
import {
  archiveBizCalendarEventServerFn,
  deleteBizCalendarEventServerFn,
  saveBizCalendarEventServerFn,
  toggleBizCalendarEventServerFn,
  type BizCalendarCategory,
  type BizCalendarEvent,
  type BizPriority,
  type BizRecurrence,
} from "@/lib/server/business";
import {
  Bell,
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Repeat,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";

export const Route = createFileRoute("/admin/isletme/takvim")({
  component: BizGenelTakvimPage,
  head: () => ({
    meta: [
      { title: "Genel Takvim & Hatırlatmalar - Parlak İşletme Yönetimi" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

const CATEGORIES: Array<{
  id: BizCalendarCategory;
  badgeClass: string;
  dotClass: string;
}> = [
  { id: "Müşteri Görüşmesi", badgeClass: "bg-blue-50 text-blue-700 border-blue-200", dotClass: "bg-blue-500" },
  { id: "Ürün Teslimatı", badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200", dotClass: "bg-emerald-500" },
  { id: "Ödeme / Tahsilat", badgeClass: "bg-amber-50 text-amber-800 border-amber-200", dotClass: "bg-amber-500" },
  { id: "Sipariş Takibi", badgeClass: "bg-purple-50 text-purple-700 border-purple-200", dotClass: "bg-purple-500" },
  { id: "Önemli Hatırlatma", badgeClass: "bg-red-50 text-red-700 border-red-200", dotClass: "bg-red-500" },
  { id: "Genel Not", badgeClass: "bg-zinc-100 text-zinc-800 border-zinc-200", dotClass: "bg-zinc-500" },
];

const MONTHS_TR = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
];
const DAYS_SHORT = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

function getCategoryStyle(cat: string) {
  return CATEGORIES.find((c) => c.id === cat) ?? CATEGORIES[5];
}

function toIsoDate(year: number, monthZero: number, day: number): string {
  const m = String(monthZero + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

function BizGenelTakvimPage() {
  const { bundle, setBundle } = useBizBundle();
  const today = todayIso();

  const [cursorDate, setCursorDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [viewMode, setViewMode] = useState<"month" | "day" | "agenda">("month");
  const [enabledCats, setEnabledCats] = useState<Set<BizCalendarCategory>>(
    () => new Set(CATEGORIES.map((c) => c.id)),
  );
  const [search, setSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  useBodyScrollLock(modalOpen);
  const [editing, setEditing] = useState<BizCalendarEvent | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [eventDate, setEventDate] = useState(today);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("");
  const [category, setCategory] = useState<BizCalendarCategory>("Genel Not");
  const [priority, setPriority] = useState<BizPriority>("normal");
  const [customerId, setCustomerId] = useState("");
  const [recurrence, setRecurrence] = useState<BizRecurrence>("none");
  const [saving, setSaving] = useState(false);

  const [notifPerm, setNotifPerm] = useState<string>(() =>
    typeof Notification !== "undefined" ? Notification.permission : "unsupported",
  );

  // Check for today's reminders if browser notifications are enabled
  useEffect(() => {
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const dueToday = bundle.events.filter(
      (e) => !e.archived && !e.completed && e.eventDate === today,
    );
    const notifiedKey = `pm_notified_${today}`;
    if (dueToday.length > 0 && !sessionStorage.getItem(notifiedKey)) {
      sessionStorage.setItem(notifiedKey, "1");
      new Notification("Parlak Mobilya Hatırlatma", {
        body: `Bugün için ${dueToday.length} adet planlı iş/hatırlatma bulunuyor: ${dueToday[0].title}`,
      });
    }
  }, [bundle.events, today]);

  const year = cursorDate.getFullYear();
  const month = cursorDate.getMonth();

  const specialDaysMap = useMemo(() => {
    const map = new Map<string, SpecialDayItem[]>();
    for (const y of [year - 1, year, year + 1]) {
      for (const sd of getTurkishSpecialDays(y)) {
        const list = map.get(sd.date) ?? [];
        list.push(sd);
        map.set(sd.date, list);
      }
    }
    return map;
  }, [year]);

  const upcomingSpecialDays = useMemo(() => {
    const nowYear = new Date().getFullYear();
    const all = [...getTurkishSpecialDays(nowYear), ...getTurkishSpecialDays(nowYear + 1)];
    const todayDate = new Date(`${today}T12:00:00Z`);
    return all
      .map((sd) => {
        const d = new Date(`${sd.date}T12:00:00Z`);
        const daysLeft = Math.round((d.getTime() - todayDate.getTime()) / 86400000);
        return { ...sd, daysLeft };
      })
      .filter((sd) => sd.daysLeft >= 0 && sd.daysLeft <= 60)
      .slice(0, 5);
  }, [today]);

  async function scheduleSocialPostReminder(sd: SpecialDayItem) {
    const d = new Date(`${sd.date}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() - 2);
    const remindDate = d.toISOString().slice(0, 10);
    const targetDate = remindDate >= today ? remindDate : today;
    try {
      const next = await saveBizCalendarEventServerFn({
        data: {
          title: `Sosyal Medya Postu: ${sd.title}`,
          description: `${formatTrDate(sd.date)} tarihli ${sd.title} için görsel/post tasarımı hazırlanacak.`,
          eventDate: targetDate,
          startTime: "10:00",
          category: "Önemli Hatırlatma",
          priority: "high",
          recurrence: "none",
          completed: false,
        },
      });
      setBundle(next);
      setSelectedDate(targetDate);
    } catch (err: any) {
      notifyError(err, "Hatırlatma eklenemedi.");
    }
  }

  // Build 42-cell Monday-first calendar grid
  const monthCells = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();

    const cells: Array<{ date: string; day: number; inMonth: boolean }> = [];
    for (let i = startOffset - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const pm = month === 0 ? 11 : month - 1;
      const py = month === 0 ? year - 1 : year;
      cells.push({ date: toIsoDate(py, pm, d), day: d, inMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ date: toIsoDate(year, month, d), day: d, inMonth: true });
    }
    while (cells.length < 42) {
      const d = cells.length - (startOffset + daysInMonth) + 1;
      const nm = month === 11 ? 0 : month + 1;
      const ny = month === 11 ? year + 1 : year;
      cells.push({ date: toIsoDate(ny, nm, d), day: d, inMonth: false });
    }
    return cells;
  }, [year, month]);

  const filteredEvents = useMemo(() => {
    return bundle.events.filter((ev) => {
      if (showArchived ? !ev.archived : ev.archived) return false;
      if (!enabledCats.has(ev.category)) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          ev.title.toLowerCase().includes(q) ||
          (ev.description || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [bundle.events, showArchived, enabledCats, search]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, BizCalendarEvent[]>();
    for (const ev of filteredEvents) {
      const arr = map.get(ev.eventDate) ?? [];
      arr.push(ev);
      map.set(ev.eventDate, arr);
    }
    return map;
  }, [filteredEvents]);

  const upcomingReminders = useMemo(() => {
    return filteredEvents
      .filter((e) => !e.completed)
      .sort((a, b) => a.eventDate.localeCompare(b.eventDate))
      .slice(0, 8);
  }, [filteredEvents]);

  const selectedDayEvents = eventsByDate.get(selectedDate) ?? [];

  function openCreateForDate(dateStr: string) {
    setEditing(null);
    setTitle("");
    setDescription("");
    setEventDate(dateStr);
    setStartTime("09:00");
    setEndTime("");
    setCategory("Genel Not");
    setPriority("normal");
    setCustomerId("");
    setRecurrence("none");
    setModalOpen(true);
  }

  function openEdit(ev: BizCalendarEvent) {
    setEditing(ev);
    setTitle(ev.title);
    setDescription(ev.description || "");
    setEventDate(ev.eventDate);
    setStartTime(ev.startTime || "");
    setEndTime(ev.endTime || "");
    setCategory(ev.category);
    setPriority(ev.priority);
    setCustomerId(ev.customerId ? String(ev.customerId) : "");
    setRecurrence(ev.recurrence);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const next = await saveBizCalendarEventServerFn({
        data: {
          id: editing?.id,
          title: title.trim(),
          description: description.trim() || null,
          eventDate,
          startTime: startTime || null,
          endTime: endTime || null,
          category,
          priority,
          customerId: customerId ? Number(customerId) : null,
          recurrence,
          completed: editing?.completed ?? false,
        },
      });
      setBundle(next);
      setModalOpen(false);
    } catch (err: any) {
      notifyError(err, "Etkinlik kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(ev: BizCalendarEvent) {
    try {
      const next = await toggleBizCalendarEventServerFn({
        data: { id: ev.id, completed: !ev.completed },
      });
      setBundle(next);
    } catch (err: any) {
      notifyError(err, "Durum güncellenemedi.");
    }
  }

  async function handleArchive(ev: BizCalendarEvent) {
    try {
      const next = await archiveBizCalendarEventServerFn({
        data: { id: ev.id, archived: !ev.archived },
      });
      setBundle(next);
    } catch (err: any) {
      notifyError(err, "Arşivlenemedi.");
    }
  }

  async function handleDelete(ev: BizCalendarEvent) {
    try {
      const next = await deleteBizCalendarEventServerFn({ data: { id: ev.id } });
      setBundle(next);
    } catch (err: any) {
      notifyError(err, "Silinemedi.");
    }
  }

  async function requestNotifications() {
    if (typeof Notification === "undefined") return;
    const perm = await Notification.requestPermission();
    setNotifPerm(perm);
  }

  return (
    <AdminLayout
      title="Genel Takvim & Ajanda"
      subtitle="İşletmenizin günlük ajandası: teslimatlar, müşteri görüşmeleri, tekrarlayan hatırlatmalar ve serbest notlar."
      actions={
        <div className="flex items-center gap-2.5">
          {notifPerm !== "granted" && notifPerm !== "unsupported" && (
            <button
              type="button"
              onClick={requestNotifications}
              className="inline-flex items-center gap-1.5 rounded-full border border-black/15 bg-white px-4 py-2 text-[13px] font-medium hover:bg-black/5 cursor-pointer"
            >
              <Bell className="size-4 text-amber-600" />
              <span>Bildirimleri Aç</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => openCreateForDate(selectedDate)}
            className="inline-flex items-center gap-2 rounded-full bg-blue-600 hover:bg-blue-700 px-5 py-2.5 text-[14px] font-semibold text-white transition shadow-sm cursor-pointer"
          >
            <Plus className="size-4" />
            <span>Etkinlik / Not Ekle</span>
          </button>
        </div>
      }
    >
      {/* On mobile: Calendar & Agenda first (order-1), Categories/Special Days/Reminders below (order-2) */}
      <div className="grid grid-cols-1 xl:grid-cols-[290px_1fr] gap-6 items-start">
        {/* LEFT SIDEBAR: Mini Calendar + Categories + Reminders */}
        <div className="order-2 xl:order-1 space-y-5">
          {/* Mini Month Calendar */}
          <div className="bg-white rounded-[20px] border border-black/5 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="font-display font-semibold text-[15px]">
                {MONTHS_TR[month]} {year}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCursorDate(new Date(year, month - 1, 1))}
                  className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setCursorDate(new Date(year, month + 1, 1))}
                  className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 text-center text-[11px] font-medium text-black/45 mb-1">
              {DAYS_SHORT.map((d) => (
                <div key={d} className="py-1">
                  {d.slice(0, 2)}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-0.5 text-center text-[12.5px]">
              {monthCells.map((cell) => {
                const isSelected = cell.date === selectedDate;
                const isToday = cell.date === today;
                const hasEvents = (eventsByDate.get(cell.date)?.length ?? 0) > 0;

                return (
                  <button
                    key={cell.date}
                    type="button"
                    onClick={() => {
                      setSelectedDate(cell.date);
                    }}
                    className={`relative py-1.5 rounded-lg transition cursor-pointer ${
                      isSelected
                        ? "bg-blue-600 text-white font-semibold"
                        : isToday
                          ? "bg-blue-50 text-blue-700 font-semibold"
                          : cell.inMonth
                            ? "text-[#09090b] hover:bg-black/5"
                            : "text-black/25"
                    }`}
                  >
                    {cell.day}
                    {hasEvents && (
                      <span
                        className={`block mx-auto mt-0.5 size-1 rounded-full ${
                          isSelected ? "bg-white" : "bg-blue-600"
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Categories Filter */}
          <div className="bg-white rounded-[20px] border border-black/5 p-4 shadow-sm">
            <span className="text-[12px] font-semibold text-black/50 uppercase tracking-wider block mb-3">
              Kategoriler
            </span>
            <div className="space-y-2">
              {CATEGORIES.map((cat) => {
                const checked = enabledCats.has(cat.id);
                return (
                  <label
                    key={cat.id}
                    className="flex items-center gap-2.5 text-[13px] text-black/75 cursor-pointer select-none"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        setEnabledCats((prev) => {
                          const next = new Set(prev);
                          if (next.has(cat.id)) next.delete(cat.id);
                          else next.add(cat.id);
                          return next;
                        });
                      }}
                      className="rounded accent-blue-600"
                    />
                    <span className={`size-2 rounded-full ${cat.dotClass}`} />
                    <span>{cat.id}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Upcoming Special Days (Social Media Helper) */}
          <div className="bg-white rounded-[20px] border border-black/5 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="font-display font-semibold text-[14.5px] flex items-center gap-1.5">
                <Sparkles className="size-4 text-purple-600" />
                <span>Özel Günler (Sosyal Medya)</span>
              </span>
            </div>
            {upcomingSpecialDays.length === 0 ? (
              <p className="text-[12px] text-black/45 py-2">Yaklaşan özel gün yok.</p>
            ) : (
              <div className="space-y-2">
                {upcomingSpecialDays.map((sd) => (
                  <div
                    key={`${sd.date}-${sd.title}`}
                    className="rounded-xl border border-purple-100 bg-purple-50/40 p-2.5 text-[12px]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-zinc-900 leading-snug">{sd.title}</span>
                      <span className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 text-[10px] font-bold shrink-0">
                        {sd.daysLeft === 0 ? "Bugün" : `${sd.daysLeft} gün`}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between">
                      <span className="text-[11px] text-zinc-500">{formatTrDate(sd.date)}</span>
                      <button
                        type="button"
                        onClick={() => scheduleSocialPostReminder(sd)}
                        className="text-[11px] font-semibold text-purple-700 hover:underline cursor-pointer"
                      >
                        + 2 Gün Önceye Hatırlat
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Reminder List (Inspired by SS1 Reminder Card) */}
          <div className="bg-white rounded-[20px] border border-black/5 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="font-display font-semibold text-[15px]">Hatırlatmalar</span>
              <span className="text-[11.5px] text-black/45">{upcomingReminders.length} aktif</span>
            </div>
            {upcomingReminders.length === 0 ? (
              <p className="text-[12.5px] text-black/45 py-4 text-center">
                Bekleyen hatırlatma yok.
              </p>
            ) : (
              <div className="space-y-2.5">
                {upcomingReminders.map((ev) => {
                  const style = getCategoryStyle(ev.category);
                  const isOverdue = ev.eventDate < today;
                  return (
                    <div
                      key={ev.id}
                      onClick={() => {
                        setSelectedDate(ev.eventDate);
                        openEdit(ev);
                      }}
                      className="rounded-[14px] border border-black/8 p-3 hover:bg-[#f7f6f1] transition cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[13px] font-semibold text-[#09090b] leading-snug">
                          {ev.title}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${style.badgeClass}`}
                        >
                          {ev.category.split(" ")[0]}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-2 text-[11.5px]">
                        <span className={isOverdue ? "text-red-600 font-semibold" : "text-black/50"}>
                          {formatTrDate(ev.eventDate)}
                          {isOverdue ? " (Gecikti)" : ""}
                        </span>
                        {ev.startTime && <span className="text-black/45">· {ev.startTime}</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT MAIN CALENDAR AREA */}
        <div className="order-1 xl:order-2 bg-white rounded-xl border border-zinc-200 p-4 sm:p-6">
          {/* Top Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-black/8">
            <div className="flex items-center gap-3">
              <h2 className="font-display font-bold text-[20px] text-[#09090b]">
                {MONTHS_TR[month]} {year}
              </h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCursorDate(new Date(year, month - 1, 1))}
                  className="p-1.5 rounded-lg border border-black/10 hover:bg-black/5 cursor-pointer"
                >
                  <ChevronLeft className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const now = new Date();
                    setCursorDate(new Date(now.getFullYear(), now.getMonth(), 1));
                    setSelectedDate(today);
                  }}
                  className="px-3 py-1 rounded-lg border border-black/10 text-[12.5px] font-medium hover:bg-black/5 cursor-pointer"
                >
                  Bugün
                </button>
                <button
                  type="button"
                  onClick={() => setCursorDate(new Date(year, month + 1, 1))}
                  className="p-1.5 rounded-lg border border-black/10 hover:bg-black/5 cursor-pointer"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-black/40" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Notlarda ara..."
                  className="rounded-full bg-[#f7f6f1] pl-8 pr-3 py-1.5 text-[12.5px] w-40 focus:outline-none"
                />
              </div>

              <div className="flex rounded-full bg-[#f7f6f1] p-1 text-[12.5px]">
                {[
                  { id: "month", label: "Ay" },
                  { id: "day", label: "Gün" },
                  { id: "agenda", label: "Ajanda" },
                ].map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setViewMode(v.id as any)}
                    className={`px-3 py-1 rounded-full font-medium cursor-pointer ${
                      viewMode === v.id ? "bg-white text-black shadow-xs" : "text-black/60"
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowArchived((v) => !v)}
                className={`px-3 py-1.5 rounded-full text-[12px] font-medium cursor-pointer ${
                  showArchived ? "bg-amber-100 text-amber-900" : "bg-[#f7f6f1] text-black/65 hover:bg-black/5"
                }`}
              >
                {showArchived ? "Aktif Takvime Dön" : "Arşivlenenleri Gör"}
              </button>
            </div>
          </div>

          {/* MONTH VIEW (SS2 Style Clean Grid) */}
          {viewMode === "month" && (
            <div className="mt-4">
              <div className="grid grid-cols-7 border-b border-black/8 text-center text-[12px] font-semibold text-black/50 pb-2">
                {DAYS_SHORT.map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 border-l border-black/8">
                {monthCells.map((cell) => {
                  const dayEvents = eventsByDate.get(cell.date) ?? [];
                  const isToday = cell.date === today;
                  const isSelected = cell.date === selectedDate;

                  return (
                    <div
                      key={cell.date}
                      onClick={() => {
                        setSelectedDate(cell.date);
                        openCreateForDate(cell.date);
                      }}
                      className={`min-w-0 overflow-hidden min-h-[70px] sm:min-h-[112px] border-r border-b border-black/8 p-1 sm:p-2 transition cursor-pointer hover:bg-[#faf9f6] ${
                        !cell.inMonth ? "bg-black/[0.015] text-black/30" : ""
                      } ${isSelected ? "ring-1 ring-inset ring-blue-500/40 bg-blue-50/20" : ""}`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span
                          className={`inline-flex size-6 items-center justify-center rounded-md text-[12px] font-semibold ${
                            isToday ? "bg-red-500 text-white" : ""
                          }`}
                        >
                          {cell.day}
                        </span>
                      </div>

                      {/* Mobile dot indicators so 7-col grid never overflows */}
                      <div className="flex flex-wrap gap-1 sm:hidden">
                        {dayEvents.slice(0, 4).map((ev) => {
                          const style = getCategoryStyle(ev.category);
                          return (
                            <span
                              key={ev.id}
                              className={`size-1.5 rounded-full ${ev.completed ? "bg-zinc-300" : style.dotClass}`}
                            />
                          );
                        })}
                      </div>

                      {/* Desktop event pills + Special Days */}
                      <div className="hidden sm:block space-y-1">
                        {(specialDaysMap.get(cell.date) ?? []).map((sd) => (
                          <div
                            key={sd.title}
                            onClick={(e) => {
                              e.stopPropagation();
                              scheduleSocialPostReminder(sd);
                            }}
                            className="truncate rounded-md border border-purple-200 bg-purple-50 px-1.5 py-0.5 text-[10.5px] font-semibold text-purple-700"
                            title={`${sd.title} (Tıkla: 2 gün öncesine post hatırlatması ekle)`}
                          >
                            ★ {sd.title}
                          </div>
                        ))}
                        {dayEvents.slice(0, 3).map((ev) => {
                          const style = getCategoryStyle(ev.category);
                          return (
                            <div
                              key={ev.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                openEdit(ev);
                              }}
                              className={`truncate rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${
                                ev.completed
                                  ? "bg-zinc-100 text-zinc-400 line-through border-zinc-200"
                                  : style.badgeClass
                              }`}
                              title={`${ev.startTime ? ev.startTime + " - " : ""}${ev.title}`}
                            >
                              {ev.startTime ? `${ev.startTime} ` : ""}
                              {ev.title}
                            </div>
                          );
                        })}
                        {dayEvents.length > 3 && (
                          <div className="text-[10.5px] font-semibold text-black/50 pl-1">
                            +{dayEvents.length - 3} daha
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* DAY VIEW */}
          {viewMode === "day" && (
            <div className="mt-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-semibold text-[17px]">
                  {formatTrDate(selectedDate)} Planı ({selectedDayEvents.length})
                </h3>
                <button
                  type="button"
                  onClick={() => openCreateForDate(selectedDate)}
                  className="text-[13px] font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  + Bu Güne Not Ekle
                </button>
              </div>
              {selectedDayEvents.length === 0 ? (
                <div className="py-12 text-center text-[13.5px] text-black/45">
                  Bu gün için kayıtlı not veya etkinlik bulunmuyor.
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedDayEvents.map((ev) => (
                    <EventRow
                      key={ev.id}
                      ev={ev}
                      today={today}
                      onToggle={handleToggle}
                      onEdit={openEdit}
                      onArchive={handleArchive}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* AGENDA / LIST VIEW */}
          {viewMode === "agenda" && (
            <div className="mt-5 space-y-3">
              {filteredEvents.length === 0 ? (
                <div className="py-12 text-center text-[13.5px] text-black/45">
                  Gösterilecek etkinlik bulunamadı.
                </div>
              ) : (
                filteredEvents.map((ev) => (
                  <EventRow
                    key={ev.id}
                    ev={ev}
                    today={today}
                    onToggle={handleToggle}
                    onEdit={openEdit}
                    onArchive={handleArchive}
                  />
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Event Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 overscroll-contain">
          <div className="relative w-full max-w-lg rounded-xl bg-white p-5 sm:p-6 shadow-2xl border border-zinc-200 max-h-[88dvh] overflow-y-auto overflow-x-hidden overscroll-contain">
            <div className="flex items-center justify-between pb-3.5 border-b border-zinc-200">
              <h3 className="font-display font-bold text-[18px] text-zinc-900">
                {editing ? "Etkinlik / Not Düzenle" : "Yeni Takvim Notu & Hatırlatma"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-zinc-400 hover:text-zinc-800 cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-3.5 text-[14px]">
              <div>
                <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">Başlık *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Örn: Emre Bey'i ara / Salon takımı teslimatı"
                  className="w-full min-w-0 rounded-lg border border-zinc-300 px-3.5 py-2 focus:border-zinc-900 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="min-w-0">
                  <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">Tarih *</label>
                  <input
                    type="date"
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full min-w-0 max-w-full rounded-lg border border-zinc-300 px-3 py-2 bg-white"
                  />
                </div>
                <div className="min-w-0">
                  <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">Başlangıç</label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full min-w-0 max-w-full rounded-lg border border-zinc-300 px-3 py-2 bg-white"
                  />
                </div>
                <div className="min-w-0">
                  <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">Bitiş</label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full min-w-0 max-w-full rounded-lg border border-zinc-300 px-3 py-2 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="min-w-0">
                  <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">Kategori</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as BizCalendarCategory)}
                    className="w-full min-w-0 rounded-lg border border-zinc-300 px-3 py-2 bg-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.id}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="min-w-0">
                  <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">Tekrar</label>
                  <select
                    value={recurrence}
                    onChange={(e) => setRecurrence(e.target.value as BizRecurrence)}
                    className="w-full min-w-0 rounded-lg border border-zinc-300 px-3 py-2 bg-white"
                  >
                    <option value="none">Tek Seferlik</option>
                    <option value="monthly">Her Ay Tekrarla (Örn: Kira)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="min-w-0">
                  <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">Öncelik</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as BizPriority)}
                    className="w-full min-w-0 rounded-lg border border-zinc-300 px-3 py-2 bg-white"
                  >
                    <option value="low">Düşük</option>
                    <option value="normal">Normal</option>
                    <option value="high">Yüksek / Acil</option>
                  </select>
                </div>
                <div className="min-w-0">
                  <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">İlgili Müşteri</label>
                  <select
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    className="w-full min-w-0 rounded-lg border border-zinc-300 px-3 py-2 bg-white"
                  >
                    <option value="">Seçilmedi</option>
                    {bundle.customers
                      .filter((c) => !c.archived)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-zinc-700 mb-1">Açıklama / Not</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full min-w-0 rounded-lg border border-zinc-300 px-3.5 py-2 focus:border-zinc-900 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex flex-wrap justify-between items-center gap-2">
                {editing ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        handleToggle(editing);
                        setModalOpen(false);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-zinc-200 text-[12.5px] font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                    >
                      {editing.completed ? "Tekrar Aç" : "Tamamlandı"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleArchive(editing);
                        setModalOpen(false);
                      }}
                      className="px-3 py-1.5 rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-50 text-[12.5px] font-medium cursor-pointer"
                    >
                      {editing.archived ? "Arşivden Çıkar" : "Arşivle"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleDelete(editing);
                        setModalOpen(false);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 text-[12.5px] font-semibold cursor-pointer"
                    >
                      Sil
                    </button>
                  </div>
                ) : (
                  <div />
                )}
                <div className="flex gap-2">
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
                    className="px-6 py-2 rounded-full bg-blue-600 text-white text-[13.5px] font-semibold cursor-pointer"
                  >
                    {saving ? "Kaydediliyor..." : "Kaydet"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

function EventRow({
  ev,
  today,
  onToggle,
  onEdit,
  onArchive,
}: {
  ev: BizCalendarEvent;
  today: string;
  onToggle: (ev: BizCalendarEvent) => void;
  onEdit: (ev: BizCalendarEvent) => void;
  onArchive: (ev: BizCalendarEvent) => void;
}) {
  const style = getCategoryStyle(ev.category);
  const isOverdue = !ev.completed && ev.eventDate < today;

  return (
    <div className="flex items-start justify-between gap-3 rounded-[16px] border border-black/8 p-4 hover:bg-[#faf9f6] transition">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => onToggle(ev)}
          className={`mt-0.5 size-5 rounded-full border flex items-center justify-center shrink-0 cursor-pointer ${
            ev.completed
              ? "bg-emerald-600 border-emerald-600 text-white"
              : "border-black/25 hover:border-black"
          }`}
        >
          {ev.completed && <Check className="size-3" />}
        </button>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              onClick={() => onEdit(ev)}
              className={`font-semibold text-[14.5px] cursor-pointer hover:underline ${
                ev.completed ? "line-through text-black/40" : "text-[#09090b]"
              }`}
            >
              {ev.title}
            </span>
            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${style.badgeClass}`}>
              {ev.category}
            </span>
            {isOverdue && (
              <span className="px-2 py-0.5 rounded-full bg-red-50 text-red-700 text-[11px] font-semibold">
                Gecikti
              </span>
            )}
            {ev.recurrence === "monthly" && (
              <span className="inline-flex items-center gap-1 text-[11px] text-black/50">
                <Repeat className="size-3" /> Aylık
              </span>
            )}
          </div>
          <div className="mt-1 flex items-center gap-3 text-[12px] text-black/55">
            <span className="inline-flex items-center gap-1">
              <CalendarIcon className="size-3" /> {formatTrDate(ev.eventDate)}
            </span>
            {ev.startTime && (
              <span className="inline-flex items-center gap-1">
                <Clock className="size-3" /> {ev.startTime}
                {ev.endTime ? ` - ${ev.endTime}` : ""}
              </span>
            )}
          </div>
          {ev.description && <p className="mt-1.5 text-[12.5px] text-black/60">{ev.description}</p>}
        </div>
      </div>

      <button
        type="button"
        onClick={() => onArchive(ev)}
        className="p-1.5 text-black/35 hover:text-red-600 rounded-lg cursor-pointer"
        title="Arşivle"
      >
        <Trash2 className="size-4" />
      </button>
    </div>
  );
}
