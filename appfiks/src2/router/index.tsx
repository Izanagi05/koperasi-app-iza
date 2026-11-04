import { createBrowserRouter } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import AuthLayout from "@/layouts/AuthLayout";
import MemberLayout from "@/layouts/MemberLayout";
import AdminLayout from "@/layouts/AdminLayout";
import AuthBootstrap from "@/components/auth/AuthBootstrap";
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
} from "./guards";

export const router = createBrowserRouter([
  {
    element: <AuthBootstrap><></></AuthBootstrap>,
    children: [],
  },
  { path: ROUTES.home, ...page(() => import("@/pages/landing-page")) },
  {
    element: <GuestOnly />,
    children: [
      {
        element: <AuthLayout />,
        children: authRoutes,
      },
    ],
  },
  {
    element: <RequireCalon />,
    children: [
      {
        element: <MemberLayout status="calon" />,
        children: calonAnggotaRoutes,
      },
    ],
  },
  {
    element: <RequireAnggota />,
    children: [
      {
        element: <MemberLayout status="anggota" />,
        children: anggotaRoutes,
      },
    ],
  },
  {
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