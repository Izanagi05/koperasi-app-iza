
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { ADMIN_MENU, SECTION_NAV } from "@/config/navigation";
import { canAccess } from "@/config/access";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { logoutPengguna } from "@/store/slices/autentikasiSlice";
import { ROUTES } from "@/config/routes";
import { resolveImageUrl } from "@/utils/imageUrl";
import { Settings } from "lucide-react";
import {
  IconDashboard,
  IconAnggota,
  IconSimpanan,
  IconPinjaman,
  IconCash,
  IconReports,
  IconLogAudit,
  IconArrowRight,
} from "@/components/ui/Icons";

interface AdminSidebarProps {
  open: boolean;
  onClose: () => void;
  onOpenProfile?: () => void;
}

const getCategory = (to: string) => {
  if (to === ROUTES.admin.dashboard.root || to.startsWith("/admin/dashboard/")) {
    return "main";
  }

  if (
    to.startsWith("/admin/keanggotaan") ||
    to.startsWith("/admin/pengguna")
  ) {
    return "members";
  }

  if (
    to.startsWith("/admin/simpanan") ||
    to.startsWith("/admin/pinjaman") ||
    to.startsWith("/admin/keuangan")
  ) {
    return "operations";
  }

  return "reports";
};

const getIcon = (to: string) => {
  if (to.includes("dashboard")) return <IconDashboard size={18} />;
  if (to.includes("keanggotaan") || to.includes("pengguna")) {
    return <IconAnggota size={18} />;
  }
  if (to.includes("simpanan")) return <IconSimpanan size={18} />;
  if (to.includes("pinjaman")) return <IconPinjaman size={18} />;
  if (to.includes("keuangan")) return <IconCash size={18} />;
  if (to.includes("audit") || to.includes("hak-akses")) {
    return <IconLogAudit size={18} />;
  }
  return <IconReports size={18} />;
};

const GROUPS = [
  { id: "main", label: "Ikhtisar Eksekutif" },
  { id: "members", label: "Keanggotaan" },
  { id: "operations", label: "Operasional Simpan Pinjam" },
  { id: "reports", label: "Transparansi & Pengawasan" },
] as const;

