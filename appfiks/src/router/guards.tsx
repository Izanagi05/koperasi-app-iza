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
import { getApiAccessToken } from "@/services/api/client";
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

function getMemberLevel(totalSimpananPokok?: number | string | null) {
  const total = Number(totalSimpananPokok ?? 0);

  if (total >= 1_000_000) return 3;
  if (total >= 500_000) return 2;
  if (total >= 100_000) return 1;
  return 0;
}

function canAccessMemberPath(
  pathname: string,
  role: Role,
  totalSimpananPokok?: number | string | null,
) {
  if (OFFICERS.includes(role)) return true;
  if (role !== "anggota") return false;

  const level = getMemberLevel(totalSimpananPokok);

  if (pathname.startsWith("/anggota/simpanan")) return level >= 1;
  if (pathname.startsWith("/anggota/pinjaman")) return level >= 2;
  if (pathname.startsWith("/anggota/riwayat-transaksi")) return level >= 2;
  if (pathname.startsWith("/anggota/shu")) return level >= 2;

  return true;
}

/** Loader memeriksa sesi sebelum React merender komponen halaman terlindungi. */
export function requireRoleLoader(
  allow: Role[],
  adminAreaCheck = false,
  memberAreaCheck = false,
) {
  return async ({ request }: LoaderFunctionArgs) => {
    const authState = store.getState().autentikasi;

    if (!authState.sessionInitialized) {
      await ensureAuthSession();
    }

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

    if (
      memberAreaCheck &&
      !canAccessMemberPath(
        url.pathname,
        role,
        autentikasi.currentUser?.anggota?.total_simpanan_pokok,
      )
    ) {
      return redirect(HOME_BY_ROLE[role]);
    }

    return null;
  };
}

export async function guestOnlyLoader() {
  if (!getApiAccessToken()) {
    return null;
  }

  const authState = store.getState().autentikasi;
  if (!authState.sessionInitialized) {
    await ensureAuthSession();
  }

  const autentikasi = store.getState().autentikasi;

  if (autentikasi.isAuthenticated) {
    return redirect(HOME_BY_ROLE[autentikasi.currentUser.role]);
  }

  return null;
}

/** URL dashboard admin lama tetap valid, tetapi diarahkan ke dashboard role. */
export async function roleDashboardLoader({ request }: LoaderFunctionArgs) {
  const authState = store.getState().autentikasi;

  if (!authState.sessionInitialized) {
    await ensureAuthSession();
  }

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
  const sessionInitialized = useAppSelector(
    (state) => state.autentikasi.sessionInitialized,
  );
  const isAuthenticated = useAppSelector(
    (state) => state.autentikasi.isAuthenticated,
  );
  const pengguna = useAppSelector((state) => state.autentikasi.currentUser);
  const location = useLocation();

  if (!sessionInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <div className="flex items-center gap-3 text-stone-500 text-sm">
          <div className="w-5 h-5 border-2 border-[#09A46E] border-t-transparent rounded-full animate-spin" />
          <span>Memuat sesi...</span>
        </div>
      </div>
    );
  }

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

  if (!pengguna) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <div className="flex items-center gap-3 text-stone-500 text-sm">
          <div className="w-5 h-5 border-2 border-[#09A46E] border-t-transparent rounded-full animate-spin" />
          <span>Memuat data pengguna...</span>
        </div>
      </div>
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

export const RequireAdmin = () => <RequireRole allow={OFFICERS} adminAreaCheck />;

export const RequireCalon = () => <RequireRole allow={["calon_anggota"]} />;

export const RequireAnggota = () => (
  <RequireRole allow={["anggota", ...OFFICERS]} />
);

export function GuestOnly() {
  const isAuthenticated = useAppSelector(
    (state) => state.autentikasi.isAuthenticated,
  );
  const pengguna = useAppSelector((state) => state.autentikasi.currentUser);

  if (isAuthenticated && pengguna) {
    return <Navigate to={HOME_BY_ROLE[pengguna.role]} replace />;
  }

  return <Outlet />;
}