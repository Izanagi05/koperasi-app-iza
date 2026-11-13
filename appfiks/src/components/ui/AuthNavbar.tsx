
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  BookOpen,
  Boxes,
  Building2,
  Briefcase,
  Coins,
  FileSpreadsheet,
  Globe,
  LayoutGrid,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";

import { ADMIN_MENU } from "@/config/navigation";
import { canAccess } from "@/config/access";
import { ROUTES } from "@/config/routes";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { logoutPengguna } from "@/store/slices/autentikasiSlice";

type AuthNavbarProps = {
  onOpenSidebar: () => void;
};

export default function AuthNavbar({
  onOpenSidebar,
}: AuthNavbarProps) {
  const pengguna = useAppSelector(
    (state) => state.autentikasi.currentUser,
  );

  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  // MENU BERDASARKAN HAK AKSES
  const visibleMenuItems = ADMIN_MENU.filter((item) =>
    canAccess(item.to, pengguna.role),
  );

  const currentItem = [...ADMIN_MENU]
    .filter((item) => {
      return (
        location.pathname === item.to ||
        location.pathname.startsWith(`${item.to}/`)
      );
    })
    .sort((a, b) => b.to.length - a.to.length)[0];

  const currentTitle =
    currentItem?.label ??
    (location.pathname === ROUTES.admin.dashboard.root
      ? "Dashboard Eksekutif"
      : "Panel Pengurus");

  // ICON MENU
  const getMenuIcon = (to: string) => {
    if (to.includes("dashboard")) return <LayoutGrid size={15} />;

    if (to.includes("keanggotaan") || to.includes("pengguna")) {
      return <Users size={15} />;
    }

    if (to.includes("simpanan")) return <Coins size={15} />;
    if (to.includes("pinjaman")) return <Briefcase size={15} />;
    if (to.includes("keuangan")) return <Wallet size={15} />;
    if (to.includes("persediaan")) return <Boxes size={15} />;
    if (to.includes("inventaris")) return <Building2 size={15} />;
    if (to.includes("akuntansi")) return <BookOpen size={15} />;

    if (to.includes("laporan") || to.includes("shu")) {
      return <FileSpreadsheet size={15} />;
    }

    if (to.includes("konten")) return <Globe size={15} />;

    if (
      to.includes("audit") ||
      to.includes("hak-akses") ||
      to.includes("peran")
    ) {
      return <ShieldCheck size={15} />;
    }

    return <Settings size={15} />;
  };

  // LOGOUT
  const handleLogout = () => {
    void dispatch(logoutPengguna());
    navigate(ROUTES.auth.login, { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 bg-[#F2F6F4]/90 px-3 pt-3 pb-2 backdrop-blur-md print:hidden sm:px-5 sm:pt-3.5 lg:px-6">

      <div
        className="
          mx-auto flex max-w-[1440px]
          items-center justify-between gap-3
          rounded-[28px] border border-[#E4EDE8]
          bg-white/95 px-3 py-2.5
          shadow-[0_4px_20px_rgba(9,164,110,0.05)]
          sm:px-4 xl:gap-3

          lg:grid
          lg:grid-cols-[max-content_minmax(0,1fr)_max-content]
          lg:items-center
          lg:justify-normal
          lg:gap-3
        "
      >

        {/* BRAND */}
        <div className="flex min-w-0 shrink-0 items-center gap-2.5 sm:gap-3">

          <button
            type="button"
            onClick={onOpenSidebar}
            className="rounded-full p-2 text-[#526158] transition-colors hover:bg-[#E8F7F1] hover:text-[#09A46E] lg:hidden"
            aria-label="Buka menu navigasi"
          >
            <Menu size={19} />
          </button>

          <NavLink
            to={ROUTES.admin.dashboard.root}
            className="group flex shrink-0 items-center gap-2.5 text-left"
            aria-label="Dashboard Pengurus"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#09A46E] text-white shadow-sm transition-transform group-hover:scale-105">
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4 fill-white"
                aria-hidden="true"
              >
                <path d="M17 8C8 10 5.9 16.17 3.82 19.28C6.17 20.41 8.89 21 12 21C17.5 21 22 17.5 22 12C22 8.5 20 5.5 17 4C17.5 5.5 17.5 7 17 8Z" />
                <path
                  d="M7 4C7 9 9 12 11.5 14.5C14 17 16 18 17 18C14 19 11 19 8 17C5.5 15 4 12 4 9C4 6.5 5 4.5 7 4Z"
                  fillOpacity="0.6"
                />
              </svg>
            </span>

            <span className="hidden min-w-0 sm:block">
              <span className="block whitespace-nowrap text-sm font-black leading-tight tracking-tight text-[#17211C] transition-colors group-hover:text-[#09A46E] xl:text-base">
                berkahbersama
                <span className="text-[#09A46E]">.</span>
              </span>

              <span className="mt-0.5 block whitespace-nowrap font-mono text-[9px] font-semibold uppercase tracking-wider text-[#09A46E]">
                Panel Pengurus
              </span>
            </span>
          </NavLink>
        </div>

        {/* DESKTOP NAVIGATION */}
        <nav
          aria-label="Navigasi utama pengurus"
          className="
            hidden min-w-0 w-full
            items-center justify-start gap-1
            overflow-x-auto overflow-y-hidden
            px-1
            [scrollbar-width:none]
            [overscroll-behavior-x:contain]
            lg:flex
            [&::-webkit-scrollbar]:hidden
          "
        >
          <span className="sr-only">{currentTitle}</span>

          {visibleMenuItems.map((item) => {
            const isActive =
              location.pathname === item.to ||
              location.pathname.startsWith(`${item.to}/`);

            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={`
                  group inline-flex shrink-0
                  items-center gap-1.5
                  rounded-full px-2.5 py-2
                  text-[10px] font-bold
                  transition-all duration-200
                  xl:px-3 xl:text-[11px]
                  ${
                    isActive
                      ? "bg-[#09A46E] text-white shadow-sm shadow-[#09A46E]/25"
                      : "text-[#526158] hover:bg-[#E8F7F1] hover:text-[#09A46E]"
                  }
                `}
              >
                <span
                  className={
                    isActive ? "text-white" : "text-[#09A46E]"
                  }
                >
                  {getMenuIcon(item.to)}
                </span>

                <span className="whitespace-nowrap">
                  {item.label}
                </span>
              </NavLink>
            );
          })}
        </nav>

        {/* USER ACTIONS */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">

          {/* DATE */}
          <div className="hidden items-center gap-2 rounded-full border border-[#E4EDE8] bg-[#F2F6F4] px-3 py-1.5 font-mono text-[10px] text-[#6B7280] xl:flex">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#09A46E]" />

            <span>
              {new Date().toLocaleDateString("id-ID", {
                weekday: "short",
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </span>
          </div>

          {/* PROFILE */}
          <div className="flex items-center gap-2 rounded-full border border-[#E4EDE8] bg-white py-1 pl-1 pr-2 sm:pr-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#09A46E] text-xs font-bold text-white sm:h-8 sm:w-8">
              {pengguna?.name?.charAt(0)?.toUpperCase() ?? "P"}
            </span>

            <span className="hidden min-w-0 sm:block">
              <span className="block max-w-[100px] truncate text-[11px] font-bold leading-tight text-[#17211C]">
                {pengguna?.name?.split(" ")[0] ?? "Pengurus"}
              </span>

              <span className="mt-0.5 block text-[9px] font-semibold capitalize text-[#09A46E]">
                {pengguna?.role?.replaceAll("_", " ") ?? "Pengurus"}
              </span>
            </span>
          </div>

          {/* LOGOUT */}
          <button
            type="button"
            onClick={handleLogout}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#E4EDE8] bg-white text-[#7A857F] shadow-2xs transition-all hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 sm:h-10 sm:w-10"
            aria-label="Keluar dari akun"
            title="Keluar"
          >
            <LogOut size={15} />
          </button>
        </div>

      </div>
    </header>
  );
}
