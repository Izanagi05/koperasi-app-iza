
import { apiRequest } from "./client";

export interface ResponsCms<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  saved_sections?: string[];
}

export interface DataSectionCms<T> {
  section_key: string;
  content_payload: T;
}

export interface CmsBrandingPayload {
  logo_url: string;
  site_title: string;
  tagline: string;
  favicon_url: string | null;
}

export interface CmsHeroPayload {
  badge: string;
  title_line1: string;
  title_highlight: string;
  title_line2: string;
  description: string;
  cta_text: string;
  image_url: string;
  member_count_badge: string | null;
  tagline_badge: string | null;
  is_active?: boolean;
}

export interface CmsMissionPayload {
  id?: string;
  mission_order?: number;
  num_label: string;
  title: string;
  description: string;
  tag: string;
  is_active?: boolean;
}

export interface CmsAboutPayload {
  badge: string;
  headline: string;
  description: string;
  image_url: string;
  image_caption: string;
  legal_number: string;
  legal_date: string;
  jurisdiction: string;
  foundation_principle: string;
  vision: string;
  is_active?: boolean;
  missions?: CmsMissionPayload[];
}
export interface CmsOfficerPayload {
  id?: string;
  userId?: string | number | null;
  fullName: string;
  positionTitle: string;
  role: "ketua" | "sekretaris" | "bendahara" | "pengawas" | "pengurus";
  roleTag?: string;
  avatarUrl?: string | null;
  duty?: string;
  skNumber?: string;
  termStartYear?: number;
  termEndYear?: number;
  badgeColor?: string;
  displayOrder?: number;
  isPublicDisplayed?: boolean;
  status?: "ACTIVE" | "INACTIVE";
}


export interface CmsServicePayload {
  id?: string;
  code: string;
  tag: string;
  title: string;
  description: string;
  points?: string[] | null;
  footer_note: string;
  order_index?: number;
  is_active?: boolean;
}

export interface CmsGalleryPayload {
  id?: string;
  title: string;
  category?: string;
  date: string;
  location?: string | null;
  image_url: string;
  description?: string | null;
  is_featured?: boolean;
  order_index?: number;
  is_active?: boolean;
}

export interface CmsContactPayload {
  address: string;
  phone: string;
  whatsapp: string;
  email: string;
  operating_hours: string;
  google_maps_url?: string | null;
  map_title?: string | null;
  mapTitle?: string | null;
  map_address?: string | null;
  mapAddress?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  zoom?: number | null;
  is_active?: boolean;
}

export interface CmsFaqPayload {
  id?: string;
  question: string;
  answer: string;
  order_index?: number;
  is_active?: boolean;
}


export interface CmsMissionPublik {
  id: string;
  num: string;
  title: string;
  desc: string;
  tag: string;
}

export interface CmsHeroPublik {
  badge: string;
  titleLine1: string;
  titleHighlight: string;
  titleLine2: string;
  description: string;
  ctaText: string;
  imageUrl: string;
  memberCountBadge: string | null;
  taglineBadge: string | null;
}

export interface CmsAboutPublik {
  badge: string;
  title?: string;
  headline: string;
  description: string;
  imageUrl: string;
  imageCaption: string;
  legalNumber: string;
  legalDate: string;
  jurisdiction: string;
  foundationPrinciple: string;
  vision: string;
  foundedYear?: string;
  missions: CmsMissionPublik[];
}

export interface CmsOfficerPublik {
  id: string;
  fullName: string;
  positionTitle: string;
  role: string;
  roleTag: string;
  avatarUrl: string | null;
  duty: string;
  skNumber: string;
  termStartYear: number | null;
  termEndYear: number | null;
  badgeColor: string;
  displayOrder: number;
}

export interface CmsServicePublik {
  id: string;
  code: string;
  tag: string;
  title: string;
  desc: string;
  points: string[];
  footerNote: string;
}

export interface CmsGalleryPublik {
  id: string;
  title: string;
  category: string;
  date: string;
  location: string | null;
  imageUrl: string;
  description: string | null;
  isFeatured: boolean;
}

export interface CmsContactPublik {
  address: string;
  phone: string;
  whatsapp: string;
  email: string;
  operatingHours: string;
  googleMapsUrl: string | null;
  mapTitle?: string | null;
  mapAddress?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  zoom?: number | null;
}

export interface CmsFaqPublik {
  id: string;
  question: string;
  answer: string;
}

export interface KontenCmsPublik {
  logoUrl: string;
  siteTitle: string;
  tagline: string;
  faviconUrl: string | null;
  hero: CmsHeroPublik | null;
  about: CmsAboutPublik | null;
  officers: CmsOfficerPublik[];
  services: CmsServicePublik[];
  gallery: CmsGalleryPublik[];
  contact: CmsContactPublik | null;
  faqs: CmsFaqPublik[];
}

