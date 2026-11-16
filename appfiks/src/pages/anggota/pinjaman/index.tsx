import { useState, type FormEvent } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { applyForPinjaman, payPinjamanInstallment } from "@/store/slices/pinjamanSlice";
import { fetchCashTransaksi, fetchKeuanganOverview } from "@/store/slices/keuanganSlice";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import {
  IconPinjaman,
  IconShield,
  IconClock,
  IconCheck,
  IconPlus,
  IconCalendar,
} from "@/components/ui/Icons";
import { COOPERATIVE_RULES } from "@/config/constants/rules";
import {
  calculateMonthlyInstallment,
  calculateTotalAdminFees,
} from "@/services/loanCalculator";
import { useNotice } from "@/hooks/useNotice";
import { useLoading } from "@/context/LoadingContext";
import { MemberLoanSkeleton } from "@/components/ui/Skeleton";
import NoAnggotaProfile from "@/components/common/NoMemberProfile";

export default function AnggotaPinjamanIndexPage() {
  const dispatch = useAppDispatch();
  const { withActionLoading } = useLoading();
  const currentPengguna = useAppSelector((state) => state.autentikasi.currentUser);
  const pinjamanLoading = useAppSelector((state) => state.pinjaman.loadingAll);
  const anggota = useAppSelector((state) => state.anggota.allItems);
  const myPinjaman = useAppSelector((state) => state.pinjaman.myItems);
  const allPinjaman = useAppSelector((state) => state.pinjaman.allItems);
  const pinjaman = myPinjaman.length > 0 ? myPinjaman : allPinjaman;

  const anggotaProfile = anggota.find(
    (m) =>
      m.userId === currentPengguna.id ||
      m.id === currentPengguna.memberId,
  );

  const anggotaId = anggotaProfile?.id ?? currentPengguna.memberId ?? "";

  const anggotaPinjaman = pinjaman.filter(
    (l) => l.memberId === anggotaId,
  );

  const activePinjaman = anggotaPinjaman.find(
    (l) => l.status === "ACTIVE" || l.status === "EXTENDED",
  );

  const completedPinjaman = anggotaPinjaman.filter(
    (l) =>
      l.status === "PAID_OFF" ||
      l.status === "REJECTED",
  );

  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [amount, setAmount] = useState<number>(5_000_000);
  const [tenor, setTenor] = useState<number>(6);
  const [purpose, setPurpose] = useState<string>("");
  const [installmentFilter, setInstallmentFilter] = useState<
    "ALL" | "UNPAID" | "PAID"
  >("ALL");
  const [notice, notify] = useNotice();

  const simpananList = useAppSelector((state) => state.simpanan.allItems);
  const totalSpFromSimpanan = simpananList
    .filter(
      (s) =>
        (String(s.memberId) === String(anggotaId) ||
          String(s.memberId) === String(currentPengguna.memberId)) &&
        s.type === "POKOK"
    )
    .reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);

  const totalSimpananPokok =
    currentPengguna.anggota?.total_simpanan_pokok ?? totalSpFromSimpanan ?? 0;

  const memberLevel =
    currentPengguna.anggota?.level_akses ??
    (totalSimpananPokok >= 1_000_000
      ? 3
      : totalSimpananPokok >= 500_000
      ? 2
      : totalSimpananPokok >= 100_000
      ? 1
      : 0);

  const isLoanLocked = memberLevel < 2; // Level 2 (SP >= Rp 500.000) opens loan application

  if (!anggotaId) return <NoAnggotaProfile />;

  const estMonthly = calculateMonthlyInstallment(amount, tenor);
  const estAdminFees = calculateTotalAdminFees(tenor);

  const numPeriods = Math.ceil(
    tenor / COOPERATIVE_RULES.LOAN_PERIOD_MONTHS,
  );

  const handleApply = async (e: FormEvent) => {
    e.preventDefault();

    if (isLoanLocked) {
      notify(
        "Pengajuan pinjaman memerlukan Simpanan Pokok minimal Rp 500.000 (Level 2).",
        "error"
      );
      return;
    }

    if (!purpose.trim()) return;
    if (!anggotaId) {
      notify("Profil anggota belum terhubung ke akun yang sedang login.", "error");
      return;
    }

    try {
      await withActionLoading(
        async () => {
          await dispatch(
            applyForPinjaman({
              principalAmount: amount,
              tenorMonths: tenor,
              purpose,
              memberId: String(anggotaId),
            }),
          ).unwrap();
          setIsApplyModalOpen(false);
          setPurpose("");
          return true;
        },
        {
          title: "Mengajukan Pinjaman",
          description: "Menyimpan data permohonan pinjaman dan menjadwalkan verifikasi...",
          icon: "cash",
          successMessage: "Pengajuan pinjaman berhasil dikirim! Menunggu persetujuan pengurus.",
        }
      );
      notify("Pengajuan pinjaman berhasil dikirim.");
    } catch (error: unknown) {
      notify(
        error instanceof Error ? error.message : "Pengajuan pinjaman gagal dikirim.",
        "error",
      );
    }
  };

  const handlePayInstallment = async (pinjamanId: string, installmentId: string) => {
    try {
      await withActionLoading(
        async () => {
          await dispatch(
            payPinjamanInstallment({
              loanId: pinjamanId,
              installmentId,
              date: new Date().toISOString().slice(0, 10),
              method: "TUNAI",
            }),
          ).unwrap();
          void dispatch(fetchCashTransaksi());
          void dispatch(fetchKeuanganOverview());
          return true;
        },
        {
          title: "Membayar Angsuran Pinjaman",
          description: "Membukukan pelunasan angsuran dan memperbarui sisa pokok pinjaman...",
          icon: "money",
          successMessage: "Pembayaran angsuran berhasil dicatat!",
        }
      );
      notify("Pembayaran angsuran berhasil dicatat.");
    } catch (error: unknown) {
      notify(
        error instanceof Error ? error.message : "Pembayaran angsuran gagal diproses.",
        "error",
      );
    }
  };

  const filteredInstallments =
    activePinjaman?.installments.filter((ins) => {
      if (installmentFilter === "UNPAID") {
        return ins.status !== "PAID";
      }

      if (installmentFilter === "PAID") {
        return ins.status === "PAID";
      }

      return true;
    }) || [];

  if (pinjamanLoading && (!pinjaman || pinjaman.length === 0)) {
    return <MemberLoanSkeleton />;
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      {notice}
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 sm:p-7 rounded-2xl border border-[#DCE3DE] shadow-xs">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#17211C] tracking-tight">
            Fasilitas Pinjaman Anggota
          </h1>

          <p className="text-xs sm:text-sm text-[#526158] mt-0.5">
            Dukungan pembiayaan modal produktif dengan prinsip
            transparansi penuh dan tanpa denda bunga majemuk.
          </p>
        </div>

        <Button
          variant={isLoanLocked ? "secondary" : "primary"}
          size="sm"
          onClick={() => {
            if (isLoanLocked) {
              notify(
                `Fasilitas pinjaman terkunci (Level ${memberLevel}). Pengajuan pinjaman memerlukan akumulasi Simpanan Pokok minimal Rp 500.000 (Level 2). Akumulasi Anda: Rp ${totalSimpananPokok.toLocaleString("id-ID")}.`,
                "error"
              );
              return;
            }
            setIsApplyModalOpen(true);
          }}
          disabled={!!activePinjaman}
          className={`flex items-center justify-center gap-1.5 w-full sm:w-auto ${isLoanLocked ? "opacity-80" : ""}`}
        >
          {isLoanLocked ? <IconShield size={16} /> : <IconPlus size={16} />}
          {activePinjaman
            ? "Pinjaman Masih Berjalan"
            : isLoanLocked
            ? "Pinjaman Terkunci (Perlu Level 2)"
            : "Ajukan Pinjaman Baru"}
        </Button>
      </div>

      {/* Lock Notice Banner if Level < 2 */}
      {isLoanLocked && (
        <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xs">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-200 text-amber-800 flex items-center justify-center shrink-0">
              <IconShield size={20} />
            </div>
            <div>
              <h4 className="font-bold text-sm text-amber-900 flex items-center gap-2">
                Fasilitas Pengajuan Pinjaman Terkunci (Status: Level {memberLevel})
              </h4>
              <p className="text-xs text-amber-800/90 mt-1 leading-relaxed max-w-3xl">
                Sesuai aturan operasional koperasi, pengajuan pinjaman hanya dapat diakses oleh anggota dengan akumulasi Simpanan Pokok minimal <strong>Rp 500.000 (Level 2)</strong>. Akumulasi Simpanan Pokok Anda saat ini: <strong>Rp {totalSimpananPokok.toLocaleString("id-ID")}</strong>. Silakan lakukan setoran Simpanan Pokok untuk membuka fasilitas pinjaman ini.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              window.location.href = "/anggota/simpanan";
            }}
            className="shrink-0 w-full sm:w-auto border-amber-300 text-amber-900 hover:bg-amber-100"
          >
            Top Up Simpanan Pokok
          </Button>
        </div>
      )}

      {/* Reassurance Banner: Zero Penalty Rule */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[#078559] text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-800/80 text-emerald-200 flex items-center justify-center shrink-0">
            <IconShield size={22} />
          </div>

          <div>
            <h3 className="font-bold text-sm sm:text-base text-emerald-100 flex items-center gap-2">
              Prinsip Gotong Royong: Bebas Denda Keterlambatan
            </h3>

            <p className="text-xs text-emerald-200/90 leading-relaxed mt-1 max-w-3xl">
              Koperasi kami{" "}
              <strong>
                tidak pernah membebani anggota dengan bunga majemuk
                atau denda penalti
              </strong>
              . Pinjaman dikelola dalam siklus{" "}
              <strong>periode 3 bulan</strong> dengan biaya administrasi
              terjangkau <strong>Rp30.000 per periode</strong>. Jika
              pinjaman belum selesai, masa pembayaran cukup diperpanjang
              ke periode berikutnya secara transparan.
            </p>
          </div>
        </div>
      </div>

      {/* Active Loan Details */}
      {activePinjaman ? (
        <div className="space-y-6">
          {/* KPI Pinjaman Aktif */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Sisa Pokok Pinjaman"
              value={`Rp${activePinjaman.remainingBalance.toLocaleString("id-ID")}`}
              subValue={`Dari total pokok Rp${activePinjaman.principalAmount.toLocaleString("id-ID")}`}
              variant="highlight"
              icon={<IconPinjaman size={20} />}
            />

            <StatCard
              label="Angsuran Bulanan"
              value={`Rp${activePinjaman.monthlyInstallment.toLocaleString("id-ID")}`}
              subValue="Dihitung proporsional murni"
              icon={<IconCalendar size={20} />}
            />

            <StatCard
              label="Status Periode"
              value={
                activePinjaman.status === "EXTENDED"
                  ? "Perpanjangan"
                  : "Periode Normal"
              }
              subValue={`Periode ke-${activePinjaman.periods.length} (Biaya: Rp30.000)`}
              icon={<IconClock size={20} />}
            />

            <StatCard
              label="Total Telah Dibayar"
              value={`Rp${activePinjaman.paidBalance.toLocaleString("id-ID")}`}
              subValue={`${Math.round(
                (activePinjaman.paidBalance /
                  activePinjaman.principalAmount) *
                  100,
              )}% lunas`}
              icon={<IconCheck size={20} />}
            />
          </div>

          {/* Timeline Periode 3 Bulanan */}
          <div className="bg-white rounded-2xl p-6 border border-[#DCE3DE] shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-bold text-[#17211C]">
                  Perjalanan Siklus Periode Pinjaman (
                  {activePinjaman.loanNumber})
                </h2>

                <p className="text-xs text-[#526158]">
                  Setiap periode mencakup durasi 3 bulan dengan biaya
                  administrasi Rp30.000.
                </p>
              </div>

              <Badge
                variant={
                  activePinjaman.status === "EXTENDED"
                    ? "warning"
                    : "success"
                }
              >
                {activePinjaman.status === "EXTENDED"
                  ? "Periode Diperpanjang"
                  : "Periode Aktif"}
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {activePinjaman.periods.map((p) => {
                const isCurrent = p.status === "ACTIVE";
                const isExtended = p.status === "EXTENDED";

                return (
                  <div
                    key={p.id}
                    className={`rounded-xl p-4 border transition-all ${
                      isCurrent
                        ? "border-[#09A46E] bg-emerald-50/40 shadow-xs ring-1 ring-[#09A46E]/20"
                        : isExtended
                          ? "border-amber-300 bg-amber-50/40"
                          : "border-[#DCE3DE] bg-[#F8FAF7]"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold text-xs uppercase tracking-wider text-[#17211C]">
                        Periode {p.periodNumber}
                      </span>

                      <Badge
                        variant={
                          isCurrent
                            ? "success"
                            : isExtended
                              ? "warning"
                              : "neutral"
                        }
                        size="sm"
                      >
                        {p.status === "ACTIVE"
                          ? "Sedang Berjalan"
                          : p.status === "EXTENDED"
                            ? "Diperpanjang"
                            : "Selesai"}
                      </Badge>
                    </div>

                    <div className="text-xs text-[#526158] space-y-1">
                      <div>
                        Mulai: <strong>{p.startDate}</strong>
                      </div>

                      <div>
                        Selesai: <strong>{p.endDate}</strong>
                      </div>

                      <div className="pt-2 border-t border-inherit/20 text-[#09A46E] font-semibold flex justify-between font-mono tabular-nums">
                        <span>Biaya Administrasi:</span>

                        <span>
                          Rp{p.adminFee.toLocaleString("id-ID")}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Tabel Jadwal Angsuran & Aksi Bayar */}
          <div className="bg-white rounded-2xl p-6 border border-[#DCE3DE] shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <h2 className="text-base font-bold text-[#17211C]">
                Jadwal Angsuran Bulanan
              </h2>

              <div className="flex items-center gap-1 bg-[#F8FAF7] p-1 rounded-xl border border-[#DCE3DE] text-xs">
                <button
                  type="button"
                  onClick={() => setInstallmentFilter("ALL")}
                  className={`flex-1 sm:flex-none px-3 py-1 rounded-lg font-medium cursor-pointer transition-colors ${
                    installmentFilter === "ALL"
                      ? "bg-white text-[#17211C] font-semibold shadow-xs"
                      : "text-[#526158] hover:text-[#17211C]"
                  }`}
                >
                  Semua ({activePinjaman.installments.length})
                </button>

                <button
                  type="button"
                  onClick={() => setInstallmentFilter("UNPAID")}
                  className={`flex-1 sm:flex-none px-3 py-1 rounded-lg font-medium cursor-pointer transition-colors ${
                    installmentFilter === "UNPAID"
                      ? "bg-white text-[#17211C] font-semibold shadow-xs"
                      : "text-[#526158] hover:text-[#17211C]"
                  }`}
                >
                  Belum Lunas
                </button>

                <button
                  type="button"
                  onClick={() => setInstallmentFilter("PAID")}
                  className={`flex-1 sm:flex-none px-3 py-1 rounded-lg font-medium cursor-pointer transition-colors ${
                    installmentFilter === "PAID"
                      ? "bg-white text-[#17211C] font-semibold shadow-xs"
                      : "text-[#526158] hover:text-[#17211C]"
                  }`}
                >
                  Lunas
                </button>
              </div>
            </div>

            {/* Desktop Table View */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#DCE3DE] text-xs text-[#7A857F] uppercase tracking-wider">
                    <th className="py-2.5 font-medium">Bulan Ke</th>
                    <th className="py-2.5 font-medium">Periode</th>
                    <th className="py-2.5 font-medium">Jatuh Tempo</th>
                    <th className="py-2.5 font-medium">
                      Nominal Angsuran
                    </th>
                    <th className="py-2.5 font-medium">Status</th>
                    <th className="py-2.5 font-medium text-right">
                      Aksi
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F0F3EF]">
                  {filteredInstallments.map((ins) => {
                    const isPaid = ins.status === "PAID";

                    return (
                      <tr
                        key={ins.id}
                        className="hover:bg-[#F8FAF7] transition-colors"
                      >
                        <td className="py-3 font-semibold text-[#17211C]">
                          Bulan ke-{ins.monthNumber}
                        </td>

                        <td className="py-3 text-xs text-[#526158]">
                          Periode {ins.periodNumber}
                        </td>

                        <td className="py-3 text-xs text-[#526158]">
                          {ins.dueDate}
                        </td>

                        <td className="py-3 font-semibold font-mono text-[#17211C] tabular-nums">
                          Rp{ins.amount.toLocaleString("id-ID")}
                        </td>

                        <td className="py-3">
                          <Badge
                            variant={
                              isPaid
                                ? "success"
                                : ins.status === "DUE"
                                  ? "warning"
                                  : "neutral"
                            }
                            size="sm"
                          >
                            {isPaid
                              ? "Lunas"
                              : ins.status === "DUE"
                                ? "Jatuh Tempo"
                                : "Menunggu"}
                          </Badge>
                        </td>

                        <td className="py-3 text-right">
                          {!isPaid ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                void handlePayInstallment(activePinjaman.id, ins.id)
                              }
                            >
                              Bayar Angsuran
                            </Button>
                          ) : (
                            <span className="text-xs text-emerald-700 font-semibold inline-flex items-center gap-1">
                              <IconCheck size={14} />
                              Selesai
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List View */}
            <div className="sm:hidden space-y-3">
              {filteredInstallments.map((ins) => {
                const isPaid = ins.status === "PAID";

                return (
                  <div
                    key={ins.id}
                    className="p-4 rounded-xl border border-[#DCE3DE] bg-[#F8FAF7]/80 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-bold text-sm text-[#17211C]">
                          Bulan ke-{ins.monthNumber}
                        </span>

                        <span className="text-xs text-[#7A857F] ml-2">
                          (Periode {ins.periodNumber})
                        </span>
                      </div>

                      <Badge
                        variant={
                          isPaid
                            ? "success"
                            : ins.status === "DUE"
                              ? "warning"
                              : "neutral"
                        }
                        size="sm"
                      >
                        {isPaid
                          ? "Lunas"
                          : ins.status === "DUE"
                            ? "Jatuh Tempo"
                            : "Menunggu"}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1 border-t border-[#DCE3DE]/60">
                      <span className="text-[#526158]">
                        Jatuh Tempo: {ins.dueDate}
                      </span>

                      <span className="font-mono font-bold text-sm text-[#17211C]">
                        Rp{ins.amount.toLocaleString("id-ID")}
                      </span>
                    </div>

                    {!isPaid ? (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() =>
                          void handlePayInstallment(activePinjaman.id, ins.id)
                        }
                        className="w-full justify-center mt-1"
                      >
                        Bayar Angsuran Sekarang
                      </Button>
                    ) : (
                      <div className="text-center text-xs text-emerald-700 font-semibold py-1 bg-emerald-50 rounded-lg border border-emerald-200 flex items-center justify-center gap-1">
                        <IconCheck size={14} />
                        Angsuran Telah Lunas
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* Empty State */
        <div className="bg-white rounded-2xl p-8 sm:p-12 text-center border border-[#DCE3DE] shadow-xs max-w-2xl mx-auto space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-[#09A46E] flex items-center justify-center mx-auto shadow-2xs">
            <IconPinjaman size={32} />
          </div>

          <div>
            <h3 className="text-lg font-bold text-[#17211C]">
              Anda Belum Memiliki Pinjaman Aktif
            </h3>

            <p className="text-xs sm:text-sm text-[#526158] mt-1 max-w-md mx-auto leading-relaxed">
              Manfaatkan fasilitas pinjaman modal kerja koperasi dengan
              biaya administrasi terjangkau Rp30.000 per 3 bulan dan
              tanpa denda keterlambatan.
            </p>
          </div>

          <Button
            variant="primary"
            onClick={() => setIsApplyModalOpen(true)}
            className="flex items-center gap-1.5 mx-auto"
          >
            <IconPlus size={16} />
            Ajukan Pinjaman Sekarang
          </Button>
        </div>
      )}

      {/* Riwayat Pinjaman Terdahulu */}
      {completedPinjaman.length > 0 && (
        <div className="bg-white rounded-2xl p-6 border border-[#DCE3DE] shadow-xs space-y-4">
          <h2 className="text-base font-bold text-[#17211C]">
            Riwayat Pinjaman Terdahulu
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#DCE3DE] text-xs text-[#7A857F] uppercase tracking-wider">
                  <th className="py-2.5 font-medium">No. Pinjaman</th>
                  <th className="py-2.5 font-medium">Keperluan</th>
                  <th className="py-2.5 font-medium">Pokok</th>
                  <th className="py-2.5 font-medium">Tenor</th>
                  <th className="py-2.5 font-medium">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#F0F3EF]">
                {completedPinjaman.map((l) => (
                  <tr
                    key={l.id}
                    className="hover:bg-[#F8FAF7] transition-colors"
                  >
                    <td className="py-3 font-mono text-xs text-[#09A46E] font-semibold">
                      {l.loanNumber}
                    </td>

                    <td className="py-3 text-xs text-[#17211C]">
                      {l.purpose}
                    </td>

                    <td className="py-3 text-xs font-semibold font-mono tabular-nums">
                      Rp{l.principalAmount.toLocaleString("id-ID")}
                    </td>

                    <td className="py-3 text-xs text-[#526158]">
                      {l.tenorMonths} Bulan
                    </td>

                    <td className="py-3">
                      <Badge
                        variant={
                          l.status === "PAID_OFF"
                            ? "success"
                            : "neutral"
                        }
                        size="sm"
                      >
                        {l.status === "PAID_OFF"
                          ? "Lunas Selesai"
                          : "Ditolak"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Form Pengajuan Pinjaman */}
      <Modal
        isOpen={isApplyModalOpen}
        onClose={() => setIsApplyModalOpen(false)}
        title="Form Pengajuan Pinjaman Modal Koperasi"
        subtitle="Simulasi cicilan dihitung otomatis secara transparan"
        maxWidth="lg"
      >
        <form onSubmit={handleApply} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold text-[#17211C] mb-1">
              Nominal Pinjaman yang Diajukan (Rupiah):
            </label>

            <div className="relative">
              <span className="absolute left-3 top-2.5 text-sm font-bold text-[#7A857F]">
                Rp
              </span>

              <input
                type="number"
                min={COOPERATIVE_RULES.MIN_LOAN_AMOUNT}
                max={COOPERATIVE_RULES.MAX_LOAN_AMOUNT}
                step={500_000}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-[#DCE3DE] focus:border-[#09A46E] focus:outline-none font-bold font-mono tabular-nums"
                required
              />
            </div>

            <p className="text-[11px] text-[#7A857F] mt-1">
              Batas pinjaman: Rp
              {COOPERATIVE_RULES.MIN_LOAN_AMOUNT.toLocaleString("id-ID")}{" "}
              s/d Rp
              {COOPERATIVE_RULES.MAX_LOAN_AMOUNT.toLocaleString("id-ID")}.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#17211C] mb-1">
              Pilihan Jangka Waktu (Tenor):
            </label>

            <div className="grid grid-cols-4 gap-2">
              {[3, 6, 9, 12].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTenor(t)}
                  className={`py-2 px-3 rounded-xl text-xs font-medium border cursor-pointer transition-all ${
                    tenor === t
                      ? "border-[#09A46E] bg-emerald-50 text-[#09A46E] font-bold shadow-xs"
                      : "border-[#DCE3DE] text-[#526158] hover:bg-stone-50"
                  }`}
                >
                  {t} Bulan
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#17211C] mb-1">
              Keperluan / Rencana Usaha:
            </label>

            <textarea
              rows={2}
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="Contoh: Pembelian etalase baru dan bahan baku kedai makanan..."
              className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-[#DCE3DE] focus:border-[#09A46E] focus:outline-none resize-none"
              required
            />
          </div>

          {/* Kalkulasi Ringkasan */}
          <div className="p-4 rounded-xl bg-[#F8FAF7] border border-[#DCE3DE] space-y-2 text-xs">
            <div className="font-bold text-[#17211C] mb-1 border-b border-[#DCE3DE] pb-1.5 flex items-center justify-between">
              <span>Ringkasan Simulasi Pembayaran</span>

              <span className="text-[10px] text-emerald-800 font-normal">
                Bebas Bunga Majemuk
              </span>
            </div>

            <div className="flex justify-between text-[#526158]">
              <span>Angsuran Pokok per Bulan:</span>

              <span className="font-semibold font-mono tabular-nums text-[#17211C]">
                Rp{estMonthly.toLocaleString("id-ID")}
              </span>
            </div>

            <div className="flex justify-between text-[#526158]">
              <span>Jumlah Siklus Periode (3 bulanan):</span>
              <span>{numPeriods} Periode</span>
            </div>

            <div className="flex justify-between text-[#526158]">
              <span>
                Total Biaya Administrasi ({numPeriods} x Rp30.000):
              </span>

              <span className="font-mono tabular-nums">
                Rp{estAdminFees.toLocaleString("id-ID")}
              </span>
            </div>

            <div className="border-t border-[#DCE3DE] pt-2 flex justify-between font-bold text-sm text-[#17211C]">
              <span>Total Estimasi Pengembalian:</span>

              <span className="text-[#09A46E] font-mono tabular-nums">
                Rp{(amount + estAdminFees).toLocaleString("id-ID")}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsApplyModalOpen(false)}
            >
              Batal
            </Button>

            <Button
              variant="primary"
              size="sm"
              type="submit"
            >
              Kirim Pengajuan
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}