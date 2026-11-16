
import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Settings } from "lucide-react";
import { COOPERATIVE_INFO } from "@/config/constants/rules";
import { ROUTES } from "@/config/routes";
import type { AnggotaStatus } from "@/types/auth";
import {
  IconHome,
  IconSimpanan,
  IconPinjaman,
  IconTransaksi,
} from "@/components/ui/Icons";
import { IdleSessionModal } from "@/components/ui/IdleSessionModal";
import { ProfileSettingsModal } from "@/components/profile/ProfileSettingsModal";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { fetchMe, logoutPengguna } from "@/store/slices/autentikasiSlice";

export default function AnggotaLayout({
  status,
}: {
  status: AnggotaStatus;
}) {
  const pengguna = useAppSelector(
    (state) => state.autentikasi.currentUser,
  );

  const dispatch = useAppDispatch();

  const sessionInitialized = useAppSelector(
    (state) => state.autentikasi.sessionInitialized,
  );

  const isAuthenticated = useAppSelector(
    (state) => state.autentikasi.isAuthenticated,
  );

  const hasRequestedMe = useRef(false);

  const authStatus = useAppSelector(
    (state) => state.autentikasi.status,
  );

  const location = useLocation();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  useEffect(() => {
    if (hasRequestedMe.current || authStatus === "loading") return;

    if (!sessionInitialized || isAuthenticated) {
      hasRequestedMe.current = true;
      void dispatch(fetchMe());
    }
  }, [
    dispatch,
    sessionInitialized,
    isAuthenticated,
    authStatus,
  ]);

  const isCalon = status === "calon";

  const dashboardRoute = isCalon
    ? ROUTES.calonAnggota.dashboard
    : ROUTES.anggota.dashboard;

  const displayName =
    pengguna?.name ?? (isCalon ? "Calon Anggota" : "Anggota");

  const avatarUrl =
    pengguna &&
    "avatarUrl" in pengguna &&
    typeof pengguna.avatarUrl === "string"
      ? pengguna.avatarUrl
      : undefined;

  const anggotaNumber =
    pengguna &&
    "memberNumber" in pengguna &&
    typeof pengguna.memberNumber === "string"
      ? pengguna.memberNumber
      : undefined;

  // Hak akses berdasarkan level_akses dinamis dari backend atau akumulasi Simpanan Pokok
  const totalSimpananPokok = Number(
    pengguna?.anggota?.total_simpanan_pokok ?? 0,
  );

  const levelAkses =
    pengguna?.anggota?.level_akses !== undefined && pengguna?.anggota?.level_akses !== null
      ? Number(pengguna.anggota.level_akses)
      : totalSimpananPokok >= 1_000_000
        ? 3
        : totalSimpananPokok >= 500_000
          ? 2
          : totalSimpananPokok >= 100_000
            ? 1
            : 0;

  const officerRoles = [
    "ketua",
    "bendahara",
    "sekretaris",
    "pengawas",
  ];

  const canSwitchToAdmin =
    !!pengguna && officerRoles.includes(pengguna.role);

  const navItems = [
    {
      id: "dashboard",
      label: "Beranda",
      icon: <IconHome size={15} />,
      to: dashboardRoute,
      requiredLevel: 0,
    },
    {
      id: "savings",
      label: "Simpanan",
      icon: <IconSimpanan size={15} />,
      to: ROUTES.anggota.simpanan.root,
      requiredLevel: 1,
    },
    {
      id: "loans",
      label: "Pinjaman",
      icon: <IconPinjaman size={15} />,
      to: ROUTES.anggota.pinjaman.root,
      requiredLevel: 2,
    },
    {
      id: "transactions",
      label: "Riwayat Transaksi",
      icon: <IconTransaksi size={15} />,
      to: ROUTES.anggota.riwayatTransaksi,
      requiredLevel: 2,
    },
  ];

  const isRouteActive = (to: string) =>
    location.pathname === to ||
    location.pathname.startsWith(`${to}/`);

  const navigateTo = (to: string) => {
    setMobileMenuOpen(false);
    navigate(to);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goToAdmin = () => {
    setMobileMenuOpen(false);
    navigate(ROUTES.admin.dashboard.root);
  };

  const handleLogout = () => {
    setMobileMenuOpen(false);
    void dispatch(logoutPengguna());
    navigate(ROUTES.auth.login, { replace: true });
  };

  const goToPublic = () => {
    setMobileMenuOpen(false);
    navigate(ROUTES.home);
  };

  return (
    <div className="min-h-screen bg-[#F7F8F5] text-[#17211C] flex flex-col font-sans">

      {/* ─── Floating Capsule Navbar ─── */}
      <header className="fixed top-3 sm:top-4 left-0 right-0 z-50 px-4 sm:px-6 pointer-events-none transition-all duration-300">
        <div className="max-w-[1280px] mx-auto pointer-events-auto">
          <nav className="rounded-full px-4 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between transition-all duration-300 border bg-white/95 backdrop-blur-xl border-stone-300/80 shadow-md">

            {/* Left: Brand Logo + Member Portal Pill */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigateTo(dashboardRoute)}
                className="flex items-center gap-2.5 focus:outline-none cursor-pointer group text-left shrink-0"
                aria-label="Kembali ke Beranda Anggota"
              >
                <div className="w-8 h-8 rounded-full bg-emerald-800 flex items-center justify-center text-white shadow-xs group-hover:scale-105 transition-transform">
                  <svg
                    viewBox="0 0 24 24"
                    className="w-4 h-4 fill-white"
                    fill="white"
                  >
                    <path d="M17 8C8 10 5.9 16.17 3.82 19.28C6.17 20.41 8.89 21 12 21C17.5 21 22 17.5 22 12C22 8.5 20 5.5 17 4C17.5 5.5 17.5 7 17 8Z" />
                    <path
                      d="M7 4C7 9 9 12 11.5 14.5C14 17 16 18 17 18C14 19 11 19 8 17C5.5 15 4 12 4 9C4 6.5 5 4.5 7 4Z"
                      fillOpacity="0.6"
                    />
                  </svg>
                </div>

                <span className="font-black text-base sm:text-lg tracking-tight text-stone-950 group-hover:text-emerald-800 transition-colors font-sans">
                  berkahbersama
                  <span className="text-emerald-700">.</span>
                </span>
              </button>

              <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-[11px] font-semibold text-emerald-800">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                <span>
                  {isCalon ? "Calon Anggota" : "Portal Anggota"}
                </span>
              </div>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden lg:flex items-center gap-6 xl:gap-8">
              {navItems.map((item) => {
                const isActive = isRouteActive(item.to);
                const isDisabled = levelAkses < item.requiredLevel;

                const linkClassName = `group relative py-1 text-xs font-semibold transition-all duration-200 cursor-pointer flex items-center gap-1.5 ${
                  isActive
                    ? "text-emerald-800 font-bold"
                    : "text-stone-600 hover:text-stone-950"
                } ${
                  isDisabled
                    ? "disabled:opacity-40 disabled:cursor-not-allowed"
                    : ""
                }`;

                const linkContent = (
                  <>
                    <span
                      className={
                        isActive
                          ? "text-emerald-800"
                          : "text-stone-400 group-hover:text-stone-700"
                      }
                    >
                      {item.icon}
                    </span>

                    <span>{item.label}</span>

                    {isDisabled && (
                      <span className="text-[9px] font-mono bg-stone-200 text-stone-600 px-1 py-0.2 rounded font-normal">
                        Kunci
                      </span>
                    )}

                    <span
                      className={`absolute bottom-0 left-0 h-[2px] rounded-full transition-all duration-300 ${
                        isActive
                          ? "w-full bg-emerald-700"
                          : "w-0 bg-emerald-600/70 group-hover:w-full"
                      }`}
                    />
                  </>
                );

                if (isDisabled) {
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled
                      className={`${linkClassName} disabled:opacity-40 disabled:cursor-not-allowed`}
                    >
                      {linkContent}
                    </button>
                  );
                }

                return (
                  <NavLink
                    key={item.id}
                    to={item.to}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      window.scrollTo({
                        top: 0,
                        behavior: "smooth",
                      });
                    }}
                    className={linkClassName}
                  >
                    {linkContent}
                  </NavLink>
                );
              })}
            </div>

            {/* Right: User Profile & Actions */}
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setIsProfileModalOpen(true)}
                className="flex items-center gap-2 sm:gap-2.5 py-1 px-2 sm:px-3 rounded-full bg-stone-100/90 hover:bg-emerald-50/80 border border-stone-200/80 hover:border-emerald-300 transition-all cursor-pointer group shadow-2xs text-left"
                title="Buka Pengaturan Profil & Kata Sandi"
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    className="w-7 h-7 rounded-full object-cover border border-white shadow-xs group-hover:scale-105 transition-transform"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-[#09A46E] group-hover:bg-[#078559] text-white font-bold text-xs flex items-center justify-center transition-colors">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                )}

                <div className="text-left leading-tight pr-1 hidden sm:block">
                  <span className="text-xs font-bold text-stone-900 group-hover:text-emerald-900 block truncate max-w-[120px]">
                    {displayName.split(" ")[0]}
                  </span>

                  <span className="text-[10px] font-mono text-emerald-800 font-medium block">
                    {isCalon
                      ? "Calon Anggota"
                      : anggotaNumber || "Anggota"}
                  </span>
                </div>
                <Settings
                  size={13}
                  className="text-stone-400 group-hover:text-emerald-700 group-hover:rotate-45 transition-all hidden md:block"
                />
              </button>

              {canSwitchToAdmin && (
                <button
                  type="button"
                  onClick={goToAdmin}
                  className="hidden sm:inline-flex group text-xs font-bold px-3.5 py-2 rounded-full text-emerald-900 bg-emerald-100/80 hover:bg-emerald-200 border border-emerald-300 transition-all active:scale-95 cursor-pointer items-center gap-1.5"
                  title="Masuk ke Panel Pengurus Koperasi"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                  <span>Portal Pengurus</span>
                  <span className="text-emerald-700">↗</span>
                </button>
              )}

              <button
                type="button"
                onClick={goToPublic}
                className="hidden sm:inline-flex group text-xs font-bold px-3.5 py-2 rounded-full text-stone-700 hover:text-stone-950 bg-stone-100 hover:bg-stone-200 border border-stone-200/80 transition-all active:scale-95 cursor-pointer items-center gap-1.5"
                title="Kembali ke Halaman Publik Beranda"
              >
                <span>Ke Web Utama</span>
                <span className="text-stone-400 group-hover:text-stone-800 transition-colors">
                  ↗
                </span>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="hidden sm:inline-flex text-xs font-bold px-3.5 py-2 rounded-full text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-all active:scale-95 cursor-pointer items-center"
              >
                Keluar
              </button>

              {/* Mobile Menu Toggle */}
              <button
                type="button"
                className="lg:hidden p-2 rounded-full hover:bg-stone-100 transition-colors cursor-pointer text-stone-700"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label="Buka menu navigasi"
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? (
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                ) : (
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M4 6h16M4 12h16M4 18h16"
                    />
                  </svg>
                )}
              </button>
            </div>
          </nav>

          {/* Mobile Dropdown */}
          {mobileMenuOpen && (
            <div className="lg:hidden mt-2 p-4 rounded-3xl bg-white/95 backdrop-blur-xl border border-stone-300/90 shadow-xl space-y-4 animate-in fade-in slide-in-from-top-2 duration-200 pointer-events-auto">
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#F7F8F5] border border-stone-200">
                {avatarUrl && (
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    className="w-10 h-10 rounded-full object-cover border border-white shadow-xs"
                  />
                )}

                <div>
                  <div className="text-sm font-bold text-stone-900 leading-tight">
                    {displayName}
                  </div>

                  <div className="text-xs font-mono text-emerald-800 font-semibold mt-0.5">
                    {isCalon
                      ? "Status: Calon Anggota (Tahap Verifikasi)"
                      : anggotaNumber || "No. Anggota: -"}
                  </div>
                </div>
              </div>

              {/* Mobile Navigation */}
              <div className="space-y-1">
                {navItems.map((item) => {
                  const isActive = isRouteActive(item.to);
                  const isDisabled = levelAkses < item.requiredLevel;

                  const linkClassName = `w-full text-left py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                    isActive
                      ? "bg-emerald-50 text-emerald-800 font-bold border border-emerald-200"
                      : "text-stone-700 hover:bg-stone-100"
                  } ${
                    isDisabled
                      ? "disabled:cursor-not-allowed disabled:opacity-40"
                      : ""
                  }`;

                  const linkContent = (
                    <>
                      <div className="flex items-center gap-2.5">
                        <span
                          className={
                            isActive
                              ? "text-emerald-800"
                              : "text-stone-400"
                          }
                        >
                          {item.icon}
                        </span>

                        <span>{item.label}</span>
                      </div>

                      {isDisabled && (
                        <span className="text-[10px] font-mono bg-stone-200 text-stone-600 px-1.5 py-0.5 rounded">
                          Terkunci
                        </span>
                      )}
                    </>
                  );

                  if (isDisabled) {
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled
                        className={linkClassName}
                      >
                        {linkContent}
                      </button>
                    );
                  }

                  return (
                    <NavLink
                      key={item.id}
                      to={item.to}
                      onClick={() => {
                        setMobileMenuOpen(false);
                        window.scrollTo({
                          top: 0,
                          behavior: "smooth",
                        });
                      }}
                      className={linkClassName}
                    >
                      {linkContent}
                    </NavLink>
                  );
                })}
              </div>

              {/* Mobile Exit & Admin Links */}
              <div className="pt-2 border-t border-stone-200 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setIsProfileModalOpen(true);
                  }}
                  className="w-full py-2.5 px-3 rounded-xl text-xs font-bold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Settings size={14} className="text-emerald-700" />
                  <span>Pengaturan Profil &amp; Sandi</span>
                </button>

                {canSwitchToAdmin && (
                  <button
                    type="button"
                    onClick={goToAdmin}
                    className="w-full py-2.5 px-3 rounded-xl text-xs font-bold text-emerald-900 bg-emerald-100 hover:bg-emerald-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>Buka Portal Pengurus Koperasi</span>
                    <span>↗</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={goToPublic}
                  className="w-full py-2.5 px-3 rounded-xl text-xs font-bold text-stone-700 hover:text-stone-950 bg-stone-100 hover:bg-stone-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Ke Halaman Web Utama</span>
                  <span>↗</span>
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full py-2.5 px-3 rounded-xl text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Keluar</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-12 flex-1 w-full">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-[#DCE3DE] py-6 text-center text-xs text-[#7A857F]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <p>
            © {new Date().getFullYear()} {COOPERATIVE_INFO.NAME}. Hak cipta
            dilindungi.
          </p>

          <p className="mt-1 text-[11px] text-[#7A857F]/80">
            Sistem Informasi Koperasi Simpan Pinjam Berbasis Prinsip Gotong
            Royong & UU No. 25/1992.
          </p>
        </div>
      </footer>

      {/* IDLE SESSION AUTO-LOGOUT SECURITY */}
      <IdleSessionModal />

      {/* MODAL PENGATURAN PROFIL & KATA SANDI */}
      <ProfileSettingsModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
      />
    </div>
  );
}