export interface KontenCmsAdmin {
  branding?: CmsBrandingPayload;
  hero?: CmsHeroPayload;
  about?: CmsAboutPayload;
  contact?: CmsContactPayload;
  services?: CmsServicePayload[];
  gallery?: CmsGalleryPayload[];
  faqs?: CmsFaqPayload[];
  officers?: CmsOfficerPayload[];
  [key: string]: any;
}

export interface DataBulkUpdateCms {
  branding?: Partial<CmsBrandingPayload>;
  hero?: Partial<CmsHeroPayload>;
  about?: Partial<CmsAboutPayload>;
  contact?: Partial<CmsContactPayload>;
  services?: CmsServicePayload[];
  gallery?: CmsGalleryPayload[];
  faqs?: CmsFaqPayload[];
}

export interface DataUploadGambarCms {
  image: File;
  folder?: "cms" | "branding" | "hero" | "about" | "gallery" | "officers";
  max_width?: number;
  quality?: number;
}

export interface HasilUploadGambarCms {
  success: boolean;
  message: string;
  url: string;
  data: {
    url: string;
  };
}

export interface DataPerubahanCms<T> {
  id: string;
  data: T;
}

export interface DataIdentitasCms {
  id: string;
}

export interface DataSinkronisasiFaqCms {
  faqs: CmsFaqPayload[];
}

function tanganiKesalahanLayanan(error: unknown, pesanCadangan: string): never {
  if (error instanceof Error) {
    throw error;
  }

  throw new Error(pesanCadangan);
}

async function jalankanPermintaan<T>(
  permintaan: Promise<T>,
  pesanCadangan: string,
): Promise<T> {
  try {
    return await permintaan;
  } catch (error) {
    tanganiKesalahanLayanan(error, pesanCadangan);
  }
}

