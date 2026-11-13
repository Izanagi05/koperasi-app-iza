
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
import { DashboardTiket } from "@/components/anggota/DashboardTiket";
import { MemberLevelCard } from "@/components/anggota/MemberLevelCard";
import {
  IconSimpanan,
  IconPinjaman,
  IconCalendar,
  IconArrowRight,
  IconPlus,
} from "@/components/ui/Icons";
import {
  COOPERATIVE_RULES,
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

  const rawStatus = (anggotaProfile?.status_keanggotaan || "").toLowerCase();

  const totalSp = anggotaProfile?.total_simpanan_pokok ?? (
    anggotaProfile?.id_anggota ? getAnggotaSimpananSummary(anggotaProfile.id_anggota).pokok : 0
  );

  const levelAkses = anggotaProfile?.level_akses ?? (
    totalSp >= 1_000_000 ? 3 : totalSp >= 500_000 ? 2 : totalSp >= 100_000 ? 1 : 0
  );

  const isPendingRegistration =
    currentUser.role === "calon_anggota" ||
    rawStatus === "pending" ||
    rawStatus === "menunggu_verifikasi" ||
    rawStatus === "menunggu_sp" ||
    rawStatus === "payment_pending" ||
    levelAkses === 0;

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

  // --- CALON ANGGOTA / LEVEL 0 VIEW (DASHBOARD TIKET REGISTRASI) ---
  if (isPendingRegistration) {
    const nomorReg =
      anggotaProfile?.nomor_register ||
      anggotaProfile?.nomor_anggota ||
      `REG-${new Date().getFullYear()}${(new Date().getMonth() + 1).toString().padStart(2, '0')}-001`;

    return (
      <div className="space-y-6 max-w-5xl mx-auto">
        {notice}
        <DashboardTiket
          nomorRegistrasi={nomorReg}
          namaLengkap={currentUser.name || anggotaProfile?.nama_lengkap || 'Calon Anggota'}
          email={currentUser.email}
          phone={currentUser.phone || anggotaProfile?.nomor_telepon || ''}
          nik={anggotaProfile?.nik}
          memberId={anggotaProfile?.id_anggota}
        />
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
            variant={levelAkses >= 2 ? "primary" : "secondary"}
            size="sm"
            onClick={() => navigateToTab("loans")}
            className="flex items-center justify-center gap-1.5 w-full sm:w-auto"
            title={levelAkses < 2 ? "Fasilitas pinjaman memerlukan Simpanan Pokok minimal Rp 500.000 (Level 2)" : undefined}
          >
            <span>{levelAkses >= 2 ? "Ajukan Pinjaman" : "Pinjaman (Perlu Level 2)"}</span>
            <IconArrowRight size={14} />
          </Button>
        </div>
      </div>

      {/* Member Leveling & Simpanan Pokok Progress Card */}
      <MemberLevelCard
        totalSimpananPokok={totalSp}
        levelAkses={levelAkses}
        onDepositSpClick={() => navigateToTab("savings")}
      />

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
                <span className="text-xs font-semibold text-[#09A46E] font-mono">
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
                      ? "border-[#09A46E] bg-emerald-50/50 ring-1 ring-[#09A46E]/20"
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

                  <div className="mt-2 text-[11px] text-[#09A46E] font-semibold font-mono tabular-nums">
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
            className="text-xs text-[#09A46E] font-bold hover:underline cursor-pointer flex items-center gap-1"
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
                      <td className="py-3 font-mono text-xs text-[#09A46E] font-semibold">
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
                      <span className="font-mono text-xs font-bold text-[#09A46E]">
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

                  <div className="text-right font-mono font-bold text-sm text-[#09A46E]">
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
                      ? "border-[#09A46E] bg-emerald-50 text-[#09A46E] font-bold shadow-xs"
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

              <span className="text-[#09A46E] font-mono tabular-nums">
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
