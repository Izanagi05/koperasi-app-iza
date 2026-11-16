import type {
  CmsAboutPayload,
  CmsBrandingPayload,
  CmsContactPayload,
  CmsFaqPayload,
  CmsGalleryPayload,
  CmsHeroPayload,
  CmsMissionPayload,
  CmsOfficerPayload,
  CmsServicePayload,
  KontenCmsAdmin,
} from "@/services/api/cmsApi";

export type CmsTab =
  | "branding"
  | "hero"
  | "about"
  | "officers"
  | "services"
  | "gallery"
  | "contact"
  | "faqs";

export interface UnifiedCmsState {
  branding: CmsBrandingPayload;
  hero: CmsHeroPayload;
  about: CmsAboutPayload & { missions: CmsMissionPayload[] };
  officers: CmsOfficerPayload[];
  services: CmsServicePayload[];
  gallery: CmsGalleryPayload[];
  contact: CmsContactPayload;
  faqs: CmsFaqPayload[];
}

export const CMS_DRAFT_STORAGE_KEY = "simk_cms_draft_v1";

export const DEFAULT_CMS_STATE: UnifiedCmsState = {
  branding: {
    logo_url: "/assets/logo.png",
    site_title: "Koperasi Peduli Buruh Migran",
    tagline: "Indramayu",
    favicon_url: null,
  },
  hero: {
    badge: "Koperasi Konsumen Berizin Akta No. 29/2023",
    title_line1: "Koperasi Peduli",
    title_highlight: "BURUH MIGRAN",
    title_line2: "INDRAMAYU.",
    description:
      "Membangun kemandirian ekonomi purna Pekerja Migran Indonesia (PMI) beserta keluarganya melalui ekosistem koperasi yang transparan, profesional, dan berbasis asas kekeluargaan.",
    cta_text: "Daftar Calon Anggota",
    image_url:
      "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=800&h=1060&fit=crop",
    member_count_badge: "500+ Anggota Aktif",
    tagline_badge: "Pemberdayaan Purna PMI & Desa",
  },
  about: {
    badge: "( Profil Koperasi & Legalitas )",
    headline: "Wadah Gotong Royong & Kemandirian Ekonomi Bersama",
    description:
      "Koperasi Konsumen Peduli Buruh Migran Indonesia didirikan berlandaskan kepedulian mendalam terhadap masa depan ekonomi para pahlawan devisa setelah purna tugas.",
    image_url:
      "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1200&auto=format&fit=crop&q=80",
    image_caption:
      "Musyawarah mufakat pembentukan struktur pengurus dan pengawas koperasi.",
    legal_number: "Akta Pendirian Nomor 29 Tanggal 24 Mei 2023",
    legal_date: "24 Mei 2023",
    jurisdiction:
      "Kementerian Koperasi dan Usaha Kecil dan Menengah Republik Indonesia",
    foundation_principle: "Pancasila & UUD 1945",
    vision:
      "Menjadi koperasi konsumsi dan pemberdayaan ekonomi terdepan yang mensejahterakan seluruh purna buruh migran dan masyarakat Indramayu secara mandiri, berkeadilan, dan bermartabat.",
    missions: [
      {
        num_label: "01",
        title: "Perlindungan & Edukasi Finansial Purna Tugas",
        description:
          "Mengedukasi pengelolaan keuangan remitansi agar produktif dan berkelanjutan bagi keluarga purna PMI.",
        tag: "Inklusi Finansial",
      },
      {
        num_label: "02",
        title: "Penyediaan Unit Usaha & Sembako Terjangkau",
        description:
          "Mengembangkan toko ritel kebutuhan primer berkualitas dengan harga bersahabat bagi seluruh anggota koperasi.",
        tag: "Sembako Murah",
      },
      {
        num_label: "03",
        title: "Simpan Pinjam Mandiri Tanpa Jerat Rente",
        description:
          "Membuka akses pinjaman permodalan usaha kecil dan simpanan dengan skema bagi hasil yang adil dan transparan.",
        tag: "Bebas Rente",
      },
      {
        num_label: "04",
        title: "Pelatihan Wirausaha & Pemberdayaan Desa",
        description:
          "Membekali keterampilan wirausaha lokal (UMKM, agribisnis, dan olahan hasil laut) di pelosok desa Indramayu.",
        tag: "Kemandirian UMKM",
      },
    ],
  },
  officers: [],
  services: [],
  gallery: [],
  contact: {
    address:
      "Perumahan Wijaya Kusuma, Jalan Melati II Blok C1 No. 44, Karangampel - Indramayu",
    phone: "0812-3456-7890",
    whatsapp: "0812-3456-7890",
    email: "sekretariat@koperasipmi.id",
    operating_hours: "Senin – Jumat: 08:30 – 16:00 WIB",
    google_maps_url: "https://maps.google.com/?q=-6.4633,108.4527",
    map_title: "Kantor Koperasi Peduli Buruh Migran",
    map_address:
      "Perumahan Wijaya Kusuma Blok C1 No. 44 (Sebelah Balai Warga)",
    latitude: -6.4633,
    longitude: 108.4527,
    zoom: 16,
  },
  faqs: [],
};

