import { useEffect } from "react";
import { useAppSelector } from "@/store/hooks";

export interface SEORouteMeta {
  title: string;
  description: string;
  canonicalUrl: string;
  keywords?: string;
  ogType?: string;
}

export const ROUTE_SEO_MAP: Record<string, SEORouteMeta> = {
  "/": {
    title:
      "Koperasi Konsumen Desa Peduli Buruh Migran Indramayu | Portal Resmi",
    description:
      "Wadah gotong royong ekonomi purna buruh migran dan keluarga di Kabupaten Indramayu. Simpan pinjam amanah, transparan, dan berlandaskan asas kekeluargaan.",
    canonicalUrl: "https://koperasi-desapeduli.id/",
    keywords:
      "koperasi indramayu, buruh migran indonesia, purna pmi, simpan pinjam desa, modal usaha pmi",
    ogType: "website",
  },

  "/tentang-koperasi": {
    title:
      "Profil & Sejarah Koperasi Purna PMI Indramayu | Tentang Kami",
    description:
      "Pelajari latar belakang berdirinya Koperasi Konsumen Desa Peduli Buruh Migran Indramayu, visi misi, asas gotong royong, dan susunan dewan pengurus resmi.",
    canonicalUrl:
      "https://koperasi-desapeduli.id/tentang-koperasi",
    keywords:
      "sejarah koperasi migran, visi misi koperasi, profil purna pmi indramayu",
  },

  "/layanan-simpan-pinjam": {
    title:
      "Layanan Simpanan Wajib & Pinjaman Usaha Mikro PMI | Koperasi Indramayu",
    description:
      "Fasilitas simpanan pokok, simpanan wajib gotong royong, dan pinjaman modal usaha produktif dengan bunga ramah bagi keluarga purna buruh migran.",
    canonicalUrl:
      "https://koperasi-desapeduli.id/layanan-simpan-pinjam",
    keywords:
      "simpanan pokok koperasi, pinjaman mikro pmi, simpan pinjam gotong royong",
  },

  "/galeri-kegiatan": {
    title:
      "Dokumentasi & Galeri Program Pemberdayaan Desa | Koperasi PMI",
    description:
      "Dokumentasi kegiatan rapat anggota tahunan (RAT), pelatihan kewirausahaan mantan pekerja migran, dan penyaluran bantuan usaha desa.",
    canonicalUrl:
      "https://koperasi-desapeduli.id/galeri-kegiatan",
    keywords:
      "galeri kegiatan koperasi, pelatihan wirausaha pmi, rat koperasi indramayu",
  },

  "/simulasi-pinjaman": {
    title:
      "Kalkulator & Simulasi Angsuran Pinjaman Gotong Royong | Transparan",
    description:
      "Hitung estimasi angsuran bulanan, biaya administrasi, dan simulasi jangka waktu pinjaman secara transparan tanpa biaya tersembunyi.",
    canonicalUrl:
      "https://koperasi-desapeduli.id/simulasi-pinjaman",
    keywords:
      "kalkulator pinjaman koperasi, simulasi angsuran, pinjaman tanpa agunan ribet",
  },

  "/alur-keanggotaan": {
    title:
      "Syarat & Alur Pendaftaran Anggota Koperasi Konsumen Desa",
    description:
      "Panduan lengkap cara bergabung menjadi anggota resmi Koperasi Desa Peduli Buruh Migran Indramayu, verifikasi berkas, dan aktivasi simpanan pokok.",
    canonicalUrl:
      "https://koperasi-desapeduli.id/alur-keanggotaan",
    keywords:
      "cara daftar anggota koperasi, syarat gabung koperasi, simpanan awal koperasi",
  },

  "/kantor-dan-kontak": {
    title:
      "Alamat Kantor Sekretariat & Kontak Resmi Indramayu | Hubungi Kami",
    description:
      "Lokasi kantor koperasi di Indramayu, jam operasional layanan kas, nomor telepon WhatsApp resmi, dan email sekretariat.",
    canonicalUrl:
      "https://koperasi-desapeduli.id/kantor-dan-kontak",
    keywords:
      "alamat kantor koperasi indramayu, kontak pengurus koperasi, whatsapp koperasi pmi",
  },

  "/portal/masuk": {
    title:
      "Masuk Portal Terpadu Anggota & Pengurus | Koperasi PMI",
    description:
      "Akses aman portal layanan mandiri anggota untuk cek saldo simpanan, pengajuan pinjaman, dan dashboard manajemen pengurus.",
    canonicalUrl:
      "https://koperasi-desapeduli.id/portal/masuk",
  },

  "/portal/daftar": {
    title: "Pendaftaran Calon Anggota Baru | Portal Koperasi PMI",
    description:
      "Formulir pendaftaran daring keanggotaan Koperasi Konsumen Desa Peduli Buruh Migran Indramayu.",
    canonicalUrl:
      "https://koperasi-desapeduli.id/portal/daftar",
  },
};

const DEFAULT_SITE_TITLE =
  "Koperasi Peduli Buruh Migran Indramayu";

