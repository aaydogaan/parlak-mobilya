import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useAdminStore } from "@/lib/admin/adminStore";
import type { ProjectDetail } from "@/data/projects";
import {
  getProjelerServerFn,
  saveProjeServerFn,
  deleteProjeServerFn,
} from "@/lib/server/projeler";
import { uploadImageToR2ServerFn } from "@/lib/server/galeri";
import {
  Plus,
  Search,
  Trash2,
  Edit3,
  ExternalLink,
  X,
  AlertTriangle,
  UploadCloud,
  RefreshCw,
  Image as ImageIcon,
} from "lucide-react";

function getPublicProjectUrl(slug: string): string {
  if (typeof window !== "undefined" && window.location.hostname.startsWith("admin.")) {
    return `https://parlakmobilyadekorasyon.com/projeler/${slug}`;
  }
  return `/projeler/${slug}`;
}

async function uploadProjectImageToR2(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (ctx) ctx.drawImage(bitmap, 0, 0);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("WebP dönüştürme hatası"))),
      "image/webp",
      0.92,
    );
  });

  const base64Data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

  const cleanName = file.name
    .replace(/\.[^/.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");
  const res = await uploadImageToR2ServerFn({
    data: {
      fileName: `proje-${cleanName || "gorsel"}-${Date.now()}.webp`,
      base64Data,
      contentType: "image/webp",
      addToGallery: false,
    },
  });
  if (!res.success || !res.url) {
    throw new Error("Görsel yüklenemedi.");
  }
  return res.url;
}

export const Route = createFileRoute("/admin/projeler")({
  component: AdminProjelerPage,
  head: () => ({
    meta: [
      { title: "Projeler Yönetimi - Parlak Mobilya Admin" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
});

function AdminProjelerPage() {
  const { projeler, setProjeler, addProje, updateProje, deleteProje } = useAdminStore();
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProjectDetail | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const heroFileRef = useRef<HTMLInputElement>(null);
  const galleryFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getProjelerServerFn()
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) {
          setProjeler(list);
        }
      })
      .catch(() => {});
  }, [setProjeler]);

  // Form State
  const [formTitle, setFormTitle] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [formCategory, setFormCategory] = useState("Mutfak Dolapları");
  const [formMetaDesc, setFormMetaDesc] = useState("");
  const [formHeroImage, setFormHeroImage] = useState("");
  const [formGalleryImages, setFormGalleryImages] = useState<string[]>([]);
  const [galleryInput, setGalleryInput] = useState("");
  const [specMaterial, setSpecMaterial] = useState("1. Sınıf E1 Kalite MDF Lam");
  const [specDoor, setSpecDoor] = useState("Mat / Parlak Lake & Akrilik");
  const [specHardware, setSpecHardware] = useState("Frenli Samet / Blum Ray Sistemleri");
  const [specWarranty, setSpecWarranty] = useState("İşçilik ve Montaj Garantisi");
  const [formDetailsText, setFormDetailsText] = useState("");

  const categories = Array.from(new Set(projeler.map((p) => p.category)));
  const filteredProjects = projeler.filter((p) => {
    if (categoryFilter !== "all" && p.category !== categoryFilter) return false;
    return (
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  function openCreateModal() {
    setEditingSlug(null);
    setFormTitle("");
    setFormSlug("");
    setFormCategory("Mutfak Dolapları");
    setFormMetaDesc("");
    setFormHeroImage("/images/mutfak-dolaplari.webp");
    setFormGalleryImages([]);
    setSpecMaterial("1. Sınıf E1 Kalite MDF Lam");
    setSpecDoor("Mat / Parlak Lake & Akrilik");
    setSpecHardware("Frenli Samet / Blum Ray Sistemleri");
    setSpecWarranty("İşçilik ve Montaj Garantisi");
    setFormDetailsText("");
    setIsModalOpen(true);
  }

  function openEditModal(project: ProjectDetail) {
    setEditingSlug(project.slug);
    setFormTitle(project.title);
    setFormSlug(project.slug);
    setFormCategory(project.category);
    setFormMetaDesc(project.metaDesc);
    setFormHeroImage(project.heroImage);
    setFormGalleryImages(project.gallery || []);
    setSpecMaterial(project.specs?.["Gövde Malzemesi"] || "1. Sınıf E1 Kalite MDF Lam");
    setSpecDoor(project.specs?.["Kapak Seçeneği"] || "Mat / Parlak Lake & Akrilik");
    setSpecHardware(project.specs?.["Mekanizma"] || "Frenli Samet / Blum Ray Sistemleri");
    setSpecWarranty(project.specs?.["Garanti"] || "İşçilik ve Montaj Garantisi");
    setFormDetailsText((project.paragraphs || []).join("\n\n"));
    setIsModalOpen(true);
  }

  async function handleHeroUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingHero(true);
    try {
      const url = await uploadProjectImageToR2(file);
      setFormHeroImage(url);
    } catch (err: any) {
      alert(err?.message || "Kapak görseli yüklenemedi.");
    } finally {
      setUploadingHero(false);
      if (heroFileRef.current) heroFileRef.current.value = "";
    }
  }

  async function handleGalleryUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingGallery(true);
    try {
      const uploaded: string[] = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith("image/")) continue;
        uploaded.push(await uploadProjectImageToR2(file));
      }
      if (uploaded.length > 0) {
        setFormGalleryImages((prev) => [...prev, ...uploaded]);
      }
    } catch (err: any) {
      alert(err?.message || "Galeri görseli yüklenemedi.");
    } finally {
      setUploadingGallery(false);
      if (galleryFileRef.current) galleryFileRef.current.value = "";
    }
  }

  async function handleSaveProject(e: React.FormEvent) {
    e.preventDefault();
    if (isSaving) return;
    const rawSlug =
      editingSlug ||
      formSlug.trim() ||
      formTitle
        .toLowerCase()
        .replace(/ğ/g, "g")
        .replace(/ü/g, "u")
        .replace(/ş/g, "s")
        .replace(/ı/g, "i")
        .replace(/ö/g, "o")
        .replace(/ç/g, "c")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

    const existing = editingSlug ? projeler.find((p) => p.slug === editingSlug) : undefined;
    const parsedParagraphs = formDetailsText
      .split(/\n{2,}/)
      .map((s) => s.trim())
      .filter(Boolean);
    const mergedSpecs = {
      ...(existing?.specs ?? {}),
      "Gövde Malzemesi": specMaterial.trim() || "1. Sınıf E1 Kalite MDF Lam",
      "Kapak Seçeneği": specDoor.trim() || "Mat / Parlak Lake & Akrilik",
      "Mekanizma": specHardware.trim() || "Frenli Samet / Blum Ray Sistemleri",
      "Garanti": specWarranty.trim() || "İşçilik ve Montaj Garantisi",
    };

    const projectPayload: ProjectDetail = existing
      ? {
          ...existing,
          title: formTitle,
          category: formCategory,
          metaDesc: formMetaDesc,
          heroImage: formHeroImage,
          specs: mergedSpecs,
          paragraphs: parsedParagraphs.length > 0 ? parsedParagraphs : existing.paragraphs,
          gallery: formGalleryImages,
        }
      : {
          slug: rawSlug,
          title: formTitle,
          category: formCategory,
          metaTitle: `${formTitle} - Parlak Mobilya ve Dekorasyon`,
          metaDesc: formMetaDesc,
          heroImage: formHeroImage || "/images/mutfak-dolaplari.webp",
          specs: mergedSpecs,
          headings: ["Özel Tasarım & Mimari İmalat", "Kullanılan Malzeme Kalitesi", "Montaj Süreci"],
          paragraphs:
            parsedParagraphs.length > 0
              ? parsedParagraphs
              : [
                  formMetaDesc,
                  "Konya atölyemizde Ahmet Usta gözetiminde üretilen bu projede milimetrik hassasiyet ve birinci sınıf işçilik uygulanmıştır.",
                  "Müşterimizin mekan ölçülerine ve kullanım alışkanlıklarına göre özel olarak planlanıp teslim edilmiştir.",
                ],
          faqs: [
            {
              question: "Keşif ve ölçülendirme ücretli mi?",
              answer: "Konya merkez ilçelerinde (Selçuklu, Meram, Karatay) keşif ve ölçülendirme tamamen ücretsizdir.",
            },
            {
              question: "Üretim ve montaj süresi ne kadar sürer?",
              answer: "Tasarım onayından sonra 15-25 iş günü içerisinde teslim edilir.",
            },
          ],
          gallery:
            formGalleryImages.length > 0
              ? formGalleryImages
              : [formHeroImage || "/images/mutfak-dolaplari.webp"],
        };

    setIsSaving(true);
    try {
      const res = await saveProjeServerFn({ data: { project: projectPayload } });
      if (res?.projects) {
        setProjeler(res.projects);
      } else if (editingSlug) {
        updateProje(editingSlug, projectPayload);
      } else {
        addProje(projectPayload);
      }
      setIsModalOpen(false);
    } catch (err: any) {
      alert(err?.message || "Proje kaydedilirken bir hata oluştu.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AdminLayout
      title="Projeler Yönetimi"
      subtitle="Sitede yayınlanan tüm özel ölçü mobilya ve anahtar teslim projelerini düzenleyin."
      actions={
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-full bg-black px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-zinc-800 transition shadow-sm cursor-pointer"
        >
          <Plus className="size-4" />
          <span>Yeni Proje Ekle</span>
        </button>
      }
    >
      {/* Search & Category Filter Bar */}
      <div className="bg-white rounded-xl p-3.5 border border-zinc-200 mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium cursor-pointer ${
              categoryFilter === "all"
                ? "bg-zinc-900 text-white"
                : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
            }`}
          >
            Tümü ({projeler.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium cursor-pointer ${
                categoryFilter === cat
                  ? "bg-zinc-900 text-white"
                  : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="relative w-full lg:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Proje adı veya kategori ara..."
            className="w-full rounded-lg bg-zinc-50 border border-zinc-200 py-1.5 pl-9 pr-3 text-[13px] focus:bg-white focus:border-zinc-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredProjects.map((p) => (
          <div
            key={p.slug}
            className="group rounded-xl bg-white border border-zinc-200 overflow-hidden hover:border-zinc-400 transition flex flex-col justify-between"
          >
            <div>
              {/* Hero Image */}
              <div className="relative aspect-[16/10] bg-zinc-100 overflow-hidden border-b border-zinc-200">
                <img
                  src={p.heroImage}
                  alt={p.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span className="absolute top-2.5 left-2.5 rounded-md bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-900 border border-zinc-200">
                  {p.category}
                </span>
                <span className="absolute bottom-2.5 right-2.5 rounded-md bg-black/70 px-2 py-0.5 text-[10.5px] font-medium text-white inline-flex items-center gap-1">
                  <ImageIcon className="size-3" />
                  <span>{p.gallery?.length || 1}</span>
                </span>
              </div>

              <div className="p-4">
                <h3 className="font-display font-semibold text-[16px] text-zinc-900 leading-snug">
                  {p.title}
                </h3>
                <p className="mt-1.5 text-[12.5px] text-zinc-500 line-clamp-2 leading-relaxed">
                  {p.metaDesc}
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="px-4 py-3 border-t border-zinc-100 bg-zinc-50/50 flex items-center justify-between">
              <a
                href={getPublicProjectUrl(p.slug)}
                target="_blank"
                rel="noreferrer"
                className="text-[12.5px] font-medium text-zinc-600 hover:text-zinc-900 transition inline-flex items-center gap-1"
              >
                <span>Sitede Gör</span>
                <ExternalLink className="size-3.5" />
              </a>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => openEditModal(p)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 text-[12px] font-medium cursor-pointer"
                  title="Düzenle"
                >
                  <Edit3 className="size-3.5" />
                  <span>Düzenle</span>
                </button>
                <button
                  onClick={() => setDeleteTarget(p)}
                  className="p-1.5 rounded-md border border-zinc-200 bg-white text-red-600 hover:bg-red-50 transition cursor-pointer"
                  title="Sil"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Create / Edit Project Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="relative w-full max-w-2xl rounded-xl bg-white p-5 sm:p-6 shadow-2xl border border-zinc-200 my-2 sm:my-8">
            <div className="flex items-center justify-between pb-3.5 border-b border-zinc-200">
              <h3 className="font-display font-bold text-[18px] text-zinc-900">
                {editingSlug ? "Projeyi Düzenle" : "Yeni Proje Ekle"}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-zinc-400 hover:text-zinc-900 rounded-lg cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProject} className="mt-4 space-y-4 text-[13.5px]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[12px] font-semibold text-zinc-700 mb-1">
                    Proje Başlığı *
                  </label>
                  <input
                    type="text"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    placeholder="Örn: Konya Özel Ölçü Ada Mutfak"
                    required
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-[13.5px] focus:outline-none focus:border-zinc-900"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-zinc-700 mb-1">
                    Kategori *
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-[13.5px] bg-white cursor-pointer"
                  >
                    <option value="Mutfak Dolapları">Mutfak Dolapları</option>
                    <option value="Yatak Odası & Gardırop">Gardırop Modelleri</option>
                    <option value="Antre & Vestiyer">Vestiyer Modelleri</option>
                    <option value="Salon & Yaşam Alanı">TV Üniteleri</option>
                    <option value="Genç & Çocuk Odası">Çocuk Odası</option>
                    <option value="Anahtar Teslim Yenileme">Komple Ev Yenileme</option>
                  </select>
                </div>
              </div>

              {/* Cover Image with Direct Upload + URL */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[12px] font-semibold text-zinc-700">Kapak Görseli *</label>
                  <input
                    ref={heroFileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleHeroUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingHero}
                    onClick={() => heroFileRef.current?.click()}
                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-zinc-800 hover:underline cursor-pointer"
                  >
                    {uploadingHero ? (
                      <RefreshCw className="size-3 animate-spin" />
                    ) : (
                      <UploadCloud className="size-3.5" />
                    )}
                    <span>{uploadingHero ? "Yükleniyor..." : "Bilgisayardan Yükle"}</span>
                  </button>
                </div>
                <div className="flex items-center gap-3">
                  {formHeroImage && (
                    <img
                      src={formHeroImage}
                      alt="Kapak"
                      className="size-11 rounded-lg object-cover border border-zinc-200 shrink-0"
                    />
                  )}
                  <input
                    type="text"
                    value={formHeroImage}
                    onChange={(e) => setFormHeroImage(e.target.value)}
                    placeholder="/images/mutfak-dolaplari.webp"
                    required
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-[12.5px] font-mono focus:outline-none focus:border-zinc-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-zinc-700 mb-1">
                  Kısa Açıklama &amp; SEO Özeti *
                </label>
                <textarea
                  value={formMetaDesc}
                  onChange={(e) => setFormMetaDesc(e.target.value)}
                  placeholder="Proje özet açıklaması..."
                  rows={2}
                  required
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-[13px] focus:outline-none focus:border-zinc-900"
                />
              </div>

              {/* Technical Specs */}
              <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 space-y-2.5">
                <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider block">
                  Teknik Özellikler
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[12.5px]">
                  <input
                    type="text"
                    value={specMaterial}
                    onChange={(e) => setSpecMaterial(e.target.value)}
                    placeholder="Gövde Malzemesi"
                    className="rounded-md border border-zinc-300 bg-white px-2.5 py-1.5"
                  />
                  <input
                    type="text"
                    value={specDoor}
                    onChange={(e) => setSpecDoor(e.target.value)}
                    placeholder="Kapak Seçeneği"
                    className="rounded-md border border-zinc-300 bg-white px-2.5 py-1.5"
                  />
                  <input
                    type="text"
                    value={specHardware}
                    onChange={(e) => setSpecHardware(e.target.value)}
                    placeholder="Mekanizma / Ray"
                    className="rounded-md border border-zinc-300 bg-white px-2.5 py-1.5"
                  />
                  <input
                    type="text"
                    value={specWarranty}
                    onChange={(e) => setSpecWarranty(e.target.value)}
                    placeholder="Garanti"
                    className="rounded-md border border-zinc-300 bg-white px-2.5 py-1.5"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-zinc-700 mb-1">
                  Proje Detay Metni (Paragraflar arasında boş satır bırakın)
                </label>
                <textarea
                  value={formDetailsText}
                  onChange={(e) => setFormDetailsText(e.target.value)}
                  placeholder="Kullanılan malzemeler, ölçü ve montaj detayları..."
                  rows={3}
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-[13px] focus:outline-none focus:border-zinc-900"
                />
              </div>

              {/* Gallery Photos Upload + URL Adder */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[12px] font-semibold text-zinc-700">
                    Proje Galeri Fotoğrafları ({formGalleryImages.length} adet)
                  </label>
                  <input
                    ref={galleryFileRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleGalleryUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingGallery}
                    onClick={() => galleryFileRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-zinc-900 text-white text-[11.5px] font-semibold cursor-pointer"
                  >
                    {uploadingGallery ? (
                      <RefreshCw className="size-3 animate-spin" />
                    ) : (
                      <UploadCloud className="size-3.5" />
                    )}
                    <span>{uploadingGallery ? "Yükleniyor..." : "Bilgisayardan Çoklu Yükle"}</span>
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={galleryInput}
                    onChange={(e) => setGalleryInput(e.target.value)}
                    placeholder="veya görsel URL yapıştırın..."
                    className="flex-1 rounded-lg border border-zinc-300 px-3 py-1.5 text-[12.5px] font-mono focus:outline-none focus:border-zinc-900"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (galleryInput.trim()) {
                        setFormGalleryImages([...formGalleryImages, galleryInput.trim()]);
                        setGalleryInput("");
                      }
                    }}
                    className="rounded-lg border border-zinc-300 bg-zinc-100 px-3.5 py-1.5 text-[12.5px] font-medium text-zinc-800 hover:bg-zinc-200 cursor-pointer"
                  >
                    Ekle
                  </button>
                </div>

                {formGalleryImages.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-2 max-h-28 overflow-y-auto p-2 border border-zinc-200 rounded-lg bg-zinc-50">
                    {formGalleryImages.map((img, i) => (
                      <div key={i} className="relative group size-14 rounded-md overflow-hidden border border-zinc-200">
                        <img src={img} alt="Galeri" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setFormGalleryImages(formGalleryImages.filter((_, idx) => idx !== i))}
                          className="absolute inset-0 bg-red-600/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition cursor-pointer"
                        >
                          <X className="size-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Submit Buttons */}
              <div className="pt-3 border-t border-zinc-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border border-zinc-300 px-4 py-2 text-[13px] font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-lg bg-zinc-900 px-5 py-2 text-[13px] font-semibold text-white hover:bg-zinc-800 cursor-pointer disabled:opacity-50"
                >
                  {isSaving ? "Kaydediliyor..." : editingSlug ? "Değişiklikleri Kaydet" : "Projeyi Yayınla"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modern Deletion Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="relative w-full max-w-md rounded-[24px] bg-white p-6 sm:p-7 shadow-2xl border border-black/10 text-center animate-in fade-in zoom-in duration-200">
            <button
              onClick={() => setDeleteTarget(null)}
              className="absolute right-4 top-4 p-2 text-black/40 hover:text-black rounded-lg cursor-pointer"
            >
              <X className="size-5" />
            </button>

            <div className="mx-auto size-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mb-4">
              <AlertTriangle className="size-6" />
            </div>

            <h3 className="text-[19px] font-display font-semibold text-[#09090b]">
              Projeyi Silmek İstiyor musunuz?
            </h3>
            <p className="mt-2 text-[13.5px] text-black/60 leading-relaxed">
              <strong className="text-black">"{deleteTarget.title}"</strong> projesi siteden ve projeler listesinden kaldırılacaktır.
            </p>

            <div className="flex items-center justify-center gap-3 mt-6">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 rounded-full border border-black/15 bg-white py-2.5 text-[14px] font-medium text-ink hover:bg-black/5 transition cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={async () => {
                  const targetSlug = deleteTarget.slug;
                  setDeleteTarget(null);
                  try {
                    const res = await deleteProjeServerFn({ data: { slug: targetSlug } });
                    if (res?.projects) {
                      setProjeler(res.projects);
                    } else {
                      deleteProje(targetSlug);
                    }
                  } catch {
                    deleteProje(targetSlug);
                  }
                }}
                className="flex-1 rounded-full bg-red-600 py-2.5 text-[14px] font-semibold text-white hover:bg-red-700 transition shadow-sm cursor-pointer"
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
