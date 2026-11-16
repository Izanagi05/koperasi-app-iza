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
  Search,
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
import { resolveImageUrl } from "@/utils/imageUrl";

type AuthNavbarProps = {
  onOpenSidebar: () => void;
  onOpenSearch?: () => void;
  onOpenProfile?: () => void;
};

export default function AuthNavbar({
  onOpenSidebar,
  onOpenSearch,
  onOpenProfile,
}: AuthNavbarProps) {
  const pengguna = useAppSelector(
    (state) => state.autentikasi.currentUser,
  );
  const cmsKonten = useAppSelector((state) => state.cms.kontenPublik);
  const memberItems = useAppSelector((state) => state.anggota.allItems);
  const savingsItems = useAppSelector((state) => state.simpanan.allItems);
  const loanItems = useAppSelector((state) => state.pinjaman.allItems);
  const cashItems = useAppSelector((state) => state.keuangan.transactions);

  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const safeMembers = Array.isArray(memberItems) ? memberItems : [];
  const safeSavings = Array.isArray(savingsItems) ? savingsItems : [];
  const safeLoans = Array.isArray(loanItems) ? loanItems : [];
  const safeCash = Array.isArray(cashItems) ? cashItems : [];

  const pendingMembersCount = safeMembers.filter((m: any) => {
    const st = String(m.status_keanggotaan ?? m.status ?? "").toLowerCase();
    return [
      "menunggu_verifikasi",
      "menunggu_sp",
      "pending_verification",
      "payment_pending",
    ].includes(st);
  }).length;

  const pendingSavingsCount = safeSavings.filter((s: any) => {
    const st = String(s.status ?? "").toLowerCase();
    return ["menunggu", "pending", "pending_verifikasi"].includes(st);
  }).length;

  const pendingLoansCount = safeLoans.filter((l: any) => {
    const st = String(l.status ?? "").toLowerCase();
    return [
      "diajukan",
      "disetujui",
      "submitted",
      "under_review",
      "verified_bendahara",
      "approved_ketua",
    ].includes(st);
  }).length;

  const pendingCashCount = safeCash.filter((c: any) => {
    const st = String(c.status ?? "").toLowerCase();
    return [
      "menunggu_verifikasi",
      "pending_verification",
      "draft",
    ].includes(st);
  }).length;

  const getBadgeCount = (to: string): number | undefined => {
    if (to === ROUTES.admin.keanggotaan.root && pendingMembersCount > 0) {
      return pendingMembersCount;
    }
    if (to === ROUTES.admin.simpanan.root && pendingSavingsCount > 0) {
      return pendingSavingsCount;
    }
    if (to === ROUTES.admin.pinjaman.root && pendingLoansCount > 0) {
      return pendingLoansCount;
    }
    if (to === ROUTES.admin.keuangan.root && pendingCashCount > 0) {
      return pendingCashCount;
    }
    return undefined;
  };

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
    if (to.includes("dashboard")) return <LayoutGrid size={14} />;
    if (to.includes("keanggotaan") || to.includes("pengguna")) {
      return <Users size={14} />;
    }
    if (to.includes("simpanan")) return <Coins size={14} />;
    if (to.includes("pinjaman")) return <Briefcase size={14} />;
    if (to.includes("keuangan")) return <Wallet size={14} />;
    if (to.includes("persediaan")) return <Boxes size={14} />;
    if (to.includes("inventaris")) return <Building2 size={14} />;
    if (to.includes("akuntansi")) return <BookOpen size={14} />;
    if (to.includes("laporan") || to.includes("shu")) {
      return <FileSpreadsheet size={14} />;
    }
    if (to.includes("konten")) return <Globe size={14} />;
    if (
      to.includes("audit") ||
      to.includes("hak-akses") ||
      to.includes("peran")
    ) {
      return <ShieldCheck size={14} />;
    }
    return <Settings size={14} />;
  };

  // LOGOUT
  const handleLogout = () => {
    void dispatch(logoutPengguna());
    navigate(ROUTES.auth.login, { replace: true });
  };

  const logoSrc = cmsKonten?.logoUrl ? resolveImageUrl(cmsKonten.logoUrl) : null;
  const siteTitle = cmsKonten?.siteTitle || "berkahbersama.";
  const tagline = cmsKonten?.tagline || "Panel Pengurus";

  return (
    <header className="sticky top-0 z-30 bg-[#F2F6F4]/90 backdrop-blur-md px-4 sm:px-6 lg:px-8 pt-3.5 pb-3 print:hidden">
      <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-2.5 xl:gap-4">
        {/* Left: Mobile Trigger & Brand Mark */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSidebar}
            className="lg:hidden p-2.5 rounded-full bg-white text-stone-700 border border-[#E4EDE8] shadow-2xs cursor-pointer hover:border-[#09A46E]/40 transition-colors"
            aria-label="Buka menu navigasi"
          >
            <Menu size={18} />
          </button>

          <NavLink
            to={ROUTES.admin.dashboard.root}
            className="flex items-center gap-2.5 cursor-pointer group focus:outline-none text-left"
            title="Dashboard Eksekutif"
          >
            {logoSrc ? (
              <img
                src={logoSrc}
                alt={siteTitle}
                className="h-9 w-auto max-w-[140px] sm:max-w-[180px] object-contain transition-transform group-hover:scale-105"
                onError={(e) => {
                  // Jika URL gambar gagal dimuat, fallback ke SVG icon
                  e.currentTarget.style.display = "none";
                  const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                  if (fallback) fallback.style.display = "flex";
                }}
              />
            ) : null}

            <span
              className={`h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#09A46E] text-white shadow-sm transition-transform group-hover:scale-105 ${
                logoSrc ? "hidden" : "flex"
              }`}
            >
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
                {siteTitle.includes(".") ? (
                  <>
                    {siteTitle.slice(0, siteTitle.lastIndexOf("."))}
                    <span className="text-[#09A46E]">.</span>
                  </>
                ) : (
                  <>
                    {siteTitle}
                    <span className="text-[#09A46E]">.</span>
                  </>
                )}
              </span>
              <span className="mt-0.5 block whitespace-nowrap font-mono text-[9px] font-semibold uppercase tracking-wider text-[#09A46E]">
                {tagline}
              </span>
            </span>
          </NavLink>
        </div>

        {/* Center: Floating White Pill Navigation Tabs */}
        <nav
          aria-label="Navigasi utama pengurus"
          className="hidden lg:flex items-center gap-0.5 xl:gap-1 bg-white rounded-full p-1 xl:p-1.5 shadow-[0_2px_16px_rgba(9,164,110,0.05)] border border-[#E4EDE8] overflow-x-auto max-w-full min-w-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [overscroll-behavior-x:contain]"
        >
          <span className="sr-only">{currentTitle}</span>

          {visibleMenuItems.map((item) => {
            const isActive =
              location.pathname === item.to ||
              location.pathname.startsWith(`${item.to}/`);
            const badgeCount = getBadgeCount(item.to);

            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={`px-2.5 xl:px-3.5 py-1.5 xl:py-2 rounded-full text-[11px] xl:text-xs font-semibold transition-all duration-200 cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  isActive
                    ? "bg-[#09A46E] text-white font-bold shadow-xs shadow-[#09A46E]/25"
                    : "text-[#6B7280] hover:text-[#111827] hover:bg-[#F2F6F4]"
                }`}
              >
                <span
                  className={
                    isActive ? "text-white" : "text-[#09A46E]/80"
                  }
                >
                  {getMenuIcon(item.to)}
                </span>
                <span>{item.label}</span>
                {badgeCount ? (
                  <span
                    className={`min-w-4 h-4 px-1 rounded-full text-[9px] font-bold flex items-center justify-center ${
                      isActive
                        ? "bg-white text-[#09A46E]"
                        : "bg-[#09A46E] text-white"
                    }`}
                  >
                    {badgeCount}
                  </span>
                ) : null}
              </NavLink>
            );
          })}
        </nav>

        {/* Right: Search, Profile Pill & Logout */}
        <div className="flex items-center gap-2 shrink-0">
          {onOpenSearch && (
            <button
              type="button"
              onClick={onOpenSearch}
              className="w-9 h-9 xl:w-10 xl:h-10 rounded-full bg-white border border-[#E4EDE8] flex items-center justify-center text-[#374151] hover:text-[#09A46E] hover:border-[#09A46E]/40 transition-all cursor-pointer shadow-2xs"
              title="Pencarian Global (Ctrl+K)"
              aria-label="Pencarian Global (Ctrl+K)"
            >
              <Search size={16} />
            </button>
          )}

          {/* User Avatar Pill */}
          <button
            type="button"
            onClick={() => onOpenProfile?.()}
            className="flex items-center gap-2 pl-1.5 pr-2.5 xl:pr-3 py-1 rounded-full bg-white border border-[#E4EDE8] hover:border-[#09A46E]/40 transition-all cursor-pointer shadow-2xs"
            title="Pengaturan Profil & Kata Sandi"
          >
            {pengguna?.avatarUrl ? (
              <img
                src={pengguna.avatarUrl}
                alt={pengguna.name}
                className="w-7 h-7 xl:w-8 xl:h-8 rounded-full object-cover border border-[#09A46E]/30"
              />
            ) : (
              <div className="w-7 h-7 xl:w-8 xl:h-8 rounded-full bg-[#09A46E] text-white font-bold text-xs flex items-center justify-center shrink-0">
                {pengguna?.name?.charAt(0)?.toUpperCase() ?? "P"}
              </div>
            )}
            <div className="hidden xl:block text-left leading-tight">
              <span className="block text-xs font-bold text-[#111827] max-w-[96px] truncate">
                {pengguna?.name?.split(" ")[0] ?? "Pengurus"}
              </span>
              <span className="block text-[9px] font-semibold capitalize text-[#09A46E]">
                {pengguna?.role?.replaceAll("_", " ") ?? "Pengurus"}
              </span>
            </div>
            <span className="text-[10px] text-[#6B7280] hidden sm:inline">
              ▾
            </span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="w-9 h-9 xl:w-10 xl:h-10 rounded-full bg-white text-[#6B7280] border border-[#E4EDE8] hover:bg-red-50 hover:text-red-600 hover:border-red-200 flex items-center justify-center cursor-pointer transition-all shadow-2xs"
            aria-label="Keluar dari akun"
            title="Keluar Sesi"
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </header>
  );
}
