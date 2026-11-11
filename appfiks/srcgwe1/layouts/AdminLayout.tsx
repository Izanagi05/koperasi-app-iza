
import { useEffect, useRef, useState } from "react";
import SectionNav from "@/components/navigation/SectionNav";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { ADMIN_MENU } from "@/config/navigation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { logoutPengguna } from "@/store/slices/autentikasiSlice";
import { ROUTES } from "@/config/routes";
import { IconLogAudit } from "@/components/ui/Icons";
import AdminSidebar from "@/components/navigation/AdminSidebar";
import { fetchAnggota } from "@/store/slices/anggotaSlice";
import {
  fetchSimpanan,
  fetchSimpananAccounts,
  fetchSimpananRules,
} from "@/store/slices/simpananSlice";
import {
  fetchPinjaman,
  fetchPinjamanProducts,
  fetchPinjamanRules,
} from "@/store/slices/pinjamanSlice";
import {
  fetchCashBankAccounts,
  fetchKeuanganCategories,
  fetchKeuanganTransaksi,
} from "@/store/slices/keuanganSlice";
import {
  fetchPersediaanCategories,
  fetchPersediaanItems,
  fetchMonthlyPersediaanRecap,
  fetchPersediaanMovements,
  fetchPersediaanPurchases,
  fetchPersediaanSales,
} from "@/store/slices/persediaanSlice";
import {
  ambilDataInventaris,
  ambilDataPenyusutanInventaris,
  ambilLaporanRegisterInventaris,
} from "@/store/slices/inventarisSlice";
import {
  fetchAkuntansiAccounts,
  fetchAkuntansiPeriods,
  fetchGeneralJournals,
  fetchBalanceSheet,
  fetchProfitAndLoss,
  fetchTrialBalance,
} from "@/store/slices/akuntansiSlice";
import {
  fetchShuDeductionRules,
  fetchShuDistributionRules,
  fetchShuCalculations,
  fetchShuPeriods,
  fetchShuSchemes,
} from "@/store/slices/shuSlice";
import { fetchCmsMedia, fetchCmsPages, fetchCmsSettings } from "@/store/slices/kontenSlice";
import { fetchLogAuditLogs } from "@/store/slices/logAuditSlice";
import { fetchPinjamanApprovalSteps, fetchSimpananTypes } from "@/store/slices/referensiSlice";
import { fetchManagedPengguna } from "@/store/slices/penggunaSlice";