export const cmsApi = {
  // PUBLIC

  ambilKontenPublik: async (): Promise<KontenCmsPublik> => {
    const respons = await jalankanPermintaan(
      apiRequest<{ success: boolean; data: KontenCmsPublik }>("/cms/content"),
      "Gagal mengambil konten CMS publik.",
    );

    if (!respons.data) {
      throw new Error("Respons konten CMS publik dari server tidak valid.");
    }

    return respons.data;
  },
ambilKontenAdmin: async (): Promise<KontenCmsAdmin> => {
  const respons = await jalankanPermintaan(
    apiRequest<{ success: boolean; data: KontenCmsAdmin }>(
      "/cms/admin/content",
    ),
    "Gagal mengambil konten CMS admin.",
  );

  if (!respons.data) {
    throw new Error("Respons konten CMS admin dari server tidak valid.");
  }

  return respons.data;
},
  // GENERAL CMS

  bulkUpdate: async (
    data: DataBulkUpdateCms,
  ): Promise<ResponsCms> => {
    return jalankanPermintaan(
      apiRequest<ResponsCms>("/cms/admin/bulk-update", {
        method: "POST",
        body: data,
      }),
      "Gagal menyimpan perubahan CMS.",
    );
  },

  uploadImage: async (
    data: DataUploadGambarCms,
  ): Promise<HasilUploadGambarCms> => {
    const formData = new FormData();

    formData.append("image", data.image);

    if (data.folder) formData.append("folder", data.folder);
    if (data.max_width !== undefined) {
      formData.append("max_width", String(data.max_width));
    }
    if (data.quality !== undefined) {
      formData.append("quality", String(data.quality));
    }

    return jalankanPermintaan(
      apiRequest<HasilUploadGambarCms>("/cms/admin/upload-image", {
        method: "POST",
        body: formData,
      }),
      "Gagal mengunggah gambar CMS.",
    );
  },

  // BRANDING

  updateBranding: async (
    data: Pick<CmsBrandingPayload, "logo_url"> &
      Partial<Omit<CmsBrandingPayload, "logo_url">>,
  ): Promise<ResponsCms<DataSectionCms<CmsBrandingPayload>>> => {
    return jalankanPermintaan(
      apiRequest<ResponsCms<DataSectionCms<CmsBrandingPayload>>>(
        "/cms/admin/branding",
        {
          method: "PUT",
          body: data,
        },
      ),
      "Gagal memperbarui branding CMS.",
    );
  },

  // HERO

  updateHero: async (
    data: CmsHeroPayload,
  ): Promise<ResponsCms<DataSectionCms<CmsHeroPayload>>> => {
    return jalankanPermintaan(
      apiRequest<ResponsCms<DataSectionCms<CmsHeroPayload>>>(
        "/cms/admin/hero",
        {
          method: "PUT",
          body: data,
        },
      ),
      "Gagal memperbarui Hero CMS.",
    );
  },

  // ABOUT

  updateAbout: async (
    data: CmsAboutPayload,
  ): Promise<ResponsCms<DataSectionCms<CmsAboutPayload>>> => {
    return jalankanPermintaan(
      apiRequest<ResponsCms<DataSectionCms<CmsAboutPayload>>>(
        "/cms/admin/about",
        {
          method: "PUT",
          body: data,
        },
      ),
      "Gagal memperbarui About CMS.",
    );
  },

  // CONTACT

  updateContact: async (
    data: CmsContactPayload,
  ): Promise<ResponsCms<DataSectionCms<CmsContactPayload>>> => {
    return jalankanPermintaan(
      apiRequest<ResponsCms<DataSectionCms<CmsContactPayload>>>(
        "/cms/admin/contact",
        {
          method: "PUT",
          body: data,
        },
      ),
      "Gagal memperbarui informasi kontak CMS.",
    );
  },

  // SERVICES

  tambahLayanan: async (
    data: CmsServicePayload,
  ): Promise<ResponsCms<CmsServicePayload>> => {
    return jalankanPermintaan(
      apiRequest<ResponsCms<CmsServicePayload>>("/cms/admin/services", {
        method: "POST",
        body: data,
      }),
      "Gagal menambahkan layanan CMS.",
    );
  },

  ubahLayanan: async (
    id: string,
    data: CmsServicePayload,
  ): Promise<ResponsCms<CmsServicePayload>> => {
    return jalankanPermintaan(
      apiRequest<ResponsCms<CmsServicePayload>>(
        `/cms/admin/services/${encodeURIComponent(id)}`,
        {
          method: "PUT",
          body: data,
        },
      ),
      "Gagal memperbarui layanan CMS.",
    );
  },

  hapusLayanan: async (
    id: string,
  ): Promise<ResponsCms> => {
    return jalankanPermintaan(
      apiRequest<ResponsCms>(
        `/cms/admin/services/${encodeURIComponent(id)}`,
        { method: "DELETE" },
      ),
      "Gagal menghapus layanan CMS.",
    );
  },

  // MISSIONS

  tambahMisi: async (
    data: Omit<CmsMissionPayload, "id">,
  ): Promise<ResponsCms<CmsMissionPayload>> => {
    return jalankanPermintaan(
      apiRequest<ResponsCms<CmsMissionPayload>>("/cms/admin/missions", {
        method: "POST",
        body: data,
      }),
      "Gagal menambahkan misi CMS.",
    );
  },

  ubahMisi: async (
    id: string,
    data: Omit<CmsMissionPayload, "id">,
  ): Promise<ResponsCms<CmsMissionPayload>> => {
    return jalankanPermintaan(
      apiRequest<ResponsCms<CmsMissionPayload>>(
        `/cms/admin/missions/${encodeURIComponent(id)}`,
        {
          method: "PUT",
          body: data,
        },
      ),
      "Gagal memperbarui misi CMS.",
    );
  },

  hapusMisi: async (
    id: string,
  ): Promise<ResponsCms> => {
    return jalankanPermintaan(
      apiRequest<ResponsCms>(
        `/cms/admin/missions/${encodeURIComponent(id)}`,
        { method: "DELETE" },
      ),
      "Gagal menghapus misi CMS.",
    );
  },

  // GALLERY

  tambahGaleri: async (
    data: CmsGalleryPayload,
  ): Promise<ResponsCms<CmsGalleryPayload>> => {
    return jalankanPermintaan(
      apiRequest<ResponsCms<CmsGalleryPayload>>("/cms/admin/gallery", {
        method: "POST",
        body: data,
      }),
      "Gagal menambahkan galeri CMS.",
    );
  },

  ubahGaleri: async (
    id: string,
    data: CmsGalleryPayload,
  ): Promise<ResponsCms<CmsGalleryPayload>> => {
    return jalankanPermintaan(
      apiRequest<ResponsCms<CmsGalleryPayload>>(
        `/cms/admin/gallery/${encodeURIComponent(id)}`,
        {
          method: "PUT",
          body: data,
        },
      ),
      "Gagal memperbarui galeri CMS.",
    );
  },

  hapusGaleri: async (
    id: string,
  ): Promise<ResponsCms> => {
    return jalankanPermintaan(
      apiRequest<ResponsCms>(
        `/cms/admin/gallery/${encodeURIComponent(id)}`,
        { method: "DELETE" },
      ),
      "Gagal menghapus galeri CMS.",
    );
  },

  // FAQ

  tambahFaq: async (
    data: Omit<CmsFaqPayload, "id">,
  ): Promise<ResponsCms<CmsFaqPayload>> => {
    return jalankanPermintaan(
      apiRequest<ResponsCms<CmsFaqPayload>>("/cms/admin/faqs", {
        method: "POST",
        body: data,
      }),
      "Gagal menambahkan FAQ CMS.",
    );
  },

  ubahFaq: async (
    id: string,
    data: Omit<CmsFaqPayload, "id">,
  ): Promise<ResponsCms<CmsFaqPayload>> => {
    return jalankanPermintaan(
      apiRequest<ResponsCms<CmsFaqPayload>>(
        `/cms/admin/faqs/${encodeURIComponent(id)}`,
        {
          method: "PUT",
          body: data,
        },
      ),
      "Gagal memperbarui FAQ CMS.",
    );
  },

  hapusFaq: async (
    id: string,
  ): Promise<ResponsCms> => {
    return jalankanPermintaan(
      apiRequest<ResponsCms>(
        `/cms/admin/faqs/${encodeURIComponent(id)}`,
        { method: "DELETE" },
      ),
      "Gagal menghapus FAQ CMS.",
    );
  },

  sinkronkanFaq: async (
    data: DataSinkronisasiFaqCms,
  ): Promise<ResponsCms<CmsFaqPayload[]>> => {
    return jalankanPermintaan(
      apiRequest<ResponsCms<CmsFaqPayload[]>>("/cms/admin/faqs/sync", {
        method: "PUT",
        body: data,
      }),
      "Gagal menyinkronkan FAQ CMS.",
    );
  },

  // OFFICERS

  tambahPengurus: async (
    data: Omit<CmsOfficerPayload, "id">,
  ): Promise<ResponsCms<CmsOfficerPayload>> => {
    return jalankanPermintaan(
      apiRequest<ResponsCms<CmsOfficerPayload>>("/cms/admin/officers", {
        method: "POST",
        body: data,
      }),
      "Gagal menambahkan pengurus CMS.",
    );
  },

  ubahPengurus: async (
    id: string,
    data: Partial<CmsOfficerPayload>,
  ): Promise<ResponsCms<CmsOfficerPayload>> => {
    return jalankanPermintaan(
      apiRequest<ResponsCms<CmsOfficerPayload>>(
        `/cms/admin/officers/${encodeURIComponent(id)}`,
        {
          method: "PUT",
          body: data,
        },
      ),
      "Gagal memperbarui pengurus CMS.",
    );
  },

  hapusPengurus: async (
    id: string,
  ): Promise<ResponsCms> => {
    return jalankanPermintaan(
      apiRequest<ResponsCms>(
        `/cms/admin/officers/${encodeURIComponent(id)}`,
        { method: "DELETE" },
      ),
      "Gagal menghapus pengurus CMS.",
    );
  },

  // COMPATIBILITY METHODS
  pages: async () => [],
  media: async () => [],
  settings: async () => [],
  getPage: async (slug: string) => ({ id: slug, slug, title: slug, status: 'PUBLISHED' as const, createdBy: '', updatedBy: '', createdAt: '', updatedAt: '', blocks: [] }),
  createPage: async (data: { slug: string; title: string }) => ({ id: data.slug, slug: data.slug, title: data.title, status: 'DRAFT' as const, createdBy: '', updatedBy: '', createdAt: '', updatedAt: '' }),
  updatePage: async (id: string, data: any) => ({ id, slug: data.slug || id, title: data.title || id, status: data.status || 'DRAFT', createdBy: '', updatedBy: '', createdAt: '', updatedAt: '' }),
  publishPage: async (id: string) => ({ id, slug: id, title: id, status: 'PUBLISHED' as const, createdBy: '', updatedBy: '', createdAt: '', updatedAt: '' }),
  saveBlock: async (data: any) => ({ id: data.id || 'b1', pageId: data.pageId, code: data.code, type: data.type, content: data.content, displayOrder: data.displayOrder, isActive: data.isActive, updatedBy: '', updatedAt: '' }),
  deleteBlock: async (_id: string) => {},
  uploadMedia: async (_data: FormData) => ({ id: 'm1', filename: 'file', location: '', mimeType: '', uploadedBy: '', createdAt: '' }),
  deleteMedia: async (_id: string) => {},
  updateSetting: async (key: string, value: unknown) => ({ id: key, key, value, valueType: 'STRING' as const, updatedBy: '', updatedAt: '' }),
};
