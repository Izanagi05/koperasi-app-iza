import type { RouteObject } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { page } from "../page";

export const anggotaRoutes: RouteObject[] = [
  { path: ROUTES.anggota.dashboard, ...page(() => import("@/pages/anggota/dashboard/index")) },
  { path: ROUTES.anggota.profil, ...page(() => import("@/pages/anggota/profil")) },
  { path: ROUTES.anggota.simpanan.root, ...page(() => import("@/pages/anggota/simpanan/index")) },
  { path: ROUTES.anggota.simpanan.detail, ...page(() => import("@/pages/anggota/simpanan/detail")) },
  { path: ROUTES.anggota.simpanan.transaksi.root, ...page(() => import("@/pages/anggota/simpanan/transaksi/index")) },
  { path: ROUTES.anggota.simpanan.transaksi.baru, ...page(() => import("@/pages/anggota/simpanan/transaksi/baru")) },
  { path: ROUTES.anggota.pinjaman.root, ...page(() => import("@/pages/anggota/pinjaman/index")) },
  { path: ROUTES.anggota.pinjaman.ajukan, ...page(() => import("@/pages/anggota/pinjaman/ajukan")) },
  { path: ROUTES.anggota.pinjaman.detail, ...page(() => import("@/pages/anggota/pinjaman/detail")) },
  { path: ROUTES.anggota.pinjaman.bayar, ...page(() => import("@/pages/anggota/pinjaman/bayar")) },
  { path: ROUTES.anggota.riwayatTransaksi, ...page(() => import("@/pages/anggota/riwayat-transaksi")) },
  { path: ROUTES.anggota.shu.root, ...page(() => import("@/pages/anggota/shu/index")) },
  { path: ROUTES.anggota.shu.riwayat, ...page(() => import("@/pages/anggota/shu/riwayat")) },
];
