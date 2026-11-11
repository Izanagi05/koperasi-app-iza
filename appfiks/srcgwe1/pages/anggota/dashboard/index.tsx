
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { createSimpananTransaksi } from "@/store/slices/simpananSlice";
import { fetchCashTransaksi, fetchKeuanganOverview } from "@/store/slices/keuanganSlice";
import { ROUTES } from "@/config/routes";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  IconSimpanan,
  IconPinjaman,
  IconCalendar,
  IconCheck,
  IconClock,
  IconAlertCircle,
  IconArrowRight,
  IconPlus,
} from "@/components/ui/Icons";
import {
  COOPERATIVE_RULES,
  COOPERATIVE_INFO,
} from "@/config/constants/rules";
import NoAnggotaProfile from "@/components/common/NoMemberProfile";
import { useNotice } from "@/hooks/useNotice";

export default function Dashboard() {
  const navigate = useNavigate();

  const dispatch = useAppDispatch();

  // Data pengguna dan profil anggota dari Redux Auth Slice
  const currentUser = useAppSelector(
    (state) => state.autentikasi.currentUser,
  );

  // Data operasional dari Redux Slice
  const myPinjaman = useAppSelector((state) => state.pinjaman.myItems);
  const allPinjaman = useAppSelector((state) => state.pinjaman.allItems);
  const pinjaman = myPinjaman.length > 0 ? myPinjaman : allPinjaman;
  const simpanan = useAppSelector((state) => state.simpanan.allItems);

  const getAnggotaSimpananSummary = (mId: string | number) => {
    const entries = simpanan.filter((item) => String(item.memberId) === String(mId));
    const pokok = entries
      .filter((item) => item.type === "POKOK")
      .reduce((sum, item) => sum + item.amount, 0);
    const wajib = entries
      .filter((item) => item.type === "WAJIB")
      .reduce((sum, item) => sum + item.amount, 0);
    return { pokok, wajib, total: pokok + wajib };
  };

  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [depositMonths, setDepositMonths] = useState(1);
  const [notice, notify] = useNotice();

  // Profil anggota langsung dari Auth Slice
  const anggotaProfile = currentUser.anggota;

  const anggotaStatus =
    anggotaProfile?.status_keanggotaan?.toUpperCase();

  const isCalon =
    currentUser.role === "calon_anggota" ||
    anggotaStatus === "PENDING_VERIFICATION" ||
    anggotaStatus === "PAYMENT_PENDING";

  const navigateToTab = (
    tab: "savings" | "loans" | "transactions",
  ) => {
    const routes = {
      savings: ROUTES.anggota.simpanan.root,
      loans: ROUTES.anggota.pinjaman.root,
      transactions: ROUTES.anggota.riwayatTransaksi,
    };

    navigate(routes[tab]);
  };

  // --- CALON ANGGOTA VIEW ---
  if (isCalon) {
    const isStep2 =
      anggotaStatus === "PENDING_VERIFICATION";

    const isStep3 =
      anggotaStatus === "PAYMENT_PENDING";

    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        {notice}

        {/* Welcome Banner */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#DCE3DE] shadow-xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="warning">
                  Tahap Verifikasi Pendaftaran
                </Badge>

                <span className="text-xs text-[#7A857F] font-mono">
                  ID: {anggotaProfile?.nomor_anggota || "CALON-NEW"}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#17211C] tracking-tight">
                Selamat Datang, {currentUser.name}!
              </h1>

              <p className="text-xs sm:text-sm text-[#526158] mt-1.5 leading-relaxed max-w-2xl">
                Data pendaftaran online Anda telah tersimpan di sistem
                koperasi. Ikuti alur 4 tahap di bawah ini untuk
                mengaktifkan keanggotaan penuh Anda.
              </p>
            </div>
          </div>
        </div>

        {/* 4-Step Verification Timeline */}
        <div className="bg-white rounded-2xl p-6 border border-[#DCE3DE] shadow-xs">
          <h2 className="text-base font-bold text-[#17211C] mb-6 flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#0B6B4F]" />
            Alur Aktivasi Keanggotaan Koperasi
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Step 1 */}
            <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/60 shadow-2xs">
              <div className="flex items-center gap-2 mb-2 text-emerald-800 font-bold text-xs uppercase tracking-wider">
                <span className="w-5 h-5 rounded-full bg-[#0B6B4F] text-white flex items-center justify-center text-[10px]">
                  <IconCheck size={12} />
                </span>
                Tahap 01
              </div>

              <div className="font-bold text-sm text-[#17211C]">
                Daftar Online
              </div>

              <div className="text-xs text-emerald-800/90 mt-1 leading-relaxed">
                Biodata dan akun telah berhasil dikirim ke sekretariat.
              </div>
            </div>

            {/* Step 2 */}
            <div
              className={`p-4 rounded-xl border transition-all ${
                isStep2
                  ? "border-amber-300 bg-amber-50/70 shadow-xs ring-2 ring-amber-300/40"
                  : "border-emerald-200 bg-emerald-50/60"
              }`}
            >
              <div
                className={`flex items-center gap-2 mb-2 font-bold text-xs uppercase tracking-wider ${
                  isStep2 ? "text-amber-800" : "text-emerald-800"
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] text-white ${
                    isStep2 ? "bg-amber-600" : "bg-[#0B6B4F]"
                  }`}
                >
                  {isStep2 ? (
                    <IconClock size={12} />
                  ) : (
                    <IconCheck size={12} />
                  )}
                </span>

                Tahap 02
              </div>

              <div className="font-bold text-sm text-[#17211C]">
                Verifikasi Fisik
              </div>

              <div className="text-xs text-[#526158] mt-1 leading-relaxed">
                {isStep2
                  ? "Datang ke kantor koperasi membawa KTP dan KK asli untuk validasi sekretaris."
                  : "Dokumen fisik e-KTP & KK telah diverifikasi sekretaris."}
              </div>
            </div>

            {/* Step 3 */}
            <div
              className={`p-4 rounded-xl border transition-all ${
                isStep3
                  ? "border-amber-300 bg-amber-50/70 shadow-xs ring-2 ring-amber-300/40"
                  : anggotaProfile?.simpananPokokPaid
                    ? "border-emerald-200 bg-emerald-50/60"
                    : "border-[#DCE3DE] bg-[#F8FAF7]"
              }`}
            >
              <div
                className={`flex items-center gap-2 mb-2 font-bold text-xs uppercase tracking-wider ${
                  isStep3
                    ? "text-amber-800"
                    : anggotaProfile?.simpananPokokPaid
                      ? "text-emerald-800"
                      : "text-[#7A857F]"
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${
                    anggotaProfile?.simpananPokokPaid
                      ? "bg-[#0B6B4F] text-white"
                      : isStep3
                        ? "bg-amber-600 text-white"
                        : "bg-[#DCE3DE] text-[#7A857F]"
                  }`}
                >
                  {anggotaProfile?.simpananPokokPaid ? (
                    <IconCheck size={12} />
                  ) : (
                    "03"
                  )}
                </span>

                Tahap 03
              </div>

              <div className="font-bold text-sm text-[#17211C]">
                Simpanan Pokok
              </div>

              <div className="text-xs text-[#526158] mt-1 leading-relaxed">
                Setoran Rp1.000.000 (satu kali) dicatat oleh Bendahara.
              </div>
            </div>

            {/* Step 4 */}
            <div className="p-4 rounded-xl border border-[#DCE3DE] bg-[#F8FAF7]">
              <div className="flex items-center gap-2 mb-2 font-bold text-xs uppercase tracking-wider text-[#7A857F]">
                <span className="w-5 h-5 rounded-full bg-[#DCE3DE] text-[#7A857F] flex items-center justify-center text-[10px]">
                  04
                </span>
                Tahap 04
              </div>

              <div className="font-bold text-sm text-[#17211C]">
                Akun Aktif Penuh
              </div>

              <div className="text-xs text-[#526158] mt-1 leading-relaxed">
                Dapatkan nomor anggota resmi dan akses penuh pinjaman koperasi.
              </div>
            </div>
          </div>
        </div>

        {/* Petunjuk Kantor Sekretariat */}
        <div className="bg-white rounded-2xl p-6 border border-[#DCE3DE] shadow-xs space-y-3">
          <h3 className="font-bold text-sm text-[#17211C] flex items-center gap-2">
            <IconAlertCircle className="text-[#0B6B4F]" size={18} />
            Persyaratan yang Wajib Dibawa ke Kantor Koperasi
          </h3>

          <p className="text-xs text-[#526158]">
            Silakan berkunjung pada jam operasional kerja (
            {COOPERATIVE_INFO.OFFICE_HOURS}) di alamat{" "}
            <strong>{COOPERATIVE_INFO.ADDRESS}</strong>.
          </p>

          <div className="p-4 rounded-xl bg-[#F8FAF7] border border-[#DCE3DE]">
            <ul className="text-xs text-[#526158] space-y-2">
              <li className="flex items-center gap-2">
                <span className="text-emerald-700 font-bold">
                  <IconCheck size={14} />
                </span>
                e-KTP Asli dan Fotokopi (1 lembar)
              </li>

              <li className="flex items-center gap-2">
                <span className="text-emerald-700 font-bold">
                  <IconCheck size={14} />
                </span>
                Kartu Keluarga (KK) fotokopi
              </li>

              <li className="flex items-center gap-2">
                <span className="text-emerald-700 font-bold">
                  <IconCheck size={14} />
                </span>
                Dana Simpanan Pokok:{" "}
                <strong className="text-[#17211C]">
                  Rp1.000.000
                </strong>{" "}
                (tunai/transfer kasir)
              </li>

              <li className="flex items-center gap-2">
                <span className="text-emerald-700 font-bold">
                  <IconCheck size={14} />
                </span>
                Menunjukkan nomor registrasi pendaftaran:{" "}
                <strong className="text-[#0B6B4F] font-mono">
                  {anggotaProfile?.nomor_anggota || "CALON-NEW"}
                </strong>
              </li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  // --- ANGGOTA AKTIF VIEW ---

  // Pengecekan profil anggota langsung dari Auth Slice
  const anggotaId = anggotaProfile?.id_anggota;

  if (!anggotaId) return <NoAnggotaProfile />;

  const submitSimpananDeposit = async () => {
    try {
      await dispatch(
        createSimpananTransaksi({
          memberId: String(anggotaId),
          type: "WAJIB",
          amount: depositMonths * COOPERATIVE_RULES.MONTHLY_SAVINGS,
          transactionDate: new Date().toISOString().slice(0, 10),
          method: "TUNAI",
        }),
      ).unwrap();
      void dispatch(fetchCashTransaksi());
      void dispatch(fetchKeuanganOverview());

      setIsDepositModalOpen(false);
      notify("Setoran simpanan berhasil dicatat.");
    } catch (error: unknown) {
      notify(
        error instanceof Error
          ? error.message
          : "Setoran simpanan gagal dicatat.",
        "error",
      );
    }
  };

  const simpananSummary = getAnggotaSimpananSummary(anggotaId);

  const anggotaActivePinjaman = pinjaman.find(
    (l) =>
      String(l.memberId) === String(anggotaId) &&
      (l.status === "ACTIVE" || l.status === "EXTENDED"),
  );

  const nextInstallment = anggotaActivePinjaman?.installments?.find(
    (ins) => ins.status === "UPCOMING" || ins.status === "DUE",
  );

  const anggotaSimpananHistory = simpanan
    .filter((s) => String(s.memberId) === String(anggotaId))
    .slice(0, 5);

  return (
    <div className="space-y-6 sm:space-y-8">
      {notice}

      {/* Welcome Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 sm:p-7 rounded-2xl border border-[#DCE3DE] shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <Badge variant="success">Anggota Aktif</Badge>

            <span className="text-xs text-[#7A857F] font-mono">
              No. Anggota: {anggotaProfile.nomor_anggota}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#17211C] tracking-tight">
            Halo, {currentUser.name}
          </h1>

          <p className="text-xs sm:text-sm text-[#526158] mt-0.5">
            Pantau simpanan, jadwal cicilan, dan pertumbuhan dana koperasi Anda
            secara transparan.
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIsDepositModalOpen(true)}
            className="flex items-center justify-center gap-1.5 w-full sm:w-auto"
          >
            <IconPlus size={16} />
            Setor Simpanan Wajib
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => navigateToTab("loans")}
            className="flex items-center justify-center gap-1.5 w-full sm:w-auto"
          >
            <span>Ajukan Pinjaman</span>
            <IconArrowRight size={14} />
          </Button>
        </div>
      </div>

      {/* KPI Financial Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        <StatCard
          label="Total Simpanan Saya"
          value={`Rp${simpananSummary.total.toLocaleString("id-ID")}`}
          subValue={`Pokok: Rp${simpananSummary.pokok.toLocaleString("id-ID")} • Wajib: Rp${simpananSummary.wajib.toLocaleString("id-ID")}`}
          trend={{
            text: "Simpanan bertambah rutin",
            isPositive: true,
          }}
          icon={<IconSimpanan size={22} />}
          variant="highlight"
        />

        <StatCard
          label="Sisa Pinjaman Aktif"
          value={
            anggotaActivePinjaman
              ? `Rp${anggotaActivePinjaman.remainingBalance.toLocaleString("id-ID")}`
              : "Rp0"
          }
          subValue={
            anggotaActivePinjaman
              ? `Dari total pokok Rp${anggotaActivePinjaman.principalAmount.toLocaleString("id-ID")} (${anggotaActivePinjaman.status === "EXTENDED" ? "Periode Diperpanjang" : "Periode Normal"})`
              : "Tidak ada pinjaman aktif saat ini"
          }
          icon={<IconPinjaman size={22} />}
        />

        <StatCard
          label="Cicilan Berikutnya"
          value={
            nextInstallment
              ? `Rp${nextInstallment.amount.toLocaleString("id-ID")}`
              : "Tidak ada tagihan"
          }
          subValue={
            nextInstallment
              ? `Jatuh tempo: ${nextInstallment.dueDate}`
              : "Semua cicilan telah terselesaikan"
          }
          icon={<IconCalendar size={22} />}
        />
      </div>

      {/* Status Pinjaman Berjalan & Timeline */}
      {anggotaActivePinjaman && (
        <div className="bg-white rounded-2xl p-6 border border-[#DCE3DE] shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-[#F0F3EF] pb-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-semibold text-[#0B6B4F] font-mono">
                  {anggotaActivePinjaman.loanNumber}
                </span>

                <Badge
                  variant={
                    anggotaActivePinjaman.status === "EXTENDED"
                      ? "warning"
                      : "success"
                  }
                >
                  {anggotaActivePinjaman.status === "EXTENDED"
                    ? "Periode Diperpanjang (Nihil Denda)"
                    : "Pinjaman Aktif"}
                </Badge>
              </div>

              <h2 className="text-lg font-bold text-[#17211C]">
                {anggotaActivePinjaman.purpose}
              </h2>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => navigateToTab("loans")}
              className="flex items-center gap-1.5 w-full sm:w-auto justify-center"
            >
              Lihat Detail & Jadwal
              <IconArrowRight size={14} />
            </Button>
          </div>

          {/* Timeline Periode 3 Bulanan */}
          <div>
            <div className="text-xs font-semibold text-[#7A857F] uppercase tracking-wide mb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <span>Perjalanan Periode Pinjaman (Siklus 3 Bulan)</span>

              <span className="text-emerald-700 font-semibold normal-case">
                Bebas Denda Keterlambatan
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {anggotaActivePinjaman.periods.map((p) => (
                <div
                  key={p.id}
                  className={`p-4 rounded-xl border text-xs transition-all ${
                    p.status === "ACTIVE"
                      ? "border-[#0B6B4F] bg-emerald-50/50 ring-1 ring-[#0B6B4F]/20"
                      : p.status === "EXTENDED"
                        ? "border-amber-300 bg-amber-50/50"
                        : "border-stone-200 bg-[#F8FAF7]"
                  }`}
                >
                  <div className="flex items-center justify-between font-bold mb-1">
                    <span className="text-[#17211C]">
                      Periode {p.periodNumber}
                    </span>

                    <Badge
                      size="sm"
                      variant={
                        p.status === "ACTIVE" ? "success" : "neutral"
                      }
                    >
                      {p.status}
                    </Badge>
                  </div>

                  <div className="text-[#526158]">
                    {p.startDate} s/d {p.endDate}
                  </div>

                  <div className="mt-2 text-[11px] text-[#0B6B4F] font-semibold font-mono tabular-nums">
                    Biaya Admin: Rp{p.adminFee.toLocaleString("id-ID")}
                  </div>

                  <div className="text-[10px] text-[#7A857F] mt-1">
                    {p.notes}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Recent Savings Activity */}
      <div className="bg-white rounded-2xl p-6 border border-[#DCE3DE] shadow-xs space-y-4">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h2 className="text-base font-bold text-[#17211C]">
              Riwayat Simpanan Terakhir
            </h2>

            <p className="text-xs text-[#526158]">
              5 transaksi simpanan terbaru
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigateToTab("savings")}
            className="text-xs text-[#0B6B4F] font-bold hover:underline cursor-pointer flex items-center gap-1"
          >
            Lihat Semua
            <IconArrowRight size={12} />
          </button>
        </div>

        {anggotaSimpananHistory.length === 0 ? (
          <EmptyState
            title="Belum Ada Riwayat Simpanan"
            description="Setoran simpanan yang Anda lakukan akan tercatat di sini secara transparan."
          />
        ) : (
          <>
            {/* Desktop / Tablet Table View */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#DCE3DE] text-xs text-[#7A857F] uppercase tracking-wider">
                    <th className="py-2.5 font-medium">No. Bukti</th>
                    <th className="py-2.5 font-medium">Jenis</th>
                    <th className="py-2.5 font-medium">Tanggal</th>
                    <th className="py-2.5 font-medium">Petugas</th>
                    <th className="py-2.5 font-medium text-right">
                      Nominal
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F0F3EF]">
                  {anggotaSimpananHistory.map((s) => (
                    <tr
                      key={s.id}
                      className="hover:bg-[#F8FAF7] transition-colors"
                    >
                      <td className="py-3 font-mono text-xs text-[#0B6B4F] font-semibold">
                        {s.referenceNumber}
                      </td>

                      <td className="py-3">
                        <Badge
                          variant={s.type === "POKOK" ? "emerald" : "info"}
                          size="sm"
                        >
                          {s.type === "POKOK"
                            ? "Simpanan Pokok"
                            : "Simpanan Wajib"}
                        </Badge>
                      </td>

                      <td className="py-3 text-xs text-[#526158]">
                        {s.transactionDate}
                      </td>

                      <td className="py-3 text-xs text-[#526158]">
                        {s.recordedBy}
                      </td>

                      <td className="py-3 text-right font-bold font-mono text-[#17211C] tabular-nums">
                        +Rp{s.amount.toLocaleString("id-ID")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List View */}
            <div className="sm:hidden space-y-2.5">
              {anggotaSimpananHistory.map((s) => (
                <div
                  key={s.id}
                  className="p-3.5 rounded-xl border border-[#DCE3DE] bg-[#F8FAF7]/80 flex items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#0B6B4F]">
                        {s.referenceNumber}
                      </span>

                      <Badge
                        variant={s.type === "POKOK" ? "emerald" : "info"}
                        size="sm"
                      >
                        {s.type === "POKOK" ? "Pokok" : "Wajib"}
                      </Badge>
                    </div>

                    <div className="text-[11px] text-[#7A857F]">
                      {s.transactionDate} • {s.recordedBy}
                    </div>
                  </div>

                  <div className="text-right font-mono font-bold text-sm text-[#0B6B4F]">
                    +Rp{s.amount.toLocaleString("id-ID")}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Modal Setor Simpanan Wajib */}
      <Modal
        isOpen={isDepositModalOpen}
        onClose={() => setIsDepositModalOpen(false)}
        title="Setor Simpanan Wajib"
        subtitle={`Nominal wajib Rp${COOPERATIVE_RULES.MONTHLY_SAVINGS.toLocaleString("id-ID")} per bulan`}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#17211C] mb-1.5">
              Pilih Jumlah Bulan Setoran:
            </label>

            <div className="grid grid-cols-4 gap-2">
              {[1, 3, 6, 12].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDepositMonths(m)}
                  className={`py-2 px-3 rounded-xl text-xs font-medium border cursor-pointer transition-all ${
                    depositMonths === m
                      ? "border-[#0B6B4F] bg-emerald-50 text-[#0B6B4F] font-bold shadow-xs"
                      : "border-[#DCE3DE] text-[#526158] hover:bg-stone-50"
                  }`}
                >
                  {m} Bulan
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#F8FAF7] border border-[#DCE3DE] space-y-1.5 text-xs">
            <div className="flex justify-between text-[#526158]">
              <span>Tarif per bulan:</span>

              <span className="font-mono tabular-nums">
                Rp{COOPERATIVE_RULES.MONTHLY_SAVINGS.toLocaleString("id-ID")}
              </span>
            </div>

            <div className="flex justify-between text-[#526158]">
              <span>Periode dibayar:</span>
              <span>{depositMonths} Bulan</span>
            </div>

            <div className="border-t border-[#DCE3DE] pt-2 flex justify-between font-bold text-sm text-[#17211C]">
              <span>Total Setoran:</span>

              <span className="text-[#0B6B4F] font-mono tabular-nums">
                Rp
                {(
                  depositMonths * COOPERATIVE_RULES.MONTHLY_SAVINGS
                ).toLocaleString("id-ID")}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsDepositModalOpen(false)}
            >
              Batal
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={() => void submitSimpananDeposit()}
            >
              Konfirmasi Pembayaran
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
