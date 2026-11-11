
import { useEffect, useRef, useState } from "react";
import SectionNav from "@/components/navigation/SectionNav";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { ADMIN_MENU } from "@/config/navigation";
import { canAccess } from "@/config/access";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { logoutPengguna } from "@/store/slices/autentikasiSlice";
import { ROUTES } from "@/config/routes";
import { IconLogAudit } from "@/components/ui/Icons";
import {
  BookOpen,
  Boxes,
  Building2,
  FileSpreadsheet,
  Globe,
  LayoutGrid,
  LogOut,
  Menu,
  Briefcase,
  Coins,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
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

  const visibleMenuItems = ADMIN_MENU.filter((item) =>
    canAccess(item.to, pengguna.role),
  );

  const getMenuIcon = (to: string) => {
    if (to.includes("dashboard")) return <LayoutGrid size={15} />;
    if (to.includes("keanggotaan") || to.includes("pengguna")) return <Users size={15} />;
    if (to.includes("simpanan")) return <Coins size={15} />;
    if (to.includes("pinjaman")) return <Briefcase size={15} />;
    if (to.includes("keuangan")) return <Wallet size={15} />;
    if (to.includes("persediaan")) return <Boxes size={15} />;
    if (to.includes("inventaris")) return <Building2 size={15} />;
    if (to.includes("akuntansi")) return <BookOpen size={15} />;
    if (to.includes("laporan") || to.includes("shu")) return <FileSpreadsheet size={15} />;
    if (to.includes("konten")) return <Globe size={15} />;
    if (to.includes("audit") || to.includes("hak-akses") || to.includes("peran")) return <ShieldCheck size={15} />;
    return <Settings size={15} />;
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F2F6F4] font-sans antialiased text-[#17211C] selection:bg-[#09A46E]/15 selection:text-[#09A46E]">
      <AdminSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <header className="sticky top-0 z-30 bg-[#F2F6F4]/90 px-3 pt-3 pb-2 backdrop-blur-md print:hidden sm:px-5 sm:pt-3.5 lg:px-6">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 rounded-[28px] border border-[#E4EDE8] bg-white/95 px-3 py-2.5 shadow-[0_4px_20px_rgba(9,164,110,0.05)] sm:px-4 xl:gap-4">
          <div className="flex min-w-0 shrink-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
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
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#09A46E] text-white shadow-sm transition-transform group-hover:scale-105">
                <svg viewBox="0 0 24 24" className="h-4 w-4 fill-white" aria-hidden="true">
                  <path d="M17 8C8 10 5.9 16.17 3.82 19.28C6.17 20.41 8.89 21 12 21C17.5 21 22 17.5 22 12C22 8.5 20 5.5 17 4C17.5 5.5 17.5 7 17 8Z" />
                  <path d="M7 4C7 9 9 12 11.5 14.5C14 17 16 18 17 18C14 19 11 19 8 17C5.5 15 4 12 4 9C4 6.5 5 4.5 7 4Z" fillOpacity="0.6" />
                </svg>
              </span>
              <span className="hidden min-w-0 sm:block">
                <span className="block whitespace-nowrap text-sm font-black leading-tight tracking-tight text-[#17211C] transition-colors group-hover:text-[#09A46E] xl:text-base">
                  berkahbersama<span className="text-[#09A46E]">.</span>
                </span>
                <span className="mt-0.5 block whitespace-nowrap font-mono text-[9px] font-semibold uppercase tracking-wider text-[#09A46E]">
                  Panel Pengurus
                </span>
              </span>
            </NavLink>
          </div>pppp

          <nav aria-label="Navigasi utama pengurus" className="hidden min-w-0 flex-1 items-center justify-center gap-1 overflow-x-auto px-1 [scrollbar-width:none] lg:flex [&::-webkit-scrollbar]:hidden">
            <span className="sr-only">{currentTitle}</span>
            {visibleMenuItems.map((item) => {
              const isActive = location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={`group inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-2 text-[10px] font-bold transition-all duration-200 xl:px-3 xl:text-[11px] ${
                    isActive
                      ? "bg-[#09A46E] text-white shadow-sm shadow-[#09A46E]/25"
                      : "text-[#526158] hover:bg-[#E8F7F1] hover:text-[#09A46E]"
                  }`}
                >
                  <span className={isActive ? "text-white" : "text-[#09A46E]"}>{getMenuIcon(item.to)}</span>
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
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

            <div className="flex items-center gap-2 rounded-full border border-[#E4EDE8] bg-white py-1 pl-1 pr-2 sm:pr-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#09A46E] text-xs font-bold text-white sm:h-8 sm:w-8">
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

            <button
              type="button"
              onClick={() => {
                void dispatch(logoutPengguna());
                navigate(ROUTES.auth.login, { replace: true });
              }}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#E4EDE8] bg-white text-[#7A857F] shadow-2xs transition-all hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 sm:h-10 sm:w-10"
              aria-label="Keluar dari akun"
              title="Keluar"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1440px] flex-1 items-start gap-4 px-3 pb-10 pt-2 sm:gap-5 sm:px-5 lg:gap-6 lg:px-6">
        <SectionNav />

        <main className="relative min-h-[calc(100vh-140px)] min-w-0 w-full flex-1 pt-1 sm:pt-2 print:m-0 print:max-w-none print:p-0">
          {pengguna?.role === "pengawas" && (
            <div className="mb-5 flex flex-col justify-between gap-3 rounded-2xl border border-[#09A46E]/25 bg-white p-4 text-xs text-[#17211C] shadow-xs sm:flex-row sm:items-center print:hidden">
              <div className="flex items-start gap-2.5 sm:items-center">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E8F7F1] text-[#09A46E]">
                  <IconLogAudit size={16} />
                </span>
                <span>
                  <strong className="text-[#09A46E]">Mode Badan Pengawas (Read-Only Audit):</strong>{" "}
                  Anda memiliki akses untuk meninjau data kas, saldo, portofolio pinjaman, dan log audit. Hak eksekusi mutasi kas dinonaktifkan sesuai aturan pengawasan.
                </span>
              </div>
              <span className="shrink-0 self-start rounded-full bg-[#E8F7F1] px-3 py-1 font-mono text-[10px] font-bold text-[#09A46E] sm:self-center">
                AUDIT_ACTIVE
              </span>
            </div>
          )}

          <div className="w-full min-w-0">
            <Outlet />
          </div>
        </main>
      </div>

      <footer className="mt-auto border-t border-[#DCE3DE] bg-white py-6 text-center text-xs text-[#7A857F] print:hidden">
        <div className="mx-auto max-w-[1440px] space-y-1 px-4 sm:px-6">
          <p className="font-semibold text-[#526158]">
            © {new Date().getFullYear()} Berkah Bersama — Panel Eksekutif & Operasional Pengurus
          </p>
          <p className="text-[11px] text-[#7A857F]/80">
            Sistem tata kelola keuangan berpedoman pada UU Koperasi No. 25/1992 dan AD/ART Berkah Bersama.
          </p>
        </div>
      </footer>
    </div>
  );
}
