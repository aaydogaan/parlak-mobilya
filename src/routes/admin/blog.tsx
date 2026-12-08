import { useState, useEffect, useRef } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useAdminStore } from "@/lib/admin/adminStore";
import type { BlogPostItem } from "@/data/posts";
import { TipTapEditor } from "@/components/admin/TipTapEditor";
import {
  getBlogPostsServerFn,
  saveBlogPostServerFn,
  deleteBlogPostServerFn,
  toggleBlogPostStatusServerFn,
} from "@/lib/server/blog";
import { uploadAdminImage } from "@/lib/admin/imageUpload";
import { notifyError, notifyWarning } from "@/lib/admin/notify";
import { buildBlogMetaTitle, seoTitle } from "@/lib/seo";
import {
  Plus,
  Search,
  Trash2,
  Edit3,
  ExternalLink,
  Calendar,
  Eye,
  ArrowLeft,
  Check,
  FileText,
  AlertTriangle,
  TrendingUp,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  EyeOff,
  Smartphone,
  Monitor,
} from "lucide-react";

export const Route = createFileRoute("/admin/blog")({
  loader: async () => {
    try {
      const posts = await getBlogPostsServerFn({ data: { includeDrafts: true } });
      return { posts };
    } catch {
      return { posts: [] };
    }
  },
  component: AdminBlogPage,
  head: () => ({
    meta: [
      { title: "Blog & Makale Yönetimi - Parlak Mobilya Admin" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function getTurkishTodayDate(): string {
  const months = [
    "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
    "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"
  ];
  const now = new Date();
  const day = String(now.getDate()).padStart(2, "0");
  const month = months[now.getMonth()];
  const year = now.getFullYear();
  return `${day} ${month} ${year}`;
}

function turkishDateToIso(dateStr: string): string {
  if (!dateStr) return new Date().toISOString().split("T")[0];
  const months: Record<string, string> = {
    ocak: "01",
    subat: "02",
    şubat: "02",
    mart: "03",
    nisan: "04",
    mayis: "05",
    mayıs: "05",
    haziran: "06",
    temmuz: "07",
    agustos: "08",
    ağustos: "08",
    eylul: "09",
    eylül: "09",
    ekim: "10",
    kasim: "11",
    kasım: "11",
    aralik: "12",
    aralık: "12",
  };
  const parts = dateStr.trim().split(/\s+/);
  if (parts.length >= 3) {
    const day = parts[0].padStart(2, "0");
    const monthKey = parts[1].toLowerCase();
    const month = months[monthKey] || "10";
    const year = parts[2];
    return `${year}-${month}-${day}`;
  }
  return new Date().toISOString().split("T")[0];
}

function isoToTurkishDate(isoStr: string): string {
  if (!isoStr) return getTurkishTodayDate();
  const [year, monthNum, dayNum] = isoStr.split("-");
  const months = [
    "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
    "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"
  ];
  const monthName = months[parseInt(monthNum, 10) - 1] || "Ekim";
  return `${parseInt(dayNum, 10).toString().padStart(2, "0")} ${monthName} ${year}`;
}

function getPublicBlogUrl(slug: string): string {
  if (typeof window !== "undefined" && window.location.hostname.startsWith("admin.")) {
    return `https://parlakmobilyadekorasyon.com/blog/${slug}`;
  }
  return `/blog/${slug}`;
}

function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const CATEGORY_OPTIONS = [
  "Mobilya Rehberi",
  "Duyurular",
  "Mutfak & Dekorasyon",
  "Özel İmalat & Rehber",
  "Tasarım Fikirleri",
  "Bakım & Temizlik",
];

function AdminBlogPage() {
  const loaderData = Route.useLoaderData();
  const { blogPosts, setBlogPosts } = useAdminStore();

  const [posts, setPosts] = useState<BlogPostItem[]>(() => {
    if (loaderData?.posts && loaderData.posts.length > 0) {
      return loaderData.posts;
    }
    return blogPosts;
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");
  const [viewMode, setViewMode] = useState<"list" | "editor">("list");
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BlogPostItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState("");

  // Form State
  const [formTitle, setFormTitle] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [formCategory, setFormCategory] = useState("Mobilya Rehberi");
  const [customCategory, setCustomCategory] = useState("");
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [formDate, setFormDate] = useState("");
  const [formStatus, setFormStatus] = useState<"published" | "draft">("published");
  const [formMetaDesc, setFormMetaDesc] = useState("");
  const [formMetaTitle, setFormMetaTitle] = useState("");
  const [formImage, setFormImage] = useState("");
  const [formContentHtml, setFormContentHtml] = useState("");
  const [formViews, setFormViews] = useState<number>(0);

  // Cover Image Upload State
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [coverUploadError, setCoverUploadError] = useState("");
  const [showManualUrlInput, setShowManualUrlInput] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const datePickerInputRef = useRef<HTMLInputElement>(null);

  function handleOpenCalendar() {
    if (datePickerInputRef.current) {
      if ("showPicker" in HTMLInputElement.prototype) {
        try {
          datePickerInputRef.current.showPicker();
          return;
        } catch {
          // fallback
        }
      }
      datePickerInputRef.current.focus();
    }
  }

  // SERP Preview Device State
  const [serpDevice, setSerpDevice] = useState<"desktop" | "mobile">("desktop");

  // Sync with initial server data
  useEffect(() => {
    if (loaderData?.posts && loaderData.posts.length > 0) {
      setPosts(loaderData.posts);
      setBlogPosts(loaderData.posts);
    }
  }, [loaderData, setBlogPosts]);

  function getPostViews(post: BlogPostItem): number {
    return typeof post.views === "number" ? post.views : 0;
  }

  const publishedCount = posts.filter((p) => p.status !== "draft").length;
  const draftCount = posts.filter((p) => p.status === "draft").length;
  const totalViews = posts.reduce((acc, p) => acc + getPostViews(p), 0);
  const avgViews = posts.length ? Math.round(totalViews / posts.length) : 0;

  const filteredPosts = posts.filter((b) => {
    const matchesSearch =
      b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.category.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;

    if (statusFilter === "published") return b.status !== "draft";
    if (statusFilter === "draft") return b.status === "draft";
    return true;
  });

  function startCreate() {
    setEditingSlug(null);
    setFormTitle("");
    setFormSlug("");
    setFormCategory("Mobilya Rehberi");
    setIsCustomCategory(false);
    setCustomCategory("");
    setFormDate(getTurkishTodayDate());
    setFormStatus("published");
    setFormMetaDesc("");
    setFormMetaTitle("");
    setFormImage("");
    setFormContentHtml(
      "<h2>Konu Başlığı</h2>\n<p>Buraya makalenizin detaylı içeriğini yazın. Paragraflar, alt başlıklar ve görseller ekleyebilirsiniz.</p>"
    );
    setFormViews(0);
    setShowManualUrlInput(false);
    setCoverUploadError("");
    setSaveSuccessMsg("");
    setViewMode("editor");
  }

  function startEdit(post: BlogPostItem) {
    setEditingSlug(post.slug);
    setFormTitle(post.title);
    setFormSlug(post.slug);
    if (CATEGORY_OPTIONS.includes(post.category)) {
      setFormCategory(post.category);
      setIsCustomCategory(false);
    } else {
      setFormCategory("__custom__");
      setIsCustomCategory(true);
      setCustomCategory(post.category);
    }
    setFormDate(post.date || getTurkishTodayDate());
    setFormStatus(post.status || "published");
    setFormMetaDesc(post.metaDesc || "");
    // Otomatik üretilmiş başlıkları boş bırak; böylece başlık değişince SEO başlığı da güncellenir.
    const autoTitles = [`${post.title} - Parlak Mobilya ve Dekorasyon`, buildBlogMetaTitle(post.title)];
    setFormMetaTitle(post.metaTitle && !autoTitles.includes(post.metaTitle) ? post.metaTitle : "");
    setFormImage(post.image || "");
    setFormContentHtml(post.contentHtml || "");
    setFormViews(getPostViews(post));
    setShowManualUrlInput(false);
    setCoverUploadError("");
    setSaveSuccessMsg("");
    setViewMode("editor");
  }

  // Cover Image PC File Upload Handler
  async function handleCoverFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingCover(true);
    setCoverUploadError("");

    try {
      const res = await uploadAdminImage(file, { prefix: "kapak" });

      if (res.url) {
        setFormImage(res.url);
      } else {
        throw new Error("Yükleme başarısız oldu");
      }
    } catch (err: any) {
      console.error("Kapak görseli yükleme hatası:", err);
      setCoverUploadError(err?.message || "Görsel yüklenirken bir hata oluştu. Lütfen tekrar deneyin.");
    } finally {
      setIsUploadingCover(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  // Handle Save (Create or Update)
  async function handleSavePost(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!formTitle.trim()) {
      notifyWarning("Lütfen makale başlığını girin.");
      return;
    }

    const finalSlug = formSlug.trim() ? generateSlug(formSlug) : generateSlug(formTitle);
    const finalCategory = isCustomCategory ? customCategory.trim() || "Mobilya Rehberi" : formCategory;
    const finalImage = formImage.trim() || "/images/mutfak-dolaplari.webp";
    const finalDate = formDate.trim() || getTurkishTodayDate();

    setIsSaving(true);
    setSaveSuccessMsg("");

    // Normalize empty paragraphs so multiple Enters are preserved
    const normalizedContentHtml = formContentHtml
      ? formContentHtml
          .replace(/<p>\s*<\/p>/gi, "<p>&nbsp;</p>")
          .replace(/<p>\s*<br\s*\/?>\s*<\/p>/gi, "<p>&nbsp;</p>")
      : "";

    const plainText = normalizedContentHtml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    const wordCount = plainText ? plainText.split(" ").length : 0;
    const computedReadTime = `${Math.max(1, Math.round(wordCount / 200))} dk okuma`;

    const postToSave: BlogPostItem = {
      slug: finalSlug,
      title: formTitle.trim(),
      // Boş bırakılırsa sunucu başlıktan 60 karakteri aşmayan bir SEO başlığı üretir.
      metaTitle: formMetaTitle.replace(/\s+/g, " ").trim(),
      metaDesc: (formMetaDesc.trim() || formTitle.trim()).replace(/\s+/g, " "),
      date: finalDate,
      category: finalCategory,
      author: "Ahmet Parlak",
      readTime: computedReadTime,
      image: finalImage,
      contentHtml: normalizedContentHtml,
      status: formStatus,
      views: formViews,
    };

    try {
      const res = await saveBlogPostServerFn({
        data: { post: postToSave, originalSlug: editingSlug ?? undefined },
      });
      if (res.success) {
        setPosts(res.posts);
        setBlogPosts(res.posts);
        setSaveSuccessMsg("Makale başarıyla kaydedildi!");
        setTimeout(() => {
          setViewMode("list");
          setSaveSuccessMsg("");
        }, 900);
      }
    } catch (err) {
      console.error("Makale kaydedilirken hata:", err);
      notifyError(err, "Makale kaydedilirken bir hata oluştu. Lütfen tekrar deneyin.");
    } finally {
      setIsSaving(false);
    }
  }

  // Handle Status Toggle (1-click from list row)
  async function handleToggleStatus(slug: string, currentStatus?: "published" | "draft") {
    const newStatus = currentStatus === "draft" ? "published" : "draft";

    // Optimistic UI update
    setPosts((prev) =>
      prev.map((p) => (p.slug === slug ? { ...p, status: newStatus } : p))
    );

    try {
      const res = await toggleBlogPostStatusServerFn({
        data: { slug, status: newStatus },
      });
      if (res.success) {
        setPosts(res.posts);
        setBlogPosts(res.posts);
      }
    } catch (err) {
      console.error("Durum güncellenirken hata:", err);
      // Revert if error
      setPosts((prev) =>
        prev.map((p) => (p.slug === slug ? { ...p, status: currentStatus } : p))
      );
    }
  }

  // Handle Delete
  async function confirmDelete() {
    if (!deleteTarget) return;

    setIsDeleting(true);
    try {
      const res = await deleteBlogPostServerFn({ data: { slug: deleteTarget.slug } });
      if (res.success) {
        setPosts(res.posts);
        setBlogPosts(res.posts);
        setDeleteTarget(null);
      }
    } catch (err) {
      console.error("Silme hatası:", err);
      notifyError(err, "Makale silinirken hata oluştu.");
    } finally {
      setIsDeleting(false);
    }
  }

  // Calculations for Google SERP Snippet
  const currentSlugPreview = formSlug.trim() ? generateSlug(formSlug) : generateSlug(formTitle || "yazi-basligi");
  const serpTitle = seoTitle(
    formMetaTitle.trim() || buildBlogMetaTitle(formTitle.trim() || "Makale Başlığı"),
  );
  const serpDesc =
    formMetaDesc.trim() ||
    "Google arama sonuçlarında ve blog kartlarında görünecek açıklama metni burada yer alacaktır...";
  const descCharCount = formMetaDesc.length;

  // --- EDITOR VIEW ---
  if (viewMode === "editor") {
    return (
      <AdminLayout
        title={editingSlug ? "Makaleyi Düzenle" : "Yeni Blog Yazısı Yaz"}
        subtitle="Makale başlığı, kapak görseli, zengin metin içeriği, yayın durumu ve Google arama önizlemesi."
        stickyHeader={false}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-[13px] font-medium text-zinc-700 hover:bg-zinc-50 transition cursor-pointer"
            >
              <ArrowLeft className="size-4" />
              <span>Listeye Dön</span>
            </button>

            {editingSlug && formStatus === "published" && (
              <a
                href={getPublicBlogUrl(currentSlugPreview)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-[13px] font-medium text-zinc-700 hover:bg-zinc-50 transition"
              >
                <ExternalLink className="size-3.5" />
                <span>Sitede Gör</span>
              </a>
            )}

            <button
              type="button"
              onClick={handleSavePost}
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-[13px] font-semibold text-white hover:bg-zinc-800 transition cursor-pointer disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <RefreshCw className="size-4 animate-spin" />
                  <span>Kaydediliyor...</span>
                </>
              ) : (
                <>
                  <Check className="size-4" />
                  <span>{editingSlug ? "Değişiklikleri Kaydet" : "Makaleyi Yayınla"}</span>
                </>
              )}
            </button>
          </div>
        }
      >
        {saveSuccessMsg && (
          <div className="mb-5 rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-[13.5px] text-emerald-800 font-medium flex items-center gap-2">
            <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
            <span>{saveSuccessMsg}</span>
          </div>
        )}

        <form onSubmit={handleSavePost} className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 items-start pb-12">
          {/* LEFT: MAIN WRITING WORKSPACE */}
          <div className="space-y-4 min-w-0">
            <div className="bg-white rounded-xl border border-zinc-200 p-4 sm:p-5 space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[12px] font-semibold text-zinc-500 uppercase tracking-wider">
                    Makale Başlığı *
                  </label>
                  <span className="text-[11.5px] text-zinc-400">
                    {formTitle.length} karakter
                  </span>
                </div>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => {
                    setFormTitle(e.target.value);
                    if (!editingSlug) {
                      setFormSlug(generateSlug(e.target.value));
                    }
                  }}
                  placeholder="Örn: Özel Ölçü Mobilya Yaptırmadan Önce Bilmeniz Gerekenler"
                  required
                  className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-[16px] font-semibold text-zinc-900 focus:outline-none focus:border-zinc-900 placeholder:text-zinc-400 placeholder:font-normal"
                />
              </div>

              <div className="flex items-center rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-[12.5px] text-zinc-600">
                <span className="text-zinc-400 shrink-0">parlakmobilyadekorasyon.com/blog/</span>
                <input
                  type="text"
                  value={formSlug}
                  onChange={(e) => setFormSlug(generateSlug(e.target.value))}
                  placeholder="makale-url-adresi"
                  className="w-full bg-transparent font-mono text-[12.5px] text-zinc-900 focus:outline-none ml-1 font-medium"
                />
              </div>
              {editingSlug && formSlug && generateSlug(formSlug) !== editingSlug && (
                <p className="text-[11.5px] text-amber-700">
                  Adres değişiyor: eski adres (/blog/{editingSlug}) yeni adrese otomatik ve kalıcı
                  olarak yönlendirilecek.
                </p>
              )}
            </div>

            <TipTapEditor
              content={formContentHtml}
              onChange={(newHtml) => setFormContentHtml(newHtml)}
              onSave={handleSavePost}
              isSaving={isSaving}
            />
          </div>

          {/* RIGHT: COMPACT SETTINGS & SEO SIDEBAR */}
          <div className="space-y-4">
            {/* Publish Settings */}
            <div className="bg-white rounded-xl border border-zinc-200 p-4 space-y-4">
              <h3 className="text-[12px] font-semibold text-zinc-500 uppercase tracking-wider border-b border-zinc-100 pb-2.5">
                Yayın Ayarları
              </h3>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFormStatus("published")}
                  className={`px-3 py-2 rounded-lg border text-[12.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                    formStatus === "published"
                      ? "bg-emerald-700 border-emerald-700 text-white"
                      : "bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                  }`}
                >
                  <span className={`size-2 rounded-full ${formStatus === "published" ? "bg-white" : "bg-emerald-500"}`} />
                  <span>Yayında</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFormStatus("draft")}
                  className={`px-3 py-2 rounded-lg border text-[12.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                    formStatus === "draft"
                      ? "bg-amber-600 border-amber-600 text-white"
                      : "bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                  }`}
                >
                  <span className={`size-2 rounded-full ${formStatus === "draft" ? "bg-white" : "bg-amber-500"}`} />
                  <span>Taslak</span>
                </button>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-zinc-600 mb-1">Kategori *</label>
                <select
                  value={isCustomCategory ? "__custom__" : formCategory}
                  onChange={(e) => {
                    if (e.target.value === "__custom__") {
                      setIsCustomCategory(true);
                    } else {
                      setIsCustomCategory(false);
                      setFormCategory(e.target.value);
                    }
                  }}
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-[13px] text-zinc-900 bg-white cursor-pointer"
                >
                  {CATEGORY_OPTIONS.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                  <option value="__custom__">+ Farklı Kategori Yaz...</option>
                </select>
                {isCustomCategory && (
                  <input
                    type="text"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    placeholder="Kategori adını yazın..."
                    className="mt-2 w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-[13px]"
                  />
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[12px] font-medium text-zinc-600">Yayın Tarihi *</label>
                  <button
                    type="button"
                    onClick={() => setFormDate(getTurkishTodayDate())}
                    className="text-[11.5px] text-zinc-700 hover:underline font-medium cursor-pointer"
                  >
                    Bugün
                  </button>
                </div>
                <input
                  ref={datePickerInputRef}
                  type="date"
                  value={turkishDateToIso(formDate)}
                  onChange={(e) => {
                    if (e.target.value) setFormDate(isoToTurkishDate(e.target.value));
                  }}
                  className="sr-only pointer-events-none"
                  tabIndex={-1}
                />
                <div onClick={handleOpenCalendar} className="relative cursor-pointer">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-zinc-400" />
                  <input
                    type="text"
                    readOnly
                    value={formDate}
                    onClick={handleOpenCalendar}
                    className="w-full rounded-lg border border-zinc-300 pl-8 pr-3 py-2 text-[13px] text-zinc-900 bg-white cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Cover Image */}
            <div className="bg-white rounded-xl border border-zinc-200 p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5">
                <h3 className="text-[12px] font-semibold text-zinc-500 uppercase tracking-wider">
                  Kapak Görseli *
                </h3>
                <button
                  type="button"
                  onClick={() => setShowManualUrlInput(!showManualUrlInput)}
                  className="text-[11.5px] text-zinc-500 hover:text-zinc-900 hover:underline cursor-pointer"
                >
                  {showManualUrlInput ? "URL Kapat" : "URL Gir"}
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleCoverFileChange}
                className="hidden"
              />

              {formImage ? (
                <div className="space-y-2.5">
                  <div className="aspect-[16/9] rounded-lg overflow-hidden bg-zinc-100 border border-zinc-200">
                    <img src={formImage} alt="Kapak Görseli" className="w-full h-full object-cover" />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isUploadingCover}
                      className="flex-1 rounded-lg bg-zinc-900 text-white py-1.5 text-[12px] font-medium hover:bg-zinc-800 cursor-pointer"
                    >
                      Değiştir
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormImage("")}
                      className="rounded-lg border border-zinc-300 text-red-600 px-3 py-1.5 text-[12px] font-medium hover:bg-red-50 cursor-pointer"
                    >
                      Kaldır
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-zinc-300 rounded-lg p-5 text-center cursor-pointer hover:border-zinc-500 hover:bg-zinc-50 transition"
                >
                  {isUploadingCover ? (
                    <div className="flex flex-col items-center gap-1.5 py-2">
                      <RefreshCw className="size-5 text-zinc-500 animate-spin" />
                      <span className="text-[12.5px] font-medium text-zinc-700">Yükleniyor...</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-1.5">
                      <UploadCloud className="size-6 text-zinc-400" />
                      <span className="text-[12.5px] font-semibold text-zinc-800">Bilgisayardan Yükle</span>
                      <span className="text-[11px] text-zinc-500">JPG, PNG, WebP (Otomatik WebP)</span>
                    </div>
                  )}
                </div>
              )}

              {coverUploadError && (
                <p className="text-[12px] text-red-600 flex items-center gap-1">
                  <AlertCircle className="size-3.5" />
                  {coverUploadError}
                </p>
              )}

              {showManualUrlInput && (
                <input
                  type="text"
                  value={formImage}
                  onChange={(e) => setFormImage(e.target.value)}
                  placeholder="https://... veya /images/..."
                  className="w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-[12px] font-mono"
                />
              )}
            </div>

            {/* SEO & SERP Preview */}
            <div className="bg-white rounded-xl border border-zinc-200 p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5">
                <h3 className="text-[12px] font-semibold text-zinc-500 uppercase tracking-wider">
                  SEO &amp; Google Önizleme
                </h3>
                <span className={`text-[11px] font-medium ${descCharCount > 160 ? "text-amber-600" : "text-zinc-400"}`}>
                  {descCharCount}/160
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11.5px] font-medium text-zinc-600">
                    SEO başlığı <span className="text-zinc-400">(boş bırakılırsa otomatik)</span>
                  </label>
                  <span className={`text-[11px] font-medium ${serpTitle.length > 60 ? "text-amber-600" : "text-zinc-400"}`}>
                    {serpTitle.length}/60
                  </span>
                </div>
                <input
                  type="text"
                  value={formMetaTitle}
                  onChange={(e) => setFormMetaTitle(e.target.value)}
                  placeholder={buildBlogMetaTitle(formTitle.trim() || "Makale Başlığı")}
                  maxLength={120}
                  className="w-full rounded-lg border border-zinc-300 px-2.5 py-2 text-[12.5px] text-zinc-900 focus:outline-none focus:border-zinc-900"
                />
              </div>

              <textarea
                value={formMetaDesc}
                onChange={(e) => setFormMetaDesc(e.target.value)}
                placeholder="Google aramalarında görünecek kısa özet (120-160 karakter)..."
                rows={3}
                required
                className="w-full rounded-lg border border-zinc-300 p-2.5 text-[12.5px] text-zinc-900 focus:outline-none focus:border-zinc-900"
              />

              <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 space-y-1">
                <div className="flex items-center justify-between text-[10.5px] text-zinc-500">
                  <span className="truncate">parlakmobilyadekorasyon.com › blog › {currentSlugPreview}</span>
                  <div className="flex items-center gap-1 shrink-0 ml-2">
                    <button
                      type="button"
                      onClick={() => setSerpDevice("desktop")}
                      className={`p-1 rounded cursor-pointer ${serpDevice === "desktop" ? "bg-zinc-200 text-zinc-900" : ""}`}
                      title="Masaüstü"
                    >
                      <Monitor className="size-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSerpDevice("mobile")}
                      className={`p-1 rounded cursor-pointer ${serpDevice === "mobile" ? "bg-zinc-200 text-zinc-900" : ""}`}
                      title="Mobil"
                    >
                      <Smartphone className="size-3" />
                    </button>
                  </div>
                </div>
                <p className="text-[14px] text-[#1a0dab] font-medium leading-snug line-clamp-2">{serpTitle}</p>
                <p className="text-[11.5px] text-zinc-600 leading-snug line-clamp-2">{serpDesc}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className="flex-1 rounded-lg border border-zinc-300 bg-white py-2.5 text-[13px] font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="flex-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 py-2.5 text-[13px] font-semibold text-white cursor-pointer disabled:opacity-50"
              >
                {isSaving ? "Kaydediliyor..." : editingSlug ? "Kaydet" : "Yayınla"}
              </button>
            </div>
          </div>
        </form>
      </AdminLayout>
    );
  }

  // --- LIST VIEW (DEFAULT) ---
  return (
    <AdminLayout
      title="Blog & Makale Yönetimi"
      subtitle="Web sitenizdeki rehber makaleleri, SEO içeriklerini ve duyuruları yönetin."
      actions={
        <button
          onClick={startCreate}
          className="inline-flex items-center gap-2 rounded-full bg-black px-4 sm:px-5 py-2 sm:py-2.5 text-[13.5px] sm:text-[14px] font-semibold text-white hover:bg-zinc-800 transition shadow-sm cursor-pointer"
        >
          <Plus className="size-4" />
          <span>Yeni Yazı Yaz</span>
        </button>
      }
    >
      {/* Top Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <div className="rounded-[20px] bg-white p-4.5 sm:p-5 border border-black/5 shadow-xs flex items-center gap-4">
          <div className="size-11 rounded-full bg-black text-white flex items-center justify-center shrink-0">
            <FileText className="size-5" />
          </div>
          <div>
            <span className="text-[12px] text-black/50 block font-medium">Yayında</span>
            <span className="text-[24px] font-display font-semibold text-[#09090b] leading-tight">
              {publishedCount}
            </span>
          </div>
        </div>

        <div className="rounded-[20px] bg-white p-4.5 sm:p-5 border border-black/5 shadow-xs flex items-center gap-4">
          <div className="size-11 rounded-full bg-amber-500/10 text-amber-700 flex items-center justify-center shrink-0">
            <EyeOff className="size-5" />
          </div>
          <div>
            <span className="text-[12px] text-black/50 block font-medium">Pasif / Taslak</span>
            <span className="text-[24px] font-display font-semibold text-[#09090b] leading-tight">
              {draftCount}
            </span>
          </div>
        </div>

        <div className="rounded-[20px] bg-white p-4.5 sm:p-5 border border-black/5 shadow-xs flex items-center gap-4">
          <div className="size-11 rounded-full bg-zinc-100 text-zinc-900 flex items-center justify-center shrink-0">
            <Eye className="size-5" />
          </div>
          <div>
            <span className="text-[12px] text-black/50 block font-medium">Toplam Okunma</span>
            <span className="text-[24px] font-display font-semibold text-[#09090b] leading-tight">
              {totalViews.toLocaleString("tr-TR")}
            </span>
          </div>
        </div>

        <div className="rounded-[20px] bg-black p-4.5 sm:p-5 text-white shadow-xs flex items-center gap-4">
          <div className="size-11 rounded-full bg-white/10 text-white flex items-center justify-center shrink-0">
            <TrendingUp className="size-5" />
          </div>
          <div>
            <span className="text-[12px] text-white/70 block font-medium">Ortalama Okunma</span>
            <span className="text-[24px] font-display font-semibold text-white leading-tight">
              {avgViews.toLocaleString("tr-TR")}
            </span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-[20px] p-3.5 sm:p-4 border border-black/5 shadow-sm mb-6 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 w-full max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-black/40" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Makale başlığı veya kategori ara..."
            className="w-full rounded-full bg-[#f7f6f1] border border-black/5 py-2 pl-10 pr-4 text-[13.5px] text-ink placeholder-black/40 focus:bg-white focus:outline-none"
          />
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 self-start sm:self-center">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`px-3 py-1.5 rounded-full text-[12px] font-semibold transition cursor-pointer ${
              statusFilter === "all"
                ? "bg-black text-white"
                : "bg-zinc-100 text-black/70 hover:bg-zinc-200"
            }`}
          >
            Tümü ({posts.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("published")}
            className={`px-3 py-1.5 rounded-full text-[12px] font-semibold transition cursor-pointer ${
              statusFilter === "published"
                ? "bg-emerald-600 text-white"
                : "bg-zinc-100 text-black/70 hover:bg-zinc-200"
            }`}
          >
            Yayında ({publishedCount})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("draft")}
            className={`px-3 py-1.5 rounded-full text-[12px] font-semibold transition cursor-pointer ${
              statusFilter === "draft"
                ? "bg-amber-600 text-white"
                : "bg-zinc-100 text-black/70 hover:bg-zinc-200"
            }`}
          >
            Pasif ({draftCount})
          </button>
        </div>
      </div>

      {/* Posts List */}
      <div className="bg-white rounded-[24px] border border-black/5 shadow-sm overflow-hidden divide-y divide-black/5">
        {filteredPosts.length === 0 ? (
          <div className="py-14 text-center text-muted text-[14px]">
            Henüz makale bulunamadı.
          </div>
        ) : (
          filteredPosts.map((post) => {
            const viewsCount = getPostViews(post);
            const isDraft = post.status === "draft";

            return (
              <div
                key={post.slug}
                className={`p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 transition ${
                  isDraft ? "bg-[#fffdfa] opacity-80" : "hover:bg-[#faf9f5]"
                }`}
              >
                {/* Thumbnail + Title + Meta info */}
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  <div className="relative size-16 rounded-[14px] overflow-hidden bg-black shrink-0 border border-black/10">
                    <img
                      src={post.image}
                      alt={post.title}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-800">
                        {post.category}
                      </span>
                      <span className="text-[12px] text-black/40 font-mono">
                        • {post.date}
                      </span>
                      <span className="text-[12px] text-black/40">
                        • {post.readTime}
                      </span>
                    </div>

                    <h3
                      onClick={() => startEdit(post)}
                      className="font-display font-semibold text-[15px] sm:text-[16px] text-[#09090b] truncate cursor-pointer hover:underline"
                    >
                      {post.title}
                    </h3>

                    <p className="text-[12.5px] text-black/50 line-clamp-1 mt-0.5">
                      {post.metaDesc}
                    </p>
                  </div>
                </div>

                {/* Right side: Status toggle badge + Views + Action buttons */}
                <div className="flex flex-wrap items-center justify-between md:justify-end gap-3 w-full md:w-auto shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-black/5">
                  {/* Status Toggle Button */}
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(post.slug, post.status)}
                    title={
                      isDraft
                        ? "Pasif / Taslak (Yayınlamak için tıklayın)"
                        : "Yayında (Pasife almak için tıklayın)"
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold transition cursor-pointer shadow-xs ${
                      isDraft
                        ? "bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200"
                        : "bg-emerald-100 text-emerald-900 border border-emerald-300 hover:bg-emerald-200"
                    }`}
                  >
                    <span
                      className={`size-2 rounded-full ${
                        isDraft ? "bg-amber-500" : "bg-emerald-500"
                      }`}
                    />
                    <span>{isDraft ? "Pasif / Taslak" : "Yayında"}</span>
                  </button>

                  {/* Views Metric */}
                  <div
                    title="Bu makalenin gerçek görüntülenme sayısı"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-100 text-zinc-800 text-[12px] font-semibold"
                  >
                    <Eye className="size-3.5 text-black/50" />
                    <span>{viewsCount.toLocaleString("tr-TR")}</span>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5">
                    {!isDraft && (
                      <a
                        href={getPublicBlogUrl(post.slug)}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1.5 rounded-lg text-[12.5px] font-medium text-black/70 hover:text-black hover:bg-black/5 transition inline-flex items-center gap-1"
                        title="Sitede Canlı Gör"
                      >
                        <span className="hidden lg:inline">Sitede Gör</span>
                        <ExternalLink className="size-3.5" />
                      </a>
                    )}

                    <button
                      onClick={() => startEdit(post)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-100 text-zinc-900 hover:bg-zinc-200 text-[12.5px] font-semibold transition cursor-pointer"
                      title="Düzenle"
                    >
                      <Edit3 className="size-3.5" />
                      <span>Düzenle</span>
                    </button>

                    <button
                      onClick={() => setDeleteTarget(post)}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition cursor-pointer"
                      title="Sil"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-md rounded-[24px] bg-white p-6 sm:p-7 shadow-2xl border border-black/10 text-center animate-in fade-in zoom-in duration-200">
            <div className="mx-auto size-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mb-4">
              <AlertTriangle className="size-6" />
            </div>

            <h3 className="text-[19px] font-display font-semibold text-[#09090b]">
              Yazıyı Silmek İstiyor musunuz?
            </h3>
            <p className="mt-2 text-[13.5px] text-black/60 leading-relaxed">
              <strong className="text-black">"{deleteTarget.title}"</strong> başlıklı makale kalıcı olarak silinecektir.
            </p>

            <div className="flex items-center justify-center gap-3 mt-6">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
                className="flex-1 rounded-full border border-black/15 bg-white py-2.5 text-[14px] font-medium text-ink hover:bg-black/5 transition cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={isDeleting}
                className="flex-1 rounded-full bg-red-600 py-2.5 text-[14px] font-semibold text-white hover:bg-red-700 transition shadow-sm cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? "Siliniyor..." : "Evet, Sil"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
