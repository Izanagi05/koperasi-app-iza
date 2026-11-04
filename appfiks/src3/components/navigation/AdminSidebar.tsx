
import { useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { ADMIN_MENU } from "@/config/navigation";
import { canAccess } from "@/config/access";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { logoutUser } from "@/store/slices/authSlice";
import { ROUTES } from "@/config/routes";
import {
  IconDashboard,
  IconMembers,
  IconSavings,
  IconLoans,
  IconCash,
  IconReports,
  IconAudit,
  IconArrowRight,
} from "@/components/ui/Icons";

interface AdminSidebarProps {
  open: boolean;
  onClose: () => void;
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
    return <IconMembers size={18} />;
  }
  if (to.includes("simpanan")) return <IconSavings size={18} />;
  if (to.includes("pinjaman")) return <IconLoans size={18} />;
  if (to.includes("keuangan")) return <IconCash size={18} />;
  if (to.includes("audit") || to.includes("hak-akses")) {
    return <IconAudit size={18} />;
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
}: AdminSidebarProps) {
  const user = useAppSelector((state) => state.auth.currentUser);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const items = ADMIN_MENU.filter(
    (item) => !user || canAccess(item.to, user.role),
  );

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40  bg-stone-950/60 backdrop-blur-xs transition-opacity duration-300 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed bottom-0 left-0 top-0 z-50 flex w-72 flex-col border-r border-[#152e23] bg-[#091510] text-stone-300 transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-[#152e23] p-6">
          <NavLink
            to={ROUTES.admin.dashboard.root}
            onClick={onClose}
            className="group flex items-center gap-3 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 font-black text-stone-950 shadow-md transition-transform group-hover:scale-105">
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5 fill-stone-950"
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
              <div className="text-lg font-black tracking-tight text-white transition-colors group-hover:text-emerald-400">
                berkahbersama<span className="text-emerald-500">.</span>
              </div>
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                Panel Pengurus
              </div>
            </div>
          </NavLink>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-400 transition-colors hover:bg-stone-800 hover:text-white lg:hidden"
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

        <div className="mx-4 my-3 rounded-2xl border border-[#1b3d30] bg-[#0f241c] p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 font-bold text-stone-950">
              {user?.name?.charAt(0) ?? "P"}
            </div>

            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-white">
                {user?.name ?? "Pengurus Koperasi"}
              </div>
              <div className="mt-0.5 inline-flex items-center gap-1.5 rounded-md border border-emerald-700/50 bg-emerald-950 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                <span className="truncate">
                  {user?.role?.replaceAll("_", " ") ?? "Pengurus"}
                </span>
              </div>
            </div>
          </div>
        </div>

        <nav className="scrollbar-none flex-1 space-y-5 overflow-y-auto px-4 py-2">
          {GROUPS.map((group) => {
            const groupItems = items.filter(
              (item) => getCategory(item.to) === group.id,
            );

            if (groupItems.length === 0) return null;

            return (
              <div key={group.id}>
                <div className="mb-2 px-3 font-mono text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                  {group.label}
                </div>

                <div className="space-y-1">
                  {groupItems.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === ROUTES.admin.dashboard.root}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all duration-200 ${
                          isActive
                            ? "bg-emerald-600 text-white shadow-md shadow-emerald-900/30"
                            : "text-stone-300 hover:bg-[#12281f] hover:text-white"
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              className={
                                isActive ? "text-white" : "text-stone-400"
                              }
                            >
                              {getIcon(item.to)}
                            </span>
                            <span className="truncate">{item.label}</span>
                          </div>

                          {isActive && (
                            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-white" />
                          )}
                        </>
                      )}
                    </NavLink>
                  ))}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-[#152e23] p-4">
          <NavLink
            to={ROUTES.anggota.dashboard}
            onClick={onClose}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#1e4b39] bg-[#0e271e] px-3 py-2 text-xs font-semibold text-emerald-300 transition-colors hover:bg-[#15382b] hover:text-white"
          >
            <span>Buka Portal Anggota</span>
            <IconArrowRight size={13} />
          </NavLink>

          <NavLink
            to={ROUTES.home}
            onClick={onClose}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium text-stone-400 transition-colors hover:bg-[#12281f] hover:text-stone-200"
          >
            <span>Kembali ke Web Publik</span>
            <span>↗</span>
          </NavLink>

          <button
            type="button"
            onClick={() => {
              onClose();
              void dispatch(logoutUser());
              navigate(ROUTES.auth.login, { replace: true });
            }}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-950/50 hover:text-rose-200"
          >
            Keluar dari Akun
          </button>

          <div className="pt-1 text-center font-mono text-[10px] text-stone-400">
            Koperasi Core v1.2 • Online
          </div>
        </div>
      </aside>
    </>
  );
}
