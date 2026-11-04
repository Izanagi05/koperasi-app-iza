import type { RouteObject } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { page } from "../page";

export const authRoutes: RouteObject[] = [
  { path: ROUTES.auth.login, ...page(() => import("@/pages/login")) },
  { path: ROUTES.auth.register, ...page(() => import("@/pages/register")) },
  { path: ROUTES.auth.lupaPassword, ...page(() => import("@/pages/lupa-password")) },
  { path: ROUTES.auth.resetPassword, ...page(() => import("@/pages/reset-password")) },
];