const DEFAULT_LOGO_URL =
  "https://koperasi-desapeduli.id/assets/logo.png";

// Mengubah URL gambar CMS menjadi absolute URL untuk metadata SEO.
function resolveAssetUrl(url: string): string {
  try {
    return new URL(url, window.location.origin).toString();
  } catch {
    return url;
  }
}

interface SEOHeadProps {
  currentPath: string;
}

export function SEOHead({ currentPath }: SEOHeadProps) {
  // Branding CMS dari Redux
  const cmsBranding = useAppSelector((state) => ({
    siteTitle: state.cms.kontenPublik?.siteTitle,
    logoUrl: state.cms.kontenPublik?.logoUrl,
    faviconUrl: state.cms.kontenPublik?.faviconUrl,
  }));

  const meta = ROUTE_SEO_MAP[currentPath] || ROUTE_SEO_MAP["/"];

  const siteTitle =
    cmsBranding.siteTitle || DEFAULT_SITE_TITLE;

  const logoUrl = cmsBranding.logoUrl
    ? resolveAssetUrl(cmsBranding.logoUrl)
    : DEFAULT_LOGO_URL;

  const faviconUrl = cmsBranding.faviconUrl
    ? resolveAssetUrl(cmsBranding.faviconUrl)
    : null;

  useEffect(() => {
    // 1. Update document title
    document.title = meta.title;

    // 2. Helper untuk membuat atau memperbarui meta tag
    const setMetaTag = (
      nameOrProperty: string,
      content: string,
      isProperty = false,
    ) => {
      const selector = isProperty
        ? `meta[property="${nameOrProperty}"]`
        : `meta[name="${nameOrProperty}"]`;

      let element = document.querySelector<HTMLMetaElement>(
        selector,
      );

      if (!element) {
        element = document.createElement("meta");

        if (isProperty) {
          element.setAttribute("property", nameOrProperty);
        } else {
          element.setAttribute("name", nameOrProperty);
        }

        document.head.appendChild(element);
      }

      element.setAttribute("content", content);
    };

    // 3. Basic SEO
    setMetaTag("description", meta.description);

    if (meta.keywords) {
      setMetaTag("keywords", meta.keywords);
    }

    // 4. Canonical URL
    let canonical = document.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    );

    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }

    canonical.setAttribute("href", meta.canonicalUrl);

    // 5. Open Graph
    setMetaTag("og:title", meta.title, true);
    setMetaTag("og:description", meta.description, true);
    setMetaTag("og:url", meta.canonicalUrl, true);
    setMetaTag("og:type", meta.ogType || "article", true);
    setMetaTag("og:site_name", siteTitle, true);
    setMetaTag("og:image", logoUrl, true);

    // 6. Twitter Card
    setMetaTag("twitter:card", "summary_large_image");
    setMetaTag("twitter:title", meta.title);
    setMetaTag("twitter:description", meta.description);
    setMetaTag("twitter:image", logoUrl);

    // 7. Favicon dari CMS
    if (faviconUrl) {
      let favicon = document.querySelector<HTMLLinkElement>(
        'link[rel="icon"]',
      );

      if (!favicon) {
        favicon = document.createElement("link");
        favicon.setAttribute("rel", "icon");
        document.head.appendChild(favicon);
      }

      favicon.setAttribute("href", faviconUrl);
    }

    // 8. JSON-LD Structured Data
    const schemaScriptId = "seo-structured-data";

    let scriptTag = document.getElementById(schemaScriptId);

    if (!scriptTag) {
      scriptTag = document.createElement("script");
      scriptTag.id = schemaScriptId;
      scriptTag.setAttribute("type", "application/ld+json");
      document.head.appendChild(scriptTag);
    }

    const structuredData = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": ["Organization", "FinancialService"],
          "@id": "https://koperasi-desapeduli.id/#organization",
          name: "Koperasi Konsumen Desa Peduli Buruh Migran Indramayu",
          url: "https://koperasi-desapeduli.id",
          logo: logoUrl,
          description:
            "Koperasi simpan pinjam dan pemberdayaan ekonomi purna pekerja migran Indonesia di Kabupaten Indramayu.",
          telephone: "+62-812-3456-7890",
          address: {
            "@type": "PostalAddress",
            streetAddress: "Jl. Desa Peduli Migran No. 12",
            addressLocality: "Indramayu",
            addressRegion: "Jawa Barat",
            postalCode: "45211",
            addressCountry: "ID",
          },
          priceRange: "Rp",
        },
        {
          "@type": "WebSite",
          "@id": "https://koperasi-desapeduli.id/#website",
          url: "https://koperasi-desapeduli.id",
          name: siteTitle,
          publisher: {
            "@id": "https://koperasi-desapeduli.id/#organization",
          },
        },
      ],
    };

    scriptTag.textContent = JSON.stringify(structuredData);
  }, [
    meta,
    currentPath,
    siteTitle,
    logoUrl,
    faviconUrl,
  ]);

  return null;
}