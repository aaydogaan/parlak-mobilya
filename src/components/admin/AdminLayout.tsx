import { type ReactNode, useState, useEffect } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { Toaster } from "sonner";
import {
  LayoutDashboard,
  Inbox,
  FolderKanban,
  FileText,
  Image as ImageIcon,
  Settings,
  ExternalLink,
  LogOut,
  Menu,
  X,
  ChevronRight,
  Briefcase,
  Users,
  Building2,
  Package,
  Ruler,
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  Calendar as CalendarIcon,
  BarChart3,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
} from "lucide-react";
import { useAdminStore } from "@/lib/admin/adminStore";
import { AdminLoginPage } from "@/components/admin/AdminLoginPage";
import { getGaleriImagesServerFn } from "@/lib/server/galeri";
import { getTaleplerServerFn } from "@/lib/server/talepler";
import { getBlogPostsServerFn } from "@/lib/server/blog";
import { getProjelerServerFn } from "@/lib/server/projeler";

interface Props {
  children: ReactNode;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  stickyHeader?: boolean;
}

export function AdminLayout({
  children,
  title,
  subtitle,
  actions,
  stickyHeader = true,
}: Props) {
  const location = useLocation();
  const {
    isAuthenticated,
    logout,
    talepler,
    setTalepler,
    projeler,
    setProjeler,
    setBlogPosts,
    galeriImages,
    setGaleriImages,
    checkSession,
    authChecked,
  } = useAdminStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [openGroups, setOpenGroups] = useState({
    main: true,
    business: true,
    system: true,
  });
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    const prevOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.overscrollBehavior = prevOverscroll;
    };
  }, [mobileOpen]);

  useEffect(() => {
    setMounted(true);
    try {
      if (localStorage.getItem("pm_admin_sidebar_collapsed") === "1") {
        setSidebarCollapsed(true);
      }
    } catch {
      // ignore
    }
    checkSession();

    // Google ve arama motorlarının admin paneli indekslemesini engelle
    let metaRobots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!metaRobots) {
      metaRobots = document.createElement("meta");
      metaRobots.name = "robots";
      document.head.appendChild(metaRobots);
    }
    metaRobots.content = "noindex, nofollow";
  }, [checkSession]);

  useEffect(() => {
    if (!isAuthenticated) return;

    // Live sync actual gallery count from database
    getGaleriImagesServerFn()
      .then((imgs) => {
        if (imgs && Array.isArray(imgs)) {
          setGaleriImages(imgs);
        }
      })
      .catch(() => {});

    // Live sync customer requests (talepler) from database
    getTaleplerServerFn()
      .then((res) => {
        if (res?.talepler) {
          setTalepler(res.talepler);
        }
      })
      .catch(() => {});

    // Live sync blog posts & projects counts from database
    getBlogPostsServerFn({ data: { includeDrafts: true } })
      .then((posts) => {
        if (Array.isArray(posts)) {
          setBlogPosts(posts);
        }
      })
      .catch(() => {});

    getProjelerServerFn()
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) {
          setProjeler(list);
        }
      })
      .catch(() => {});
  }, [isAuthenticated, setGaleriImages, setTalepler, setBlogPosts, setProjeler]);

  if (!mounted || !authChecked) {
    return (
      <div className="min-h-screen bg-[#faf8f5] flex items-center justify-center font-display">
        <div className="flex flex-col items-center gap-3">
          <div className="size-9 rounded-full border-2 border-black border-t-transparent animate-spin" />
          <p className="text-[13px] font-medium text-black/60">Güvenli oturum doğrulanıyor...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AdminLoginPage />;
  }

  const newTaleplerCount = talepler.filter((t) => t.status === "Yeni").length;

  const navItems = [
    {
      to: "/admin/dashboard",
      label: "Genel Bakış",
      icon: LayoutDashboard,
      active: location.pathname === "/admin/dashboard" || location.pathname === "/admin",
    },
    {
      to: "/admin/talepler",
      label: "Keşif Talepleri",
      icon: Inbox,
      badge: newTaleplerCount > 0 ? newTaleplerCount : undefined,
      active: location.pathname.startsWith("/admin/talepler"),
    },
    {
      to: "/admin/projeler",
      label: "Projelerimiz",
      icon: FolderKanban,
      count: projeler.length,
      active: location.pathname.startsWith("/admin/projeler"),
    },
    {
      to: "/admin/blog",
      label: "Blog Yazıları",
      icon: FileText,
      active: location.pathname.startsWith("/admin/blog"),
    },
    {
      to: "/admin/galeri",
      label: "Galeri",
      icon: ImageIcon,
      count: galeriImages.length,
      active: location.pathname.startsWith("/admin/galeri"),
    },
  ];

  const businessItems = [
    {
      to: "/admin/isletme",
      label: "İşletme Özeti",
      icon: Briefcase,
      active: location.pathname === "/admin/isletme" || location.pathname === "/admin/isletme/",
    },
    {
      to: "/admin/isletme/siparisler",
      label: "Satış & Siparişler",
      icon: Package,
      active: location.pathname.startsWith("/admin/isletme/siparisler"),
    },
    {
      to: "/admin/isletme/kenar-bantlama",
      label: "Kenar Bantlama",
      icon: Ruler,
      active: location.pathname.startsWith("/admin/isletme/kenar-bantlama"),
    },
    {
      to: "/admin/isletme/musteriler",
      label: "Müşteriler",
      icon: Users,
      active: location.pathname.startsWith("/admin/isletme/musteriler"),
    },
    {
      to: "/admin/isletme/tedarikciler",
      label: "Tedarikçiler",
      icon: Building2,
      active: location.pathname.startsWith("/admin/isletme/tedarikciler"),
    },
    {
      to: "/admin/isletme/alacaklar",
      label: "Alacaklar",
      icon: ArrowDownLeft,
      active: location.pathname.startsWith("/admin/isletme/alacaklar"),
    },
    {
      to: "/admin/isletme/borclar",
      label: "Borçlar",
      icon: ArrowUpRight,
      active: location.pathname.startsWith("/admin/isletme/borclar"),
    },
    {
      to: "/admin/isletme/odeme-takvimi",
      label: "Ödeme Takvimi",
      icon: CalendarClock,
      active: location.pathname.startsWith("/admin/isletme/odeme-takvimi"),
    },
    {
      to: "/admin/isletme/takvim",
      label: "Genel Takvim",
      icon: CalendarIcon,
      active: location.pathname.startsWith("/admin/isletme/takvim"),
    },
    {
      to: "/admin/isletme/raporlar",
      label: "Raporlar",
      icon: BarChart3,
      active: location.pathname.startsWith("/admin/isletme/raporlar"),
    },
  ];

  const settingItems = [
    {
      to: "/admin/ayarlar",
      label: "Site Ayarları",
      icon: Settings,
      active: location.pathname.startsWith("/admin/ayarlar"),
    },
  ];

  function toggleCollapse() {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("pm_admin_sidebar_collapsed", next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  }

  function toggleGroup(key: "main" | "business" | "system") {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <div className="min-h-screen bg-[#f5f5f4] text-[#09090b] flex flex-col lg:flex-row font-display">
      <Toaster richColors position="top-center" closeButton />
      {/* Mobile & Tablet Top Header (< lg) */}
      <div className="no-print lg:hidden bg-[#111113] text-white px-4 py-3 flex items-center justify-between border-b border-white/10 sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <img
            src="/images/logo-header.png"
            alt="Parlak Mobilya"
            className="h-6 w-auto object-contain brightness-0 invert"
          />
          <span className="font-semibold text-[14.5px] tracking-tight text-white/90">Yönetim Paneli</span>
        </div>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-lg bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
          aria-label="Menüyü Aç/Kapat"
        >
          {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {/* Mobile & Tablet Drawer Backdrop Overlay */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="no-print fixed inset-0 bg-black/60 backdrop-blur-xs z-[45] lg:hidden touch-none"
        />
      )}

      {/* Sidebar - Collapsible Corporate Dark Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 bg-[#111113] text-[#a1a1aa] flex flex-col justify-between overflow-y-auto overscroll-contain transition-all duration-200 ease-in-out lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 lg:shadow-none ${
          sidebarCollapsed ? "lg:w-[74px] lg:px-2.5 lg:py-4" : "lg:w-[248px] lg:p-4"
        } w-[264px] p-4 ${
          mobileOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        }`}
      >
        <div>
          {/* Brand Logo & Collapse Button */}
          <div className="flex items-center justify-between pb-4 pt-1 border-b border-white/10 gap-2">
            {!sidebarCollapsed && (
              <Link to="/admin/dashboard" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 min-w-0">
                <img
                  src="/images/logo-header.png"
                  alt="Parlak Mobilya"
                  className="h-6 max-w-[140px] w-auto object-contain brightness-0 invert"
                />
              </Link>
            )}
            <div className={`flex items-center gap-1.5 ${sidebarCollapsed ? "mx-auto" : ""}`}>
              <button
                type="button"
                onClick={toggleCollapse}
                title={sidebarCollapsed ? "Menüyü Genişlet" : "Menüyü Daralt"}
                className="hidden lg:inline-flex p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                {sidebarCollapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
              </button>
              <button
                onClick={() => setMobileOpen(false)}
                className="lg:hidden p-1.5 text-white/50 hover:text-white cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          {/* Nav Group 1: MAIN */}
          <div className="mt-5">
            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={() => toggleGroup("main")}
                className="w-full flex items-center justify-between text-[10.5px] font-semibold text-white/45 tracking-wider uppercase px-2.5 mb-1.5 font-mono hover:text-white/70 cursor-pointer"
              >
                <span>ANA MENÜ</span>
                <ChevronDown className={`size-3.5 transition-transform ${openGroups.main ? "" : "-rotate-90"}`} />
              </button>
            )}
            {(openGroups.main || sidebarCollapsed) && (
              <nav className="space-y-0.5">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      title={sidebarCollapsed ? item.label : undefined}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center ${
                        sidebarCollapsed ? "justify-center px-2 py-2.5" : "justify-between px-3 py-2"
                      } rounded-lg text-[13.5px] font-medium transition-all ${
                        item.active
                          ? "bg-white/12 text-white font-semibold"
                          : "hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className={`size-[17px] shrink-0 ${item.active ? "text-white" : "text-white/60"}`} />
                        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </div>
                      {!sidebarCollapsed && (
                        item.badge ? (
                          <span className="px-1.5 py-0.5 rounded-md bg-white text-black text-[10.5px] font-bold">
                            {item.badge}
                          </span>
                        ) : item.count !== undefined ? (
                          <span className="text-[11.5px] text-white/40 font-mono">{item.count}</span>
                        ) : null
                      )}
                    </Link>
                  );
                })}
              </nav>
            )}
          </div>

          {/* Nav Group 2: İŞLETME YÖNETİMİ */}
          <div className="mt-5">
            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={() => toggleGroup("business")}
                className="w-full flex items-center justify-between text-[10.5px] font-semibold text-white/45 tracking-wider uppercase px-2.5 mb-1.5 font-mono hover:text-white/70 cursor-pointer"
              >
                <span>İŞLETME YÖNETİMİ</span>
                <ChevronDown className={`size-3.5 transition-transform ${openGroups.business ? "" : "-rotate-90"}`} />
              </button>
            )}
            {(openGroups.business || sidebarCollapsed) && (
              <nav className="space-y-0.5">
                {businessItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      title={sidebarCollapsed ? item.label : undefined}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center ${
                        sidebarCollapsed ? "justify-center px-2 py-2.5" : "justify-between px-3 py-2"
                      } rounded-lg text-[13.5px] font-medium transition-all ${
                        item.active
                          ? "bg-white/12 text-white font-semibold"
                          : "hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className={`size-[17px] shrink-0 ${item.active ? "text-white" : "text-white/60"}`} />
                        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </div>
                    </Link>
                  );
                })}
              </nav>
            )}
          </div>

          {/* Nav Group 3: SYSTEM & SETTINGS */}
          <div className="mt-5">
            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={() => toggleGroup("system")}
                className="w-full flex items-center justify-between text-[10.5px] font-semibold text-white/45 tracking-wider uppercase px-2.5 mb-1.5 font-mono hover:text-white/70 cursor-pointer"
              >
                <span>AYARLAR & SİSTEM</span>
                <ChevronDown className={`size-3.5 transition-transform ${openGroups.system ? "" : "-rotate-90"}`} />
              </button>
            )}
            {(openGroups.system || sidebarCollapsed) && (
              <nav className="space-y-0.5">
                {settingItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      title={sidebarCollapsed ? item.label : undefined}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center ${
                        sidebarCollapsed ? "justify-center px-2 py-2.5" : "justify-between px-3 py-2"
                      } rounded-lg text-[13.5px] font-medium transition-all ${
                        item.active
                          ? "bg-white/12 text-white font-semibold"
                          : "hover:bg-white/5 hover:text-white"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className={`size-[17px] shrink-0 ${item.active ? "text-white" : "text-white/60"}`} />
                        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </div>
                    </Link>
                  );
                })}

                <a
                  href={
                    typeof window !== "undefined" && window.location.hostname.startsWith("admin.")
                      ? "https://parlakmobilyadekorasyon.com/"
                      : "/"
                  }
                  target="_blank"
                  rel="noreferrer"
                  title={sidebarCollapsed ? "Canlı Siteyi Gör" : undefined}
                  className={`flex items-center ${
                    sidebarCollapsed ? "justify-center px-2 py-2.5" : "justify-between px-3 py-2"
                  } rounded-lg text-[13.5px] font-medium hover:bg-white/5 hover:text-white transition text-white/70`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ExternalLink className="size-[17px] shrink-0 text-white/50" />
                    {!sidebarCollapsed && <span className="truncate">Canlı Siteyi Gör</span>}
                  </div>
                  {!sidebarCollapsed && <ChevronRight className="size-3.5 text-white/30" />}
                </a>
              </nav>
            )}
          </div>
        </div>

        {/* Bottom User / Logout */}
        <div className="mt-6 pt-3 border-t border-white/10">
          <div className={`flex items-center ${sidebarCollapsed ? "justify-center" : "justify-between px-1"}`}>
            {!sidebarCollapsed && (
              <div className="flex items-center gap-2.5 overflow-hidden">
                <div className="size-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center text-white text-xs font-bold shrink-0">
                  EP
                </div>
                <div className="truncate">
                  <span className="text-[12.5px] font-medium text-white block truncate">
                    Emre Parlak
                  </span>
                  <span className="text-[11px] text-white/50 block truncate">
                    Yönetici
                  </span>
                </div>
              </div>
            )}
            <button
              onClick={async () => {
                await logout();
              }}
              title="Çıkış Yap"
              className="p-2 text-white/55 hover:text-white hover:bg-white/10 rounded-lg transition cursor-pointer"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-x-clip">
        {/* Top Breadcrumb / Action Bar */}
        <header
          className={`px-4 py-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-200 bg-white ${
            stickyHeader ? "sticky top-0 z-30" : ""
          }`}
        >
          <div className="min-w-0">
            <h1 className="text-[20px] sm:text-[24px] font-display font-semibold tracking-tight text-zinc-900 truncate">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-0.5 text-[13px] text-zinc-500">
                {subtitle}
              </p>
            )}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
        </header>

        {/* Page Body */}
        <div className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1600px] w-full mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
