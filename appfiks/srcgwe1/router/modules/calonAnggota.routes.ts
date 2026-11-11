import type { RouteObject } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { page } from "../page";

export const calonAnggotaRoutes: RouteObject[] = [
  { path: ROUTES.calonAnggota.dashboard, ...page(() => import("@/pages/calon-anggota/dashboard")) },
  { path: ROUTES.calonAnggota.profil, ...page(() => import("@/pages/calon-anggota/profil")) },
  { path: ROUTES.calonAnggota.statusPendaftaran, ...page(() => import("@/pages/calon-anggota/status-pendaftaran")) },
  { path: ROUTES.calonAnggota.dokumen, ...page(() => import("@/pages/calon-anggota/dokumen")) },
  { path: ROUTES.calonAnggota.simpananPokok.root, ...page(() => import("@/pages/calon-anggota/simpanan-pokok/index")) },
  { path: ROUTES.calonAnggota.simpananPokok.bayar, ...page(() => import("@/pages/calon-anggota/simpanan-pokok/bayar")) },
  { path: ROUTES.calonAnggota.riwayatPembayaran, ...page(() => import("@/pages/calon-anggota/riwayat-pembayaran")) },
  { path: ROUTES.calonAnggota.pinjaman.pengajuan, ...page(() => import("@/pages/calon-anggota/pinjaman/pengajuan")) },
];