export default function AdminLayout() {
  const pengguna = useAppSelector((state) => state.autentikasi.currentUser);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const requestedDataGroup = useRef<string | null>(null);

  useEffect(() => {
    const path = location.pathname;
    const year = new Date().getFullYear();
    const group =
      path.includes("/keanggotaan") ? "members"
        : path.includes("/simpanan") ? "savings"
          : path.includes("/pinjaman/jenis") || path.includes("/pinjaman/aturan") ? "loan-settings"
          : path.includes("/pinjaman") ? "loans"
            : path.includes("/keuangan") ? "finance"
            : path.includes("/persediaan/penjualan") ? "stock-sales"
            : path.includes("/persediaan/laporan") ? "stock-report"
              : path.includes("/persediaan") ? "stock"
                : path.includes("/inventaris-kantor/laporan") ? "laporan-inventaris"
                  : path.includes("/inventaris-kantor") ? "inventaris"
                    : path.includes("/akuntansi/neraca-saldo") ? "trial-balance"
                      : path.includes("/akuntansi") ? "accounting"
                        : path.includes("/laporan/phu") ? "report-phu"
                          : path.includes("/laporan/neraca") ? "report-balance"
                            : path.includes("/laporan") ? "reports"
                              : path.includes("/shu") ? "shu"
                                : path.includes("/konten") ? "cms"
                                  : path.includes("/audit-log") ? "audit"
                                                          : path.includes("/pengguna") || path.includes("/peran") ? "users"
                                                          : path.includes("/dashboard") ? "dashboard"
                                      : null;

    if (!group || requestedDataGroup.current === group) return;
    requestedDataGroup.current = group;

    if (group === "members") {
      void dispatch(fetchAnggota());
      void dispatch(fetchSimpanan());
      void dispatch(fetchPinjaman());
    } else if (group === "users") {
      void dispatch(fetchManagedPengguna());
    } else if (group === "savings") {
      void dispatch(fetchAnggota());
      void dispatch(fetchSimpanan());
      void dispatch(fetchSimpananAccounts());
      void dispatch(fetchSimpananRules());
      void dispatch(fetchSimpananTypes());
    } else if (group === "loan-settings") {
      void dispatch(fetchPinjamanProducts(false));
      void dispatch(fetchPinjamanRules());
      void dispatch(fetchPinjamanApprovalSteps());
    } else if (group === "loans") {
      void dispatch(fetchPinjaman());
      void dispatch(fetchAnggota());
      void dispatch(fetchPinjamanProducts());
      void dispatch(fetchPinjamanRules());
    } else if (group === "finance") {
      void dispatch(fetchKeuanganCategories());
      void dispatch(fetchKeuanganTransaksi());
      void dispatch(fetchCashBankAccounts(false));
    } else if (group === "stock") {
      void dispatch(fetchPersediaanCategories());
      void dispatch(fetchPersediaanItems());
      void dispatch(fetchPersediaanPurchases());
      void dispatch(fetchPersediaanSales());
      void dispatch(fetchPersediaanMovements());
    } else if (group === "stock-sales") {
      void dispatch(fetchAnggota());
      void dispatch(fetchPersediaanCategories());
      void dispatch(fetchPersediaanItems());
      void dispatch(fetchPersediaanPurchases());
      void dispatch(fetchPersediaanSales());
      void dispatch(fetchPersediaanMovements());
    } else if (group === "inventaris") {
      void dispatch(fetchAkuntansiPeriods());
      void dispatch(ambilDataInventaris());
      void dispatch(ambilDataPenyusutanInventaris());
    } else if (group === "laporan-inventaris") {
      void dispatch(fetchAkuntansiPeriods());
      void dispatch(ambilDataInventaris());
      void dispatch(ambilDataPenyusutanInventaris());
      void dispatch(ambilLaporanRegisterInventaris(year));
    } else if (group === "accounting") {
      void dispatch(fetchAkuntansiPeriods());
      void dispatch(fetchAkuntansiAccounts());
      void dispatch(fetchGeneralJournals());
    } else if (group === "trial-balance") {
      void dispatch(fetchAkuntansiPeriods());
      void dispatch(fetchAkuntansiAccounts());
      void dispatch(fetchGeneralJournals());
      void dispatch(fetchTrialBalance(`${year}-12-31`));
    } else if (group === "report-phu") {
      void dispatch(fetchProfitAndLoss(year));
    } else if (group === "report-balance") {
      void dispatch(fetchBalanceSheet(`${year}-12-31`));
    } else if (group === "reports") {
      void dispatch(fetchAkuntansiPeriods());
      void dispatch(fetchAkuntansiAccounts());
      void dispatch(fetchGeneralJournals());
    } else if (group === "shu") {
      void dispatch(fetchShuSchemes(year));
      void dispatch(fetchShuPeriods(year)).then((result) => {
        if (fetchShuPeriods.fulfilled.match(result)) {
          result.payload.forEach((period) => {
            void dispatch(fetchShuCalculations(period.id));
          });
        }
      });
      void dispatch(fetchCashBankAccounts(false));
      void dispatch(fetchKeuanganTransaksi());
      void dispatch(fetchShuDeductionRules());
      void dispatch(fetchShuDistributionRules(year));
    } else if (group === "stock-report") {
      void dispatch(fetchPersediaanCategories());
      void dispatch(fetchPersediaanItems());
      void dispatch(fetchMonthlyPersediaanRecap({ year, month: new Date().getMonth() + 1 }));
    } else if (group === "cms") {
      void dispatch(fetchCmsPages());
      void dispatch(fetchCmsMedia());
      void dispatch(fetchCmsSettings());
    } else if (group === "audit") {
      void dispatch(fetchLogAuditLogs());
    } else {
      void dispatch(fetchLogAuditLogs());
      if (pengguna.role === "sekretaris") {
        void dispatch(fetchAnggota());
        void dispatch(fetchCmsPages());
      } else {
        void dispatch(fetchKeuanganCategories());
        void dispatch(fetchKeuanganTransaksi());
        void dispatch(fetchCashBankAccounts(false));
        void dispatch(fetchAkuntansiPeriods());
        void dispatch(fetchAkuntansiAccounts());
        void dispatch(fetchGeneralJournals());
        if (pengguna.role === "ketua" || pengguna.role === "bendahara") {
          void dispatch(fetchAnggota());
        }
        if (pengguna.role === "bendahara") {
          void dispatch(fetchPersediaanPurchases());
          void dispatch(fetchPersediaanSales());
        }
        if (pengguna.role === "pengawas") {
          void dispatch(fetchPersediaanItems());
        }
      }
    }
  }, [dispatch, location.pathname, pengguna.role]);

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
                  {pengguna?.name?.split(" ")[0] ?? "Pengurus"}
                </div>
                <div className="text-[10px] font-semibold text-emerald-800">
                  {pengguna?.role?.replaceAll("_", " ") ?? "Pengurus"}
                </div>
              </div>

              <div className="flex h-8 w-8 items-center justify-center rounded-full border border-stone-300 bg-emerald-800 text-xs font-bold text-white">
                {pengguna?.name?.charAt(0) ?? "P"}
              </div>

              <button
                type="button"
                onClick={() => {
                  void dispatch(logoutPengguna());
                  navigate(ROUTES.auth.login, { replace: true });
                }}
                className="cursor-pointer rounded-xl border border-stone-200 px-2.5 py-1.5 text-xs font-semibold text-stone-600 transition-colors hover:bg-rose-50 hover:text-rose-700"
              >
                Keluar
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto relative w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {pengguna?.role === "pengawas" && (
            <div className="mb-6 flex flex-col justify-between gap-3 rounded-2xl border border-slate-700 bg-slate-900 p-4 text-xs text-slate-100 shadow-sm sm:flex-row sm:items-center">
              <div className="flex items-start gap-2.5 sm:items-center">
                <IconLogAudit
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