export default function AdminSidebar({
  open,
  onClose,
  onOpenProfile,
}: AdminSidebarProps) {
  const pengguna = useAppSelector((state) => state.autentikasi.currentUser);
  const memberItems = useAppSelector((state) => state.anggota.allItems);
  const savingsItems = useAppSelector((state) => state.simpanan.allItems);
  const loanItems = useAppSelector((state) => state.pinjaman.allItems);
  const cashItems = useAppSelector((state) => state.keuangan.transactions);

  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const items = ADMIN_MENU.filter(
    (item) => !pengguna || canAccess(item.to, pengguna.role),
  );

  const activeSection = SECTION_NAV.find(
    (s) => pathname === s.prefix || pathname.startsWith(`${s.prefix}/`),
  );

  const pendingMembersCount = (Array.isArray(memberItems) ? memberItems : []).filter(
    (m: any) =>
      ["menunggu_verifikasi", "menunggu_sp", "pending_verification", "payment_pending"].includes(
        String(m.status_keanggotaan ?? m.status ?? "").toLowerCase(),
      ),
  ).length;
  const pendingSavingsCount = (Array.isArray(savingsItems) ? savingsItems : []).filter(
    (s: any) =>
      ["menunggu", "pending", "pending_verifikasi"].includes(
        String(s.status ?? "").toLowerCase(),
      ),
  ).length;
  const pendingLoansCount = (Array.isArray(loanItems) ? loanItems : []).filter(
    (l: any) =>
      [
        "diajukan",
        "disetujui",
        "submitted",
        "under_review",
        "verified_bendahara",
        "approved_ketua",
      ].includes(String(l.status ?? "").toLowerCase()),
  ).length;
  const pendingCashCount = (Array.isArray(cashItems) ? cashItems : []).filter(
    (c: any) =>
      ["menunggu_verifikasi", "pending_verification", "draft"].includes(
        String(c.status ?? "").toLowerCase(),
      ),
  ).length;

  const getBadgeCount = (to: string): number | undefined => {
    if (to === ROUTES.admin.keanggotaan.root && pendingMembersCount > 0)
      return pendingMembersCount;
    if (to === ROUTES.admin.simpanan.root && pendingSavingsCount > 0)
      return pendingSavingsCount;
    if (to === ROUTES.admin.pinjaman.root && pendingLoansCount > 0)
      return pendingLoansCount;
    if (to === ROUTES.admin.keuangan.root && pendingCashCount > 0)
      return pendingCashCount;
    return undefined;
  };

  const cmsKonten = useAppSelector((state) => state.cms.kontenPublik);
  const logoSrc = cmsKonten?.logoUrl ? resolveImageUrl(cmsKonten.logoUrl) : null;
  const siteTitle = cmsKonten?.siteTitle || "berkahbersama.";
  const tagline = cmsKonten?.tagline || "Panel Pengurus";

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-stone-950/45 backdrop-blur-sm transition-opacity duration-300 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed bottom-0 left-0 top-0 z-50 flex w-80 max-w-[88vw] flex-col border-r border-[#E4EDE8] bg-white text-[#526158] shadow-2xl transition-transform duration-300 ease-in-out lg:hidden ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-[#E4EDE8] p-5">
          <NavLink
            to={ROUTES.admin.dashboard.root}
            onClick={onClose}
            className="group flex items-center gap-3 text-left"
          >
            {logoSrc ? (
              <img
                src={logoSrc}
                alt={siteTitle}
                className="h-9 w-auto max-w-[130px] object-contain transition-transform group-hover:scale-105"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                  const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                  if (fallback) fallback.style.display = "flex";
                }}
              />
            ) : null}

            <div
              className={`h-9 w-9 items-center justify-center rounded-full bg-[#09A46E] font-black text-white shadow-sm transition-transform group-hover:scale-105 ${
                logoSrc ? "hidden" : "flex"
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5 fill-white"
                fill="currentColor"
              >
                <path d="M17 8C8 10 5.9 16.17 3.82 19.28C6.17 20.41 8.89 21 12 21C17.5 21 22 17.5 22 12C22 8.5 20 5.5 17 4C17.5 5.5 17.5 7 17 8Z" />
                <path
                  d="M7 4C7 9 9 12 11.5 14.5C14 17 16 18 17 18C14 19 11 19 8 17C5.5 15 4 12 4 9C4 6.5 5 4.5 7 4Z"
                  fillOpacity="0.6"
                />
              </svg>
            </div>

            <div>
              <div className="text-lg font-black tracking-tight text-[#17211C] transition-colors group-hover:text-[#09A46E]">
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
              </div>
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#09A46E]">
                {tagline}
              </div>
            </div>
          </NavLink>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-[#7A857F] transition-colors hover:bg-[#F0F3EF] hover:text-[#17211C]"
            aria-label="Tutup sidebar"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="mx-4 my-3 rounded-2xl border border-[#E4EDE8] bg-[#F8FAF7] p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#09A46E] font-bold text-white">
              {pengguna?.name?.charAt(0) ?? "P"}
            </div>

            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-[#17211C]">
                {pengguna?.name ?? "Pengurus Koperasi"}
              </div>
              <div className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-[#09A46E]/20 bg-[#E8F7F1] px-2.5 py-1 text-[10px] font-semibold capitalize text-[#09A46E]">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#09A46E]" />
                <span className="truncate">
                  {pengguna?.role?.replaceAll("_", " ") ?? "Pengurus"}
                </span>
              </div>
            </div>
          </div>
        </div>

        <nav className="scrollbar-none flex-1 space-y-5 overflow-y-auto px-4 py-4">
          {GROUPS.map((group) => {
            const groupItems = items.filter(
              (item) => getCategory(item.to) === group.id,
            );

            if (groupItems.length === 0) return null;

            return (
              <div key={group.id}>
                <div className="mb-2 px-3 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7A857F]">
                  {group.label}
                </div>

                <div className="space-y-1">
                  {groupItems.map((item) => {
                    const badge = getBadgeCount(item.to);
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.to === ROUTES.admin.dashboard.root}
                        onClick={onClose}
                        className={({ isActive }) =>
                          `flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-xs font-semibold transition-all duration-200 ${
                            isActive
                              ? "bg-[#09A46E] text-white shadow-sm shadow-[#09A46E]/25"
                              : "text-[#526158] hover:bg-[#E8F7F1] hover:text-[#09A46E]"
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <div className="flex min-w-0 items-center gap-3">
                              <span
                                className={
                                  isActive ? "text-white" : "text-[#09A46E]"
                                }
                              >
                                {getIcon(item.to)}
                              </span>
                              <span className="truncate">{item.label}</span>
                            </div>

                            {badge ? (
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                  isActive
                                    ? "bg-white text-[#09A46E]"
                                    : "bg-[#E8F7F1] text-[#09A46E]"
                                }`}
                              >
                                {badge}
                              </span>
                            ) : isActive ? (
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-white" />
                            ) : null}
                          </>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {activeSection && activeSection.items.length > 0 && (
            <div className="pt-3 border-t border-[#E4EDE8]">
              <div className="mb-2 px-3 font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#09A46E]">
                Sub-Fitur Modul Aktif
              </div>
              <div className="space-y-1">
                {activeSection.items.map((sub) => (
                  <NavLink
                    key={sub.to}
                    to={sub.to}
                    end
                    onClick={onClose}
                    className={({ isActive }) =>
                      `flex w-full items-center justify-between px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                        isActive
                          ? "bg-[#E8F7F1] text-[#09A46E] font-bold"
                          : "text-[#526158] hover:bg-stone-100"
                      }`
                    }
                  >
                    <span className="truncate">{sub.label}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          )}
        </nav>

        <div className="space-y-2 border-t border-[#E4EDE8] p-4">
          {onOpenProfile && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenProfile();
              }}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[#DCE3DE] bg-[#F8FAF7] px-3 py-2 text-xs font-bold text-[#17211C] transition-colors hover:border-[#09A46E]/40 hover:bg-[#E8F7F1]"
            >
              <Settings size={13} className="text-[#09A46E]" />
              <span>Pengaturan Profil & Akun</span>
            </button>
          )}

          <NavLink
            to={ROUTES.anggota.dashboard}
            onClick={onClose}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#09A46E]/25 bg-[#E8F7F1] px-3 py-2.5 text-xs font-bold text-[#087F5B] transition-colors hover:bg-[#D4EFE4]"
          >
            <span>Buka Portal Anggota</span>
            <IconArrowRight size={13} />
          </NavLink>

          <NavLink
            to={ROUTES.home}
            onClick={onClose}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#7A857F] transition-colors hover:bg-[#F0F3EF] hover:text-[#17211C]"
          >
            <span>Kembali ke Web Publik</span>
            <span>↗</span>
          </NavLink>

          <button
            type="button"
            onClick={() => {
              onClose();
              void dispatch(logoutPengguna());
              navigate(ROUTES.auth.login, { replace: true });
            }}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-rose-600 transition-colors hover:bg-rose-50 hover:text-rose-700"
          >
            Keluar dari Akun
          </button>

          <div className="pt-1 text-center font-mono text-[10px] text-[#7A857F]">
            Koperasi Core v1.2 • Online
          </div>
        </div>
      </aside>
    </>
  );
}