export function mergeAdminContentToCmsState(
  kontenAdmin: KontenCmsAdmin
): UnifiedCmsState {
  return {
    branding: {
      ...DEFAULT_CMS_STATE.branding,
      ...(kontenAdmin.branding || {}),
    },
    hero: {
      ...DEFAULT_CMS_STATE.hero,
      ...(kontenAdmin.hero || {}),
    },
    about: {
      ...DEFAULT_CMS_STATE.about,
      ...(kontenAdmin.about || {}),
      missions:
        kontenAdmin.about?.missions && kontenAdmin.about.missions.length > 0
          ? (kontenAdmin.about.missions as CmsMissionPayload[])
          : DEFAULT_CMS_STATE.about.missions,
    },
    officers: Array.isArray(kontenAdmin.officers)
      ? (kontenAdmin.officers as CmsOfficerPayload[])
      : [],
    services: Array.isArray(kontenAdmin.services)
      ? (kontenAdmin.services as CmsServicePayload[])
      : [],
    gallery: Array.isArray(kontenAdmin.gallery)
      ? (kontenAdmin.gallery as CmsGalleryPayload[])
      : [],
    contact: {
      ...DEFAULT_CMS_STATE.contact,
      ...(kontenAdmin.contact || {}),
    },
    faqs: Array.isArray(kontenAdmin.faqs)
      ? (kontenAdmin.faqs as CmsFaqPayload[])
      : [],
  };
}

export function getModifiedTabs(
  draft: UnifiedCmsState,
  savedSnapshot: UnifiedCmsState
) {
  const branding =
    (draft.branding?.logo_url || "") !==
      (savedSnapshot.branding?.logo_url || "") ||
    (draft.branding?.site_title || "") !==
      (savedSnapshot.branding?.site_title || "") ||
    (draft.branding?.tagline || "") !==
      (savedSnapshot.branding?.tagline || "");

  const hero =
    (draft.hero?.badge || "") !== (savedSnapshot.hero?.badge || "") ||
    (draft.hero?.title_line1 || "") !==
      (savedSnapshot.hero?.title_line1 || "") ||
    (draft.hero?.title_highlight || "") !==
      (savedSnapshot.hero?.title_highlight || "") ||
    (draft.hero?.title_line2 || "") !==
      (savedSnapshot.hero?.title_line2 || "") ||
    (draft.hero?.description || "") !==
      (savedSnapshot.hero?.description || "") ||
    (draft.hero?.cta_text || "") !== (savedSnapshot.hero?.cta_text || "") ||
    (draft.hero?.image_url || "") !== (savedSnapshot.hero?.image_url || "") ||
    (draft.hero?.member_count_badge || "") !==
      (savedSnapshot.hero?.member_count_badge || "") ||
    (draft.hero?.tagline_badge || "") !==
      (savedSnapshot.hero?.tagline_badge || "");

  const about =
    (draft.about?.badge || "") !== (savedSnapshot.about?.badge || "") ||
    (draft.about?.headline || "") !== (savedSnapshot.about?.headline || "") ||
    (draft.about?.description || "") !==
      (savedSnapshot.about?.description || "") ||
    (draft.about?.image_url || "") !==
      (savedSnapshot.about?.image_url || "") ||
    (draft.about?.image_caption || "") !==
      (savedSnapshot.about?.image_caption || "") ||
    (draft.about?.legal_number || "") !==
      (savedSnapshot.about?.legal_number || "") ||
    (draft.about?.legal_date || "") !==
      (savedSnapshot.about?.legal_date || "") ||
    (draft.about?.jurisdiction || "") !==
      (savedSnapshot.about?.jurisdiction || "") ||
    (draft.about?.foundation_principle || "") !==
      (savedSnapshot.about?.foundation_principle || "") ||
    (draft.about?.vision || "") !== (savedSnapshot.about?.vision || "") ||
    JSON.stringify(draft.about?.missions || []) !==
      JSON.stringify(savedSnapshot.about?.missions || []);

  const contact =
    (draft.contact?.address || "") !==
      (savedSnapshot.contact?.address || "") ||
    (draft.contact?.phone || "") !== (savedSnapshot.contact?.phone || "") ||
    (draft.contact?.whatsapp || "") !==
      (savedSnapshot.contact?.whatsapp || "") ||
    (draft.contact?.email || "") !== (savedSnapshot.contact?.email || "") ||
    (draft.contact?.operating_hours || "") !==
      (savedSnapshot.contact?.operating_hours || "") ||
    (draft.contact?.google_maps_url || "") !==
      (savedSnapshot.contact?.google_maps_url || "") ||
    Number(draft.contact?.latitude ?? -6.4633) !==
      Number(savedSnapshot.contact?.latitude ?? -6.4633) ||
    Number(draft.contact?.longitude ?? 108.4527) !==
      Number(savedSnapshot.contact?.longitude ?? 108.4527) ||
    Number(draft.contact?.zoom ?? 16) !==
      Number(savedSnapshot.contact?.zoom ?? 16) ||
    (draft.contact?.map_title || "") !==
      (savedSnapshot.contact?.map_title || "") ||
    (draft.contact?.map_address || "") !==
      (savedSnapshot.contact?.map_address || "");

  const faqs =
    JSON.stringify(draft.faqs || []) !==
    JSON.stringify(savedSnapshot.faqs || []);

  return {
    branding,
    hero,
    about,
    contact,
    faqs,
  };
}

export function loadDraftFromStorage(): Partial<UnifiedCmsState> | null {
  try {
    const raw = localStorage.getItem(CMS_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

export function saveDraftToStorage(draft: UnifiedCmsState): void {
  try {
    localStorage.setItem(CMS_DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch (err) {
    console.warn("Gagal menyimpan draf CMS ke localStorage:", err);
  }
}

export function clearDraftFromStorage(): void {
  try {
    localStorage.removeItem(CMS_DRAFT_STORAGE_KEY);
  } catch {
    // ignore
  }
}
