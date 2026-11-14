import { createBrowserRouter } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import AuthLayout from "@/layouts/AuthLayout";
import AnggotaLayout from "@/layouts/MemberLayout";
import AdminLayout from "@/layouts/AdminLayout";
import { page } from "./page";
import { authRoutes } from "./modules/auth.routes";
import { calonAnggotaRoutes } from "./modules/calonAnggota.routes";
import { anggotaRoutes } from "./modules/anggota.routes";
import { adminRoutes } from "./modules/admin.routes";
import {
  GuestOnly,
  RequireAdmin,
  RequireAnggota,
  RequireCalon,
  guestOnlyLoader,
  requireRoleLoader,
} from "./guards";

export const router = createBrowserRouter([
  { path: ROUTES.home, ...page(() => import("@/pages/landing-page")) },

  {
    loader: guestOnlyLoader,
    element: <GuestOnly />,
    children: [
      {
        element: <AuthLayout />,
        children: authRoutes,
      },
    ],
  },

  {
    loader: requireRoleLoader(["calon_anggota"]),
    element: <RequireCalon />,
    children: [
      {
        element: <AnggotaLayout status="calon" />,
        children: calonAnggotaRoutes,
      },
    ],
  },

  {
    loader: requireRoleLoader(
      ["anggota", "ketua", "sekretaris", "bendahara", "pengawas"],
      false,
      true,
    ),
    element: <RequireAnggota />,
    children: [
      {
        element: <AnggotaLayout status="anggota" />,
        children: anggotaRoutes,
      },
    ],
  },

  {
    loader: requireRoleLoader(["ketua", "sekretaris", "bendahara", "pengawas"], true),
    element: <RequireAdmin />,
    children: [
      {
        element: <AdminLayout />,
        children: adminRoutes,
      },
    ],
  },

  {
    path: "*",
    ...page(() => import("@/pages/NotFoundPage")),
  },
]);