
import { useNavigate } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { useAppSelector } from "@/hooks/useApp";
import { ROUTES } from "@/config/routes";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  CashFlowChart,
  AssetDonutChart,
  MemberGrowthChart,
} from "@/components/admin/AdminCharts";
import {
  IconBuilding,
  IconSavings,
  IconLoans,
  IconCash,
  IconMembers,
  IconShield,
  IconArrowRight,
  IconCheck,
} from "@/components/ui/Icons";

export default function AdminDashboardIndexPage() {
  const navigate = useNavigate();
const user = useAppSelector((state) => state.auth.currentUser);

  /*
   * Dashboard belum terhubung ke sumber data baru.
   * Nilai awal dibuat 0 dan daftar aktivitas kosong agar
   * tidak menampilkan angka transaksi yang dibuat-buat.
   */
  const overview = {
    totalAset: 0,
    totalSimpanan: 0,
    totalPiutang: 0,
    saldoKas: 0,
    pendapatanAdmin: 0,
    activeLoansCount: 0,
  };

  const totalSimpananPokok = 0;
  const totalSimpananWajib = 0;

  const pendingMembers: {
    id: string;
    fullName: string;
    memberNumber: string;
    phone: string;
    status: "PENDING_VERIFICATION" | "PAYMENT_PENDING";
  }[] = [];

  const submittedLoans: {
    id: string;
    memberName: string;
    principalAmount: number;
    tenorMonths: number;
    status: "SUBMITTED" | "UNDER_REVIEW";
  }[] = [];

  const recentLogs: {
    id: string;
    description: string;
    userName: string;
    userRole: string;
    module: string;
    timestamp: string;
  }[] = [];

  const verifiedCount = 0;
  const totalRegistered = 0;

  const formatRupiah = (value: number) =>
    `Rp${value.toLocaleString("id-ID")}`;

  return (
    <div className="animate-in space-y-8 fade-in duration-300">
      {/* 1. Welcome & Executive Status Header */}
      <div className="relative overflow-hidden rounded-3xl border border-emerald-950/40 bg-gradient-to-br from-stone-900 via-[#0B2E24] to-[#06241B] p-6 text-white shadow-xl sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-60 w-60 rounded-full bg-teal-500/10 blur-2xl" />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                Executive Dashboard
              </span>

              <span className="text-xs text-stone-300">
                {new Date().toLocaleDateString("id-ID", {
                  dateStyle: "full",
                })}
              </span>
            </div>

            <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl lg:text-4xl">
              Dashboard Eksekutif Koperasi
            </h1>

            <p className="text-xs leading-relaxed text-stone-300 sm:text-sm">
              Selamat datang,{" "}
              <strong className="text-emerald-300">
                {user?.name ?? "Pengurus Koperasi"}
              </strong>
              . Pantau likuiditas kas, portofolio pinjaman, simpanan anggota,
              dan aktivitas pengelolaan koperasi dari satu tampilan.
            </p>
          </div>

          {/* Quick Actions */}
          <div className="flex shrink-0 flex-wrap items-center gap-2.5 sm:gap-3">
            {(user?.role === "sekretaris" || user?.role === "ketua") && (
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  navigate(ROUTES.admin.keanggotaan.verifikasi)
                }
                className="flex cursor-pointer items-center gap-1.5 border-white/20 bg-white/10 text-xs font-semibold text-white backdrop-blur-md hover:bg-white/20"
              >
                <IconMembers size={14} />
                <span>Verifikasi Anggota ({pendingMembers.length})</span>
              </Button>
            )}

            {(user?.role === "bendahara" || user?.role === "ketua") && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate(ROUTES.admin.keuangan.kasBank)}
                className="flex cursor-pointer items-center gap-1.5 border-white/20 bg-white/10 text-xs font-semibold text-white backdrop-blur-md hover:bg-white/20"
              >
                <IconCash size={14} />
                <span>Buku Kas Koperasi</span>
              </Button>
            )}

            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate(ROUTES.admin.laporan.root)}
              className="flex cursor-pointer items-center gap-1.5 border-0 bg-emerald-500 text-xs font-bold text-stone-950 shadow-lg shadow-emerald-500/30 hover:bg-emerald-400"
            >
              <span>Laporan RAT</span>
              <IconArrowRight size={14} />
            </Button>
          </div>
        </div>
      </div>

      {/* 2. Primary KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
        <StatCard
          label="Total Aset Koperasi"
          value={formatRupiah(overview.totalAset)}
          subValue="Likuiditas kas + portofolio piutang"
          trend={{
            text: "Menunggu data keuangan",
            isPositive: true,
          }}
          icon={<IconBuilding size={22} />}
          variant="highlight"
        />

        <StatCard
          label="Total Simpanan Anggota"
          value={formatRupiah(overview.totalSimpanan)}
          subValue={`Pokok: ${formatRupiah(totalSimpananPokok)} • Wajib: ${formatRupiah(totalSimpananWajib)}`}
          icon={<IconSavings size={22} />}
        />

        <StatCard
          label="Total Piutang Pinjaman"
          value={formatRupiah(overview.totalPiutang)}
          subValue={`${overview.activeLoansCount} pembiayaan aktif`}
          icon={<IconLoans size={22} />}
        />

        <StatCard
          label="Saldo Kas Tunai Bersih"
          value={formatRupiah(overview.saldoKas)}
          subValue={`Pendapatan administrasi: ${formatRupiah(overview.pendapatanAdmin)}`}
          icon={<IconCash size={22} />}
        />
      </div>

      {/* 3. Visual Analytics */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Cash Flow Chart */}
        <div className="space-y-4 rounded-3xl border border-stone-200/90 bg-white p-6 shadow-sm sm:p-7 lg:col-span-2">
          <CashFlowChart />

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4 text-xs text-stone-500">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-600" />
              <span>Grafik arus kas koperasi.</span>
            </div>

            <button
              type="button"
              onClick={() =>
                navigate(ROUTES.admin.keuangan.transaksi.root)
              }
              className="flex cursor-pointer items-center gap-1 font-semibold text-emerald-800 hover:underline"
            >
              Lihat Detail Jurnal Kas
              <IconArrowRight size={12} />
            </button>
          </div>
        </div>

        {/* Asset Composition */}
        <div className="flex flex-col justify-between rounded-3xl border border-stone-200/90 bg-white p-6 shadow-sm sm:p-7">
          <AssetDonutChart
            cash={overview.saldoKas}
            loans={overview.totalPiutang}
            total={overview.totalAset}
          />

          <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-4 text-xs text-stone-500">
            <span>Komposisi aset koperasi</span>
            <span className="font-semibold text-emerald-800">
              Analisis Keuangan
            </span>
          </div>
        </div>
      </div>

      {/* 4. Member Growth & Pending Task Queues */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Member Growth */}
        <div className="space-y-4 rounded-3xl border border-stone-200/90 bg-white p-6 shadow-sm sm:p-7">
          <MemberGrowthChart />

          <div className="grid grid-cols-2 gap-3 border-t border-stone-100 pt-3 text-xs">
            <div className="rounded-xl border border-stone-200/60 bg-stone-50 p-2.5">
              <div className="text-stone-500">Anggota Aktif</div>
              <div className="mt-0.5 font-mono text-base font-bold text-stone-900">
                {verifiedCount}{" "}
                <span className="text-xs font-normal text-stone-500">
                  Orang
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-stone-200/60 bg-stone-50 p-2.5">
              <div className="text-stone-500">Total Terdaftar</div>
              <div className="mt-0.5 font-mono text-base font-bold text-stone-900">
                {totalRegistered}{" "}
                <span className="text-xs font-normal text-stone-500">
                  Akun
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Member Verification Queue */}
        <div className="flex flex-col justify-between space-y-4 rounded-3xl border border-stone-200/90 bg-white p-6 shadow-sm sm:p-7">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-stone-900">
                <IconMembers size={18} className="text-emerald-800" />
                <span>Verifikasi Calon Anggota</span>
              </h2>

              <Badge
                variant={pendingMembers.length > 0 ? "warning" : "neutral"}
                size="sm"
              >
                {pendingMembers.length} Antrean
              </Badge>
            </div>

            <p className="mb-3 text-xs text-stone-500">
              Pemeriksaan dokumen pendaftaran dan pembayaran simpanan pokok.
            </p>

            {pendingMembers.length > 0 ? (
              <div className="divide-y divide-stone-100">
                {pendingMembers.slice(0, 3).map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between gap-3 pt-2.5 first:pt-0"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-stone-900">
                        {member.fullName}
                      </div>
                      <div className="truncate font-mono text-[11px] text-stone-500">
                        {member.memberNumber} • {member.phone}
                      </div>
                    </div>

                    <Badge
                      variant={
                        member.status === "PENDING_VERIFICATION"
                          ? "warning"
                          : "info"
                      }
                      size="sm"
                      className="shrink-0 text-[10px]"
                    >
                      {member.status === "PENDING_VERIFICATION"
                        ? "Periksa Berkas"
                        : "Menunggu Setor SP"}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-stone-200 bg-stone-50 py-8 text-center text-xs text-stone-400">
                <IconCheck
                  size={20}
                  className="mx-auto mb-1 text-emerald-600"
                />
                Belum ada data antrean verifikasi
              </div>
            )}
          </div>

          <div className="border-t border-stone-100 pt-4">
            <Button
              variant="outline"
              size="sm"
              fullWidth
              onClick={() =>
                navigate(ROUTES.admin.keanggotaan.root)
              }
              className="flex cursor-pointer items-center justify-center gap-1.5 text-xs font-semibold"
            >
              <span>Buka Modul Anggota</span>
              <IconArrowRight size={13} />
            </Button>
          </div>
        </div>

        {/* Loan Approval Queue */}
        <div className="flex flex-col justify-between space-y-4 rounded-3xl border border-stone-200/90 bg-white p-6 shadow-sm sm:p-7">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-stone-900">
                <IconLoans size={18} className="text-emerald-800" />
                <span>Pengajuan Pinjaman Masuk</span>
              </h2>

              <Badge
                variant={submittedLoans.length > 0 ? "warning" : "neutral"}
                size="sm"
              >
                {submittedLoans.length} Pengajuan
              </Badge>
            </div>

            <p className="mb-3 text-xs text-stone-500">
              Tinjauan pengajuan, persetujuan, dan proses pencairan pinjaman.
            </p>

            {submittedLoans.length > 0 ? (
              <div className="divide-y divide-stone-100">
                {submittedLoans.slice(0, 3).map((loan) => (
                  <div
                    key={loan.id}
                    className="flex items-center justify-between gap-3 pt-2.5 first:pt-0"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-stone-900">
                        {loan.memberName}
                      </div>
                      <div className="font-mono text-[11px] text-stone-500">
                        {formatRupiah(loan.principalAmount)} •{" "}
                        {loan.tenorMonths} Bln
                      </div>
                    </div>

                    <Badge
                      variant="warning"
                      size="sm"
                      className="shrink-0 text-[10px]"
                    >
                      {loan.status === "SUBMITTED"
                        ? "Butuh Review"
                        : "Dalam Tinjauan"}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-stone-200 bg-stone-50 py-8 text-center text-xs text-stone-400">
                <IconCheck
                  size={20}
                  className="mx-auto mb-1 text-emerald-600"
                />
                Belum ada data pengajuan pinjaman
              </div>
            )}
          </div>

          <div className="border-t border-stone-100 pt-4">
            <Button
              variant="outline"
              size="sm"
              fullWidth
              onClick={() => navigate(ROUTES.admin.pinjaman.root)}
              className="flex cursor-pointer items-center justify-center gap-1.5 text-xs font-semibold"
            >
              <span>Buka Modul Pinjaman</span>
              <IconArrowRight size={13} />
            </Button>
          </div>
        </div>
      </div>

      {/* 5. Audit Trail */}
      <div className="space-y-4 rounded-3xl border border-stone-200/90 bg-white p-6 shadow-sm sm:p-7">
        <div className="flex flex-col justify-between gap-2 pb-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-stone-900">
              <IconShield size={18} className="text-emerald-800" />
              <span>Log Audit Transparansi Terkini</span>
            </h2>

            <p className="text-xs text-stone-500">
              Riwayat aktivitas pengelolaan koperasi.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate(ROUTES.admin.auditLog)}
            className="flex cursor-pointer items-center gap-1 self-start text-xs font-bold text-emerald-800 hover:text-emerald-950 sm:self-auto"
          >
            <span>Buka Seluruh Audit Trail</span>
            <IconArrowRight size={13} />
          </button>
        </div>

        <div className="divide-y divide-stone-100">
          {recentLogs.length > 0 ? (
            recentLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-col justify-between gap-2 py-3 text-xs sm:flex-row sm:items-center"
              >
                <div className="space-y-0.5">
                  <div className="font-semibold text-stone-900">
                    {log.description}
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-stone-500">
                    <span>
                      Oleh:{" "}
                      <strong className="text-stone-700">
                        {log.userName}
                      </strong>{" "}
                      ({log.userRole})
                    </span>
                    <span>•</span>
                    <span>
                      Modul:{" "}
                      <span className="font-mono font-medium text-emerald-800">
                        {log.module}
                      </span>
                    </span>
                  </div>
                </div>

                <div className="shrink-0 font-mono text-[11px] text-stone-400">
                  {log.timestamp}
                </div>
              </div>
            ))
          ) : (
            <div className="py-8 text-center text-xs text-stone-400">
              Belum ada data aktivitas audit.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
