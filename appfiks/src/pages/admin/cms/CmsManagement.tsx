import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Building,
  CheckCircle2,
  Globe,
  HelpCircle,
  Image as ImageIcon,
  Images,
  Info,
  Layers,
  Loader2,
  MapPin,
  RotateCcw,
  Save,
  Sparkles,
  Users,
  X,
} from "lucide-react";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  ambilKontenCmsAdmin,
  ambilKontenCmsPublik,
} from "@/store/slices/cmsSlice";
import { cmsApi } from "@/services/api/cmsApi";
import type { DataBulkUpdateCms } from "@/services/api/cmsApi";
import { ROUTES } from "@/config/routes";
import { Button } from "@/components/ui/Button";
import { CmsManagementSkeleton } from "@/components/ui/Skeleton";

import {
  type CmsTab,
  type UnifiedCmsState,
  DEFAULT_CMS_STATE,
  clearDraftFromStorage,
  getModifiedTabs,
  loadDraftFromStorage,
  mergeAdminContentToCmsState,
  saveDraftToStorage,
} from "./cmsTypes";
import { CmsTabBranding } from "./components/CmsTabBranding";
import { CmsTabHero } from "./components/CmsTabHero";
import { CmsTabAbout } from "./components/CmsTabAbout";
import { CmsTabOfficers } from "./components/CmsTabOfficers";
import { CmsTabServices } from "./components/CmsTabServices";
import { CmsTabGallery } from "./components/CmsTabGallery";
import { CmsTabContact } from "./components/CmsTabContact";
import { CmsTabFaqs } from "./components/CmsTabFaqs";

const TABS: { id: CmsTab; label: string; path: string; icon: any }[] = [
  {
    id: "branding",
    label: "Logo & Navbar",
    path: ROUTES.admin.konten.root,
    icon: ImageIcon,
  },
  {
    id: "hero",
    label: "Hero Banner",
    path: ROUTES.admin.konten.hero,
    icon: Sparkles,
  },
  {
    id: "about",
    label: "Tentang & Misi",
    path: ROUTES.admin.konten.about,
    icon: Building,
  },
  {
    id: "officers",
    label: "Pengurus",
    path: ROUTES.admin.konten.officers,
    icon: Users,
  },
  {
    id: "services",
    label: "Layanan",
    path: ROUTES.admin.konten.services,
    icon: Layers,
  },
  {
    id: "gallery",
    label: "Galeri",
    path: ROUTES.admin.konten.gallery,
    icon: Images,
  },
  {
    id: "contact",
    label: "Kontak & Peta",
    path: ROUTES.admin.konten.contact,
    icon: MapPin,
  },
  {
    id: "faqs",
    label: "FAQ",
    path: ROUTES.admin.konten.faqs,
    icon: HelpCircle,
  },
];

