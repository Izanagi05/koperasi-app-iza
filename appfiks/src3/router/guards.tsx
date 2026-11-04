import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAppSelector } from "@/store/hooks";
import { HOME_BY_ROLE, canAccess } from "@/config/access";
import { ROUTES } from "@/config/routes";
import type { Role } from "@/types/auth";

const OFFICERS: Role[] = [
  "ketua",
  "sekretaris",
  "bendahara",
  "pengawas",
];

export function RequireRole({
  allow,
  adminAreaCheck = false,
}: {
  allow: Role[];
  adminAreaCheck?: boolean;
}) {
  const isAuthenticated = useAppSelector(
    (state) => state.auth.isAuthenticated,
  );
  const user = useAppSelector((state) => state.auth.currentUser);
  const location = useLocation();

  if (!isAuthenticated) {
    return (
      <Navigate
        to={ROUTES.auth.login}
        replace
        state={{ from: `${location.pathname}${location.search}${location.hash}` }}
      />
    );
  }

  // State terautentikasi selalu disinkronkan dengan user tervalidasi dari API.
  const role: Role = user.role;

  if (!allow.includes(role)) {
    return <Navigate to={HOME_BY_ROLE[role]} replace />;
  }

  // canAccess menggunakan aturan prefix terpanjang agar aturan yang lebih
  // spesifik tidak kalah oleh aturan /admin yang lebih umum.
  if (adminAreaCheck && !canAccess(location.pathname, role)) {
    return <Navigate to={HOME_BY_ROLE[role]} replace />;
  }

  return <Outlet />;
}

export const RequireAdmin = () => (
  <RequireRole allow={OFFICERS} adminAreaCheck />
);

export const RequireCalon = () => (
  <RequireRole allow={["calon_anggota"]} />
);

export const RequireAnggota = () => (
  <RequireRole allow={["anggota", ...OFFICERS]} />
);

export function GuestOnly() {
  const isAuthenticated = useAppSelector(
    (state) => state.auth.isAuthenticated,
  );
  const user = useAppSelector((state) => state.auth.currentUser);

  if (isAuthenticated) {
    return <Navigate to={HOME_BY_ROLE[user.role]} replace />;
  }

  return <Outlet />;
}
