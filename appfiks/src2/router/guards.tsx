import {
  Navigate,
  Outlet,
  redirect,
  useLocation,
  type LoaderFunctionArgs,
} from "react-router-dom";
import { useAppSelector } from "@/store/hooks";
import { HOME_BY_ROLE, canAccess } from "@/config/access";
import { ROUTES } from "@/config/routes";
import { store } from "@/store";
import { ensureAuthSession } from "@/store/authSession";
import type { Role } from "@/types/auth";

const OFFICERS: Role[] = [
  "ketua",
  "sekretaris",
  "bendahara",
  "pengawas",
];

function loginRedirect(request: Request): Response {
  const url = new URL(request.url);
  const returnTo = `${url.pathname}${url.search}`;
  return redirect(
    `${ROUTES.auth.login}?returnTo=${encodeURIComponent(returnTo)}`,
  );
}

/** Loader memeriksa sesi sebelum React merender komponen halaman terlindungi. */
export function requireRoleLoader(
  allow: Role[],
  adminAreaCheck = false,
) {
  return async ({ request }: LoaderFunctionArgs) => {
    await ensureAuthSession();

    const autentikasi = store.getState().autentikasi;
    const url = new URL(request.url);

    if (!autentikasi.isAuthenticated) {
      return loginRedirect(request);
    }

    const role = autentikasi.currentUser.role;

    if (!allow.includes(role)) {
      return redirect(HOME_BY_ROLE[role]);
    }

    if (adminAreaCheck && !canAccess(url.pathname, role)) {
      return redirect(HOME_BY_ROLE[role]);
    }

    return null;
  };
}

export async function guestOnlyLoader() {
  await ensureAuthSession();
  const autentikasi = store.getState().autentikasi;

  if (autentikasi.isAuthenticated) {
    return redirect(HOME_BY_ROLE[autentikasi.currentUser.role]);
  }

  return null;
}

/** URL dashboard admin lama tetap valid, tetapi diarahkan ke dashboard role. */
export async function roleDashboardLoader({ request }: LoaderFunctionArgs) {
  await ensureAuthSession();
  const autentikasi = store.getState().autentikasi;

  if (!autentikasi.isAuthenticated) {
    return loginRedirect(request);
  }

  return redirect(HOME_BY_ROLE[autentikasi.currentUser.role]);
}

export function RequireRole({
  allow,
  adminAreaCheck = false,
}: {
  allow: Role[];
  adminAreaCheck?: boolean;
}) {
  const isAuthenticated = useAppSelector(
    (state) => state.autentikasi.isAuthenticated,
  );
  const pengguna = useAppSelector((state) => state.autentikasi.currentUser);
  const location = useLocation();

  if (!isAuthenticated) {
    return (
      <Navigate
        to={ROUTES.auth.login}
        replace
        state={{
          from: `${location.pathname}${location.search}${location.hash}`,
        }}
      />
    );
  }

  const role: Role = pengguna.role;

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
  const isAuthenticated = useAppSelector(
    (state) => state.autentikasi.isAuthenticated,
  );
  const pengguna = useAppSelector((state) => state.autentikasi.currentUser);

  if (isAuthenticated) {
    return <Navigate to={HOME_BY_ROLE[pengguna.role]} replace />;
  }

  return <Outlet />;
}
