import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import SectionNav from "@/components/navigation/SectionNav";
import AdminSidebar from "@/components/navigation/AdminSidebar";
import AuthNavbar from "@/components/ui/AuthNavbar";

import { IconLogAudit } from "@/components/ui/Icons";

import { useAppDispatch, useAppSelector } from "@/store/hooks";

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
  fetchTrialBalance,
} from "@/store/slices/akuntansiSlice";

import {
  fetchShuDeductionRules,
  fetchShuDistributionRules,
  fetchShuCalculations,
  fetchShuPeriods,
  fetchShuSchemes,
} from "@/store/slices/shuSlice";

import {
  fetchCmsMedia,
  fetchCmsPages,
  fetchCmsSettings,
} from "@/store/slices/kontenSlice";

import { fetchLogAuditLogs } from "@/store/slices/logAuditSlice";

import {
  fetchPinjamanApprovalSteps,
  fetchSimpananTypes,
} from "@/store/slices/referensiSlice";

import { fetchManagedPengguna } from "@/store/slices/penggunaSlice";
import { fetchMe } from "@/store/slices/autentikasiSlice";

export default function AdminLayout() {
  const pengguna = useAppSelector(
    (state) => state.autentikasi.currentUser,
  );

  const dispatch = useAppDispatch();
  const location = useLocation();
  const sessionInitialized = useAppSelector(
  (state) => state.autentikasi.sessionInitialized,
);
const isAuthenticated = useAppSelector(
  (state) => state.autentikasi.isAuthenticated,
);
const authStatus = useAppSelector(
  (state) => state.autentikasi.status,
);
const hasRequestedMe = useRef(false);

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
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const requestedDataGroup = useRef<string | null>(null);

  // ==========================================================================
  // FETCH DATA BERDASARKAN HALAMAN AKTIF
  // ==========================================================================

  useEffect(() => {
      if (!sessionInitialized || !isAuthenticated) return;
    const path = location.pathname;
    const year = new Date().getFullYear();

    const group =
      path.includes("/keanggotaan")
        ? "members"
        : path.includes("/simpanan")
          ? "savings"
          : path.includes("/pinjaman/jenis") ||
              path.includes("/pinjaman/aturan")
            ? "loan-settings"
            : path.includes("/pinjaman")
              ? "loans"
              : path.includes("/keuangan")
                ? "finance"
                : path.includes("/persediaan/penjualan")
                  ? "stock-sales"
                  : path.includes("/persediaan/laporan")
                    ? "stock-report"
                    : path.includes("/persediaan")
                      ? "stock"
                      : path.includes("/inventaris-kantor/laporan")
                        ? "laporan-inventaris"
                        : path.includes("/inventaris-kantor")
                          ? "inventaris"
                          : path.includes("/akuntansi/neraca-saldo")
                            ? "trial-balance"
                            : path.includes("/akuntansi")
                              ? "accounting"
                              : path.includes("/laporan/phu")
                                ? "report-phu"
                                : path.includes("/laporan/neraca")
                                  ? "report-balance"
                                  : path.includes("/laporan")
                                    ? "reports"
                                    : path.includes("/shu")
                                      ? "shu"
                                      : path.includes("/konten")
                                        ? "cms"
                                        : path.includes("/audit-log")
                                          ? "audit"
                                          : path.includes("/pengguna") ||
                                              path.includes("/peran")
                                            ? "users"
                                            : path.includes("/dashboard")
                                              ? "dashboard"
                                              : null;

    if (!group || requestedDataGroup.current === group) return;

    requestedDataGroup.current = group;

    if (group === "members") {
      void dispatch(fetchAnggota());
      void dispatch(fetchSimpanan());
      void dispatch(fetchPinjaman());
    }

    else if (group === "users") {
      void dispatch(fetchManagedPengguna());
    }

    else if (group === "savings") {
      void dispatch(fetchAnggota());
      void dispatch(fetchSimpanan());
      void dispatch(fetchSimpananAccounts());
      void dispatch(fetchSimpananRules());
      void dispatch(fetchSimpananTypes());
    }

    else if (group === "loan-settings") {
      void dispatch(fetchPinjamanProducts(false));
      void dispatch(fetchPinjamanRules());
      void dispatch(fetchPinjamanApprovalSteps());
    }

    else if (group === "loans") {
      void dispatch(fetchPinjaman());
      void dispatch(fetchAnggota());
      void dispatch(fetchPinjamanProducts());
      void dispatch(fetchPinjamanRules());
    }

    else if (group === "finance") {
      void dispatch(fetchKeuanganCategories());
      void dispatch(fetchKeuanganTransaksi());
      void dispatch(fetchCashBankAccounts(false));
    }

    else if (group === "stock") {
      void dispatch(fetchPersediaanCategories());
      void dispatch(fetchPersediaanItems());
      void dispatch(fetchPersediaanPurchases());
      void dispatch(fetchPersediaanSales());
      void dispatch(fetchPersediaanMovements());
    }

    else if (group === "stock-sales") {
      void dispatch(fetchAnggota());
      void dispatch(fetchPersediaanCategories());
      void dispatch(fetchPersediaanItems());
      void dispatch(fetchPersediaanPurchases());
      void dispatch(fetchPersediaanSales());
      void dispatch(fetchPersediaanMovements());
    }

    else if (group === "inventaris") {
      void dispatch(fetchAkuntansiPeriods());
      void dispatch(ambilDataInventaris());
      void dispatch(ambilDataPenyusutanInventaris());
    }

    else if (group === "laporan-inventaris") {
      void dispatch(fetchAkuntansiPeriods());
      void dispatch(ambilDataInventaris());
      void dispatch(ambilDataPenyusutanInventaris());
      void dispatch(ambilLaporanRegisterInventaris(year));
    }

    else if (group === "accounting") {
      void dispatch(fetchAkuntansiPeriods());
      void dispatch(fetchAkuntansiAccounts());
      void dispatch(fetchGeneralJournals());
    }

    else if (group === "trial-balance") {
      void dispatch(fetchAkuntansiPeriods());
      void dispatch(fetchAkuntansiAccounts());
      void dispatch(fetchGeneralJournals());
      void dispatch(fetchTrialBalance(`${year}-12-31`));
    }

    else if (group === "report-phu" || group === "report-balance") {
      // Laporan memuat data sesuai tahun yang dipilih oleh halaman.
    }

    else if (group === "reports") {
      // Halaman ringkasan laporan memuat PHU dan neraca
      // melalui endpoint report masing-masing.
    }

    else if (group === "shu") {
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
    }

    else if (group === "stock-report") {
      void dispatch(fetchPersediaanCategories());
      void dispatch(fetchPersediaanItems());

      void dispatch(
        fetchMonthlyPersediaanRecap({
          year,
          month: new Date().getMonth() + 1,
        }),
      );
    }

    else if (group === "cms") {
      void dispatch(fetchCmsPages());
      void dispatch(fetchCmsMedia());
      void dispatch(fetchCmsSettings());
    }

    else if (group === "audit") {
      void dispatch(fetchLogAuditLogs());
    }

    else {
      void dispatch(fetchLogAuditLogs());

      if (pengguna.role === "sekretaris") {
        void dispatch(fetchAnggota());
        void dispatch(fetchCmsPages());
      }

      else {
        void dispatch(fetchKeuanganCategories());
        void dispatch(fetchKeuanganTransaksi());
        void dispatch(fetchCashBankAccounts(false));

        void dispatch(fetchAkuntansiPeriods());
        void dispatch(fetchAkuntansiAccounts());
        void dispatch(fetchGeneralJournals());

        if (
          pengguna.role === "ketua" ||
          pengguna.role === "bendahara"
        ) {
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

  // ==========================================================================
  // RENDER
  // ==========================================================================

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F2F6F4] font-sans antialiased text-[#17211C] selection:bg-[#09A46E]/15 selection:text-[#09A46E]">

      {/* SIDEBAR */}
      <AdminSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* AUTH NAVBAR */}
      <AuthNavbar
        onOpenSidebar={() => setSidebarOpen(true)}
      />

      {/* MAIN CONTENT */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 items-start gap-4 px-3 pb-10 pt-2 sm:gap-5 sm:px-5 lg:gap-6 lg:px-6">

        <SectionNav />

        <main className="relative min-h-[calc(100vh-140px)] min-w-0 w-full flex-1 pt-1 sm:pt-2 print:m-0 print:max-w-none print:p-0">

          {/* PENGAWAS READ-ONLY NOTICE */}
          {pengguna?.role === "pengawas" && (
            <div className="mb-5 flex flex-col justify-between gap-3 rounded-2xl border border-[#09A46E]/25 bg-white p-4 text-xs text-[#17211C] shadow-xs sm:flex-row sm:items-center print:hidden">

              <div className="flex items-start gap-2.5 sm:items-center">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E8F7F1] text-[#09A46E]">
                  <IconLogAudit size={16} />
                </span>

                <span>
                  <strong className="text-[#09A46E]">
                    Mode Badan Pengawas (Read-Only Audit):
                  </strong>{" "}
                  Anda memiliki akses untuk meninjau data kas, saldo,
                  portofolio pinjaman, dan log audit. Hak eksekusi
                  mutasi kas dinonaktifkan sesuai aturan pengawasan.
                </span>
              </div>

              <span className="shrink-0 self-start rounded-full bg-[#E8F7F1] px-3 py-1 font-mono text-[10px] font-bold text-[#09A46E] sm:self-center">
                AUDIT_ACTIVE
              </span>
            </div>
          )}

          {/* PAGE CONTENT */}
          <div className="w-full min-w-0">
            <Outlet />
          </div>
        </main>
      </div>

      {/* FOOTER */}
      <footer className="mt-auto border-t border-[#DCE3DE] bg-white py-6 text-center text-xs text-[#7A857F] print:hidden">
        <div className="mx-auto max-w-[1440px] space-y-1 px-4 sm:px-6">

          <p className="font-semibold text-[#526158]">
            © {new Date().getFullYear()} Berkah Bersama — Panel Eksekutif
            & Operasional Pengurus
          </p>

          <p className="text-[11px] text-[#7A857F]/80">
            Sistem tata kelola keuangan berpedoman pada UU Koperasi
            No. 25/1992 dan AD/ART Berkah Bersama.
          </p>
        </div>
      </footer>
    </div>
  );
}