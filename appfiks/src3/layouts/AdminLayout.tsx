
import { useState } from "react";
import SectionNav from "@/components/navigation/SectionNav";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { ADMIN_MENU } from "@/config/navigation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { logoutUser } from "@/store/slices/authSlice";
import { ROUTES } from "@/config/routes";
import { IconAudit } from "@/components/ui/Icons";
import AdminSidebar from "@/components/navigation/AdminSidebar";

export default function AdminLayout() {
  const user = useAppSelector((state) => state.auth.currentUser);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentItem = [...ADMIN_MENU]
    .filter((item) => {
      const route = item.to;
      return (
        location.pathname === route ||
        location.pathname.startsWith(`${route}/`)
      );
    })
    .sort((a, b) => b.to.length - a.to.length)[0];

  const currentTitle =
    currentItem?.label ??
    (location.pathname === ROUTES.admin.dashboard.root
      ? "Dashboard Eksekutif"
      : "Panel Pengurus");

  return (
    <div className="flex min-h-screen bg-[#F7F8F5] font-sans antialiased text-[#17211C]">
      <AdminSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-h-screen flex-1 flex-col transition-all duration-300 lg:ml-72">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-stone-200/80 bg-white/95 px-4 shadow-2xs backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="cursor-pointer rounded-xl p-2 text-stone-700 transition-colors hover:bg-stone-100 lg:hidden"
              aria-label="Buka menu navigasi sidebar"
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
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </button>

            <div>
              <div className="flex items-center gap-1.5 font-mono text-[11px] text-stone-400">
                <span>Pengurus Koperasi</span>
                <span>/</span>
                <span className="font-semibold text-emerald-800">
                  {currentTitle}
                </span>
              </div>

              <h2 className="text-base font-bold leading-tight tracking-tight text-stone-900 sm:text-lg">
                {currentTitle}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-full border border-stone-200/80 bg-stone-100 px-3 py-1.5 font-mono text-xs text-stone-500 sm:flex">
              <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
              <span>
                {new Date().toLocaleDateString("id-ID", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </div>

            <div className="flex items-center gap-2 border-l border-stone-200 pl-3">
              <div className="hidden text-right md:block">
                <div className="text-xs font-bold leading-tight text-stone-900">
                  {user?.name?.split(" ")[0] ?? "Pengurus"}
                </div>
                <div className="text-[10px] font-semibold text-emerald-800">
                  {user?.role?.replaceAll("_", " ") ?? "Pengurus"}
                </div>
              </div>

              <div className="flex h-8 w-8 items-center justify-center rounded-full border border-stone-300 bg-emerald-800 text-xs font-bold text-white">
                {user?.name?.charAt(0) ?? "P"}
              </div>

              <button
                type="button"
                onClick={() => {
                  void dispatch(logoutUser());
                  navigate(ROUTES.auth.login, { replace: true });
                }}
                className="cursor-pointer rounded-xl border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-600 transition-colors hover:bg-rose-50 hover:text-rose-700"
              >
                Keluar
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {user?.role === "pengawas" && (
            <div className="mb-6 flex flex-col justify-between gap-3 rounded-2xl border border-slate-700 bg-slate-900 p-4 text-xs text-slate-100 shadow-sm sm:flex-row sm:items-center">
              <div className="flex items-start gap-2.5 sm:items-center">
                <IconAudit
                  size={18}
                  className="mt-0.5 shrink-0 text-emerald-400 sm:mt-0"
                />
                <span>
                  <strong className="text-emerald-400">
                    Mode Badan Pengawas (Read-Only Audit):
                  </strong>{" "}
                  Anda memiliki akses untuk meninjau data kas, saldo, portofolio
                  pinjaman, dan log audit. Hak eksekusi mutasi kas dinonaktifkan
                  sesuai aturan pengawasan.
                </span>
              </div>

              <span className="shrink-0 self-start rounded-full border border-slate-700 bg-slate-800 px-2.5 py-1 font-mono text-[11px] text-slate-300 sm:self-center">
                AUDIT_ACTIVE
              </span>
            </div>
          )}

          <SectionNav />
            <Outlet />
        </main>

        <footer className="mt-auto border-t border-stone-200/80 bg-white py-6 text-center text-xs text-stone-500">
          <div className="mx-auto max-w-7xl space-y-1 px-4">
            <p className="font-semibold text-stone-700">
              © {new Date().getFullYear()} Berkah Bersama — Panel Eksekutif &
              Operasional Pengurus
            </p>
            <p className="text-stone-400">
              Sistem tata kelola keuangan berpedoman pada UU Koperasi No.
              25/1992 dan AD/ART Berkah Bersama.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
