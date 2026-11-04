
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import type { RootState } from "@/store";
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
  const user = useSelector(
    (state: RootState) => state.auth.currentUser
  );
  const location = useLocation();

  if (!user) {
    return (
      <Navigate
        to={ROUTES.auth.login}
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  const role = user.role as Role;

  if (!allow.includes(role)) {
    return <Navigate to={HOME_BY_ROLE[role]} replace />;
  }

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
  const user = useSelector(
    (state: RootState) => state.auth.currentUser
  );

  if (user) {
    return (
      <Navigate
        to={HOME_BY_ROLE[user.role as Role]}
        replace
      />
    );
  }

  return <Outlet />;
}