export default function CmsManagement() {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const navigate = useNavigate();

  const { kontenAdmin, memuatKontenAdmin } = useAppSelector(
    (state) => state.cms
  );

  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error" | "info";
  } | null>(null);

  const showToast = useCallback(
    (message: string, type: "success" | "error" | "info" = "success") => {
      setToast({ message, type });
      setTimeout(() => {
        setToast((curr) => (curr?.message === message ? null : curr));
      }, 3500);
    },
    []
  );

  // Tentukan tab aktif dari URL tanpa me-remount komponen
  const activeTab: CmsTab = useMemo(() => {
    const p = location.pathname.toLowerCase();
    if (p.includes("/hero")) return "hero";
    if (p.includes("/tentang") || p.includes("/about")) return "about";
    if (p.includes("/pengurus") || p.includes("/officers")) return "officers";
    if (p.includes("/layanan") || p.includes("/services")) return "services";
    if (p.includes("/galeri") || p.includes("/gallery")) return "gallery";
    if (p.includes("/kontak") || p.includes("/contact")) return "contact";
    if (p.includes("/faq")) return "faqs";
    return "branding";
  }, [location.pathname]);

  const switchTab = (tab: CmsTab) => {
    const target = TABS.find((t) => t.id === tab);
    if (target) {
      navigate(target.path);
    }
  };

  // Inisialisasi draft dari localStorage agar tidak hilang saat refresh
  const [draft, setDraft] = useState<UnifiedCmsState>(() => {
    const stored = loadDraftFromStorage();
    if (stored) {
      return {
        ...DEFAULT_CMS_STATE,
        ...stored,
        branding: { ...DEFAULT_CMS_STATE.branding, ...(stored.branding || {}) },
        hero: { ...DEFAULT_CMS_STATE.hero, ...(stored.hero || {}) },
        about: { ...DEFAULT_CMS_STATE.about, ...(stored.about || {}) },
        contact: { ...DEFAULT_CMS_STATE.contact, ...(stored.contact || {}) },
      };
    }
    return DEFAULT_CMS_STATE;
  });

  const [savedSnapshot, setSavedSnapshot] =
    useState<UnifiedCmsState>(DEFAULT_CMS_STATE);
  const [hasRestoredDraft, setHasRestoredDraft] = useState<boolean>(() =>
    Boolean(loadDraftFromStorage())
  );
  const [isServerSynced, setIsServerSynced] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  // Fetch data admin CMS hanya sekali saat awal jika belum dimuat
  useEffect(() => {
    dispatch(ambilKontenCmsAdmin());
  }, [dispatch]);

  // Sinkronisasi data dari server saat kontenAdmin tiba
  useEffect(() => {
    if (!kontenAdmin) return;

    const serverState = mergeAdminContentToCmsState(kontenAdmin);
    setSavedSnapshot(JSON.parse(JSON.stringify(serverState)));

    if (!isServerSynced) {
      const storedDraft = loadDraftFromStorage();
      if (storedDraft) {
        // Pertahankan draf lokal hasil edit sebelumnya, namun perbarui list item server
        setDraft((prev) => ({
          ...prev,
          officers: serverState.officers,
          services: serverState.services,
          gallery: serverState.gallery,
        }));
      } else {
        setDraft(JSON.parse(JSON.stringify(serverState)));
      }
      setIsServerSynced(true);
    } else {
      // Jika user sedang tidak mengedit modal list, sinkronkan list server
      setDraft((prev) => ({
        ...prev,
        officers: serverState.officers,
        services: serverState.services,
        gallery: serverState.gallery,
      }));
    }
  }, [kontenAdmin, isServerSynced]);

  // Deteksi modifikasi per tab
  const modifiedTabs = useMemo(
    () => getModifiedTabs(draft, savedSnapshot),
    [draft, savedSnapshot]
  );

  const modifiedTabNames = useMemo(() => {
    const list: string[] = [];
    if (modifiedTabs.branding) list.push("Logo & Navbar");
    if (modifiedTabs.hero) list.push("Hero Banner");
    if (modifiedTabs.about) list.push("Tentang & Misi");
    if (modifiedTabs.contact) list.push("Kontak & Peta");
    if (modifiedTabs.faqs) list.push("FAQ");
    return list;
  }, [modifiedTabs]);

  const totalModified = modifiedTabNames.length;
  const isAnyTabModified = totalModified > 0;

  // Simpan otomatis ke localStorage setiap kali draft berubah
  useEffect(() => {
    if (!isServerSynced) return;
    if (isAnyTabModified) {
      saveDraftToStorage(draft);
    } else {
      clearDraftFromStorage();
    }
  }, [draft, isAnyTabModified, isServerSynced]);

  const handleResetDraft = () => {
    if (
      !window.confirm(
        "Batalkan semua perubahan draf yang belum disimpan dan muat ulang dari server?"
      )
    ) {
      return;
    }
    clearDraftFromStorage();
    setDraft(JSON.parse(JSON.stringify(savedSnapshot)));
    setHasRestoredDraft(false);
    showToast("Draf berhasil dikembalikan ke versi server terbaru", "info");
  };

  const refreshAllCms = useCallback(() => {
    dispatch(ambilKontenCmsAdmin({ paksa: true }));
    dispatch(ambilKontenCmsPublik({ paksa: true }));
  }, [dispatch]);

  // Simpan semua perubahan sekaligus ke backend (Bulk Update)
  const handleSaveAll = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);

    try {
      const bulkPayload: DataBulkUpdateCms = {
        branding: {
          logo_url: draft.branding.logo_url || "/assets/logo.png",
          site_title: draft.branding.site_title,
          tagline: draft.branding.tagline,
          favicon_url: draft.branding.favicon_url,
        },
        hero: {
          badge: draft.hero.badge || "Koperasi Konsumen Berizin Akta No. 29/2023",
          title_line1: draft.hero.title_line1 || "Koperasi Peduli",
          title_highlight: draft.hero.title_highlight || "BURUH MIGRAN",
          title_line2: draft.hero.title_line2 || "INDRAMAYU.",
          description: draft.hero.description || "",
          cta_text: draft.hero.cta_text || "Daftar Calon Anggota",
          image_url: draft.hero.image_url || "",
          member_count_badge:
            draft.hero.member_count_badge || "500+ Anggota Aktif",
          tagline_badge:
            draft.hero.tagline_badge || "Pemberdayaan Purna PMI & Desa",
        },
        about: {
          badge: draft.about.badge || "( Profil Koperasi & Legalitas )",
          headline:
            draft.about.headline ||
            "Wadah Gotong Royong & Kemandirian Ekonomi Bersama",
          description: draft.about.description || "",
          image_url: draft.about.image_url || "",
          image_caption: draft.about.image_caption || "",
          legal_number:
            draft.about.legal_number ||
            "Akta Pendirian Nomor 29 Tanggal 24 Mei 2023",
          legal_date: draft.about.legal_date || "24 Mei 2023",
          jurisdiction:
            draft.about.jurisdiction ||
            "Kementerian Koperasi dan Usaha Kecil dan Menengah Republik Indonesia",
          foundation_principle:
            draft.about.foundation_principle || "Pancasila & UUD 1945",
          vision: draft.about.vision || "",
          missions: draft.about.missions || [],
        },
        contact: {
          address: draft.contact.address || "",
          phone: draft.contact.phone || "",
          whatsapp: draft.contact.whatsapp || draft.contact.phone || "",
          email: draft.contact.email || "",
          operating_hours: draft.contact.operating_hours || "",
          google_maps_url: draft.contact.google_maps_url || "",
          map_title:
            draft.contact.map_title || "Kantor Koperasi Peduli Buruh Migran",
          map_address:
            draft.contact.map_address || draft.contact.address || "",
          latitude: draft.contact.latitude ?? -6.4633,
          longitude: draft.contact.longitude ?? 108.4527,
          zoom: draft.contact.zoom ?? 16,
        },
        faqs: draft.faqs || [],
      };

      const res = await cmsApi.bulkUpdate(bulkPayload);

      clearDraftFromStorage();
      setHasRestoredDraft(false);
      setSavedSnapshot(JSON.parse(JSON.stringify(draft)));

      await dispatch(ambilKontenCmsAdmin({ paksa: true })).unwrap();
      await dispatch(ambilKontenCmsPublik({ paksa: true })).unwrap();

      setIsSaved(true);
      const savedCount = res?.saved_sections?.length || totalModified || 1;
      showToast(
        `Perubahan ${savedCount} bagian CMS berhasil disimpan dan dipublikasikan!`,
        "success"
      );
      setTimeout(() => setIsSaved(false), 4000);
    } catch (err: any) {
      console.error("Bulk save CMS error:", err);
      showToast(
        err?.message ||
          "Gagal menyimpan ke server. Pastikan koneksi internet stabil.",
        "error"
      );
    } finally {
      setIsSaving(false);
    }
  };

  const isLoadingInitial = memuatKontenAdmin && !kontenAdmin && !hasRestoredDraft;

  return (
    <div className="space-y-6 w-full">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border backdrop-blur-md animate-in slide-in-from-top-3 duration-200 text-xs font-bold bg-white/95 text-stone-800 border-stone-200">
          {toast.type === "success" && (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          )}
          {toast.type === "error" && (
            <X className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          {toast.type === "info" && (
            <Info className="w-4 h-4 text-blue-600 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-[#DCE3DE] shadow-xs">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold mb-2">
            <Globe className="w-3.5 h-3.5" />
            <span>Manajemen Landing Page Publik</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-[#17211C] tracking-tight">
            Kustomisasi Konten & Peta CMS
          </h1>
          <p className="text-xs sm:text-sm text-[#526158] mt-1">
            Ubah logo navbar, banner hero, legalitas, pengurus, layanan, galeri, serta peta interaktif kantor secara real-time.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {isSaved && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              <span>Tersimpan ke Web!</span>
            </span>
          )}

          <Button
            variant="primary"
            type="button"
            disabled={isSaving}
            onClick={() => handleSaveAll()}
            className={`min-w-[170px] ${
              isAnyTabModified ? "ring-2 ring-emerald-500/50 shadow-md" : ""
            }`}
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                <span>Menyimpan...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                <span>
                  {isAnyTabModified
                    ? `Simpan Semua (${totalModified})`
                    : "Simpan Perubahan"}
                </span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Banner Notifikasi Draft Multi-Tab */}
      {isAnyTabModified && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-amber-900 text-xs animate-fadeIn shadow-2xs">
          <div className="flex items-start sm:items-center gap-3">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse shrink-0 mt-1 sm:mt-0" />
            <div className="leading-relaxed">
              <strong>
                {totalModified} menu memiliki perubahan tersimpan di draf:
              </strong>{" "}
              <span className="font-bold text-amber-950 underline decoration-amber-300 decoration-2">
                {modifiedTabNames.join(", ")}
              </span>
              . Draf tersimpan otomatis di browser Anda meskipun berpindah section atau me-refresh halaman.
            </div>
          </div>

          <button
            type="button"
            onClick={handleResetDraft}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-amber-300 text-amber-900 font-bold hover:bg-amber-100 transition-colors shrink-0 cursor-pointer self-end sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Draf</span>
          </button>
        </div>
      )}

      {/* Tab Navigation Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none border-b border-stone-200">
        {TABS.map((t) => {
          const IconComp = t.icon;
          const isActive = activeTab === t.id;
          const isTabModified = (modifiedTabs as Record<string, boolean>)[t.id];

          return (
            <button
              key={t.id}
              type="button"
              onClick={() => switchTab(t.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                isActive
                  ? "bg-emerald-700 text-white shadow-xs"
                  : "bg-white text-stone-600 border border-stone-200 hover:bg-stone-50 hover:text-stone-900"
              }`}
            >
              <IconComp
                className={`w-4 h-4 ${isActive ? "text-white" : "text-stone-500"}`}
              />
              <span>{t.label}</span>
              {isTabModified && (
                <span
                  className={`w-2 h-2 rounded-full ${
                    isActive ? "bg-amber-300" : "bg-amber-500"
                  } animate-pulse`}
                  title="Ada perubahan belum tersimpan di bagian ini"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Main Content */}
      {isLoadingInitial ? (
        <CmsManagementSkeleton />
      ) : (
        <form onSubmit={handleSaveAll} className="space-y-6">
          {activeTab === "branding" && (
            <CmsTabBranding
              branding={draft.branding}
              onChange={(branding) => setDraft((prev) => ({ ...prev, branding }))}
            />
          )}

          {activeTab === "hero" && (
            <CmsTabHero
              hero={draft.hero}
              onChange={(hero) => setDraft((prev) => ({ ...prev, hero }))}
            />
          )}

          {activeTab === "about" && (
            <CmsTabAbout
              about={draft.about}
              onChange={(about) => setDraft((prev) => ({ ...prev, about }))}
              showToast={showToast}
            />
          )}

          {activeTab === "officers" && (
            <CmsTabOfficers
              officers={draft.officers}
              onChange={(officers) =>
                setDraft((prev) => ({ ...prev, officers }))
              }
              onRefresh={refreshAllCms}
              showToast={showToast}
            />
          )}

          {activeTab === "services" && (
            <CmsTabServices
              services={draft.services}
              onChange={(services) =>
                setDraft((prev) => ({ ...prev, services }))
              }
              onRefresh={refreshAllCms}
              showToast={showToast}
            />
          )}

          {activeTab === "gallery" && (
            <CmsTabGallery
              gallery={draft.gallery}
              onChange={(gallery) =>
                setDraft((prev) => ({ ...prev, gallery }))
              }
              onRefresh={refreshAllCms}
              showToast={showToast}
            />
          )}

          {activeTab === "contact" && (
            <CmsTabContact
              contact={draft.contact}
              onChange={(contact) =>
                setDraft((prev) => ({ ...prev, contact }))
              }
            />
          )}

          {activeTab === "faqs" && (
            <CmsTabFaqs
              faqs={draft.faqs}
              onChange={(faqs) => setDraft((prev) => ({ ...prev, faqs }))}
              onRefresh={refreshAllCms}
              showToast={showToast}
            />
          )}

          {/* Footer Action Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-5 bg-white rounded-2xl border border-[#DCE3DE] shadow-xs">
            <div className="text-xs text-stone-500">
              {isAnyTabModified ? (
                <span className="font-semibold text-amber-900">
                  Terdapat perubahan pada: {modifiedTabNames.join(", ")}. Klik tombol simpan untuk mempublikasikannya.
                </span>
              ) : (
                <span>
                  Semua konten tersinkronisasi dengan versi website publik.
                </span>
              )}
            </div>

            <Button
              variant="primary"
              type="submit"
              disabled={isSaving}
              className={`min-w-[190px] ${
                isAnyTabModified ? "ring-2 ring-emerald-500/50 shadow-md" : ""
              }`}
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  <span>Menyimpan ke Web...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  <span>
                    {isAnyTabModified
                      ? `Simpan Semua Perubahan (${totalModified})`
                      : "Simpan Perubahan Web"}
                  </span>
                </>
              )}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
