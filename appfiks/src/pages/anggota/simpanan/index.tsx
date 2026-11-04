import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  IconSimpanan,
  IconShield,
  IconTrendingUp,
  IconPlus,
  IconSearch,
} from "@/components/ui/Icons";
import { COOPERATIVE_RULES } from "@/config/constants/rules";
import NoAnggotaProfile from "@/components/common/NoMemberProfile";
import { useNotice } from "@/hooks/useNotice";

export default function AnggotaSimpananIndexPage() {
  const {
    currentPengguna,
    anggota,
    simpanan,
    getAnggotaSimpananSummary,
    depositSimpananWajib,
  } = useApp();

  const anggotaProfile = anggota.find(
    (m) =>
      m.userId === currentPengguna.id ||
      m.id === currentPengguna.memberId,
  );

  const [isDepositModalOpen, setIsDepositModalOpen] =
    useState(false);

  const [depositMonths, setDepositMonths] = useState(1);

  const [filterType, setFilterType] = useState<
    "ALL" | "POKOK" | "WAJIB"
  >("ALL");

  const [searchQuery, setSearchQuery] = useState("");
  const [notice, notify] = useNotice();

  const anggotaId = anggotaProfile?.id ?? currentPengguna.memberId;
  if (!anggotaId) return <NoAnggotaProfile />;

  const handleDeposit = async () => {
    try {
      await depositSimpananWajib(
        anggotaId,
        depositMonths * COOPERATIVE_RULES.MONTHLY_SAVINGS,
      );
      setIsDepositModalOpen(false);
      notify("Setoran simpanan berhasil dicatat.");
    } catch (error: unknown) {
      notify(
        error instanceof Error ? error.message : "Setoran simpanan gagal dicatat.",
        "error",
      );
    }
  };

  const summary = getAnggotaSimpananSummary(anggotaId);

  const anggotaSimpananHistory = simpanan.filter(
    (s) => s.memberId === anggotaId,
  );

  const filteredList = anggotaSimpananHistory.filter((s) => {
    if (filterType === "POKOK" && s.type !== "POKOK") {
      return false;
    }

    if (filterType === "WAJIB" && s.type !== "WAJIB") {
      return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();

      return (
        s.referenceNumber.toLowerCase().includes(q) ||
        (s.notes?.toLowerCase().includes(q) ?? false) ||
        s.recordedBy.toLowerCase().includes(q)
      );
    }

    return true;
  });

  return (
    <div className="space-y-6 sm:space-y-8">
      {notice}
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 sm:p-7 rounded-2xl border border-[#DCE3DE] shadow-xs">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#17211C] tracking-tight">
            Simpanan Anggota
          </h1>

          <p className="text-xs sm:text-sm text-[#526158] mt-0.5">
            Laporan kepemilikan Simpanan Pokok dan akumulasi Simpanan Wajib bulanan Anda.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => setIsDepositModalOpen(true)}
          className="flex items-center justify-center gap-1.5 w-full sm:w-auto"
        >
          <IconPlus size={16} />
          Setor Simpanan Wajib
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        <StatCard
          label="Total Simpanan Keseluruhan"
          value={`Rp${summary.total.toLocaleString("id-ID")}`}
          subValue="Aset tabungan anggota di koperasi"
          icon={<IconSimpanan size={22} />}
          variant="highlight"
        />

        <StatCard
          label="Simpanan Pokok (1 Kali)"
          value={`Rp${summary.pokok.toLocaleString("id-ID")}`}
          subValue={
            anggotaProfile?.simpananPokokPaid
              ? `Lunas pada ${anggotaProfile.simpananPokokPaidAt || "-"}`
              : "Belum terbayar"
          }
          icon={<IconShield size={22} />}
        />

        <StatCard
          label="Simpanan Wajib Terkumpul"
          value={`Rp${summary.wajib.toLocaleString("id-ID")}`}
          subValue={`Setoran rutin Rp${COOPERATIVE_RULES.MONTHLY_SAVINGS.toLocaleString("id-ID")} / bulan`}
          icon={<IconTrendingUp size={22} />}
        />
      </div>

      {/* Edukasi Simpanan Koperasi */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#DCE3DE] shadow-xs space-y-2">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs">
              1
            </span>

            <h3 className="font-bold text-sm text-[#17211C]">
              Mengenai Simpanan Pokok
            </h3>
          </div>

          <p className="text-xs text-[#526158] leading-relaxed">
            Simpanan Pokok sebesar{" "}
            <strong className="text-[#17211C]">
              Rp1.000.000
            </strong>{" "}
            disetorkan satu kali saat verifikasi fisik dan aktivasi
            keanggotaan. Dana ini merupakan bukti kepemilikan sah Anda
            di koperasi dan tidak dapat ditarik selama Anda masih
            berstatus anggota aktif.
          </p>
        </div>

        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#DCE3DE] shadow-xs space-y-2">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-xs">
              2
            </span>

            <h3 className="font-bold text-sm text-[#17211C]">
              Mengenai Simpanan Wajib
            </h3>
          </div>

          <p className="text-xs text-[#526158] leading-relaxed">
            Simpanan Wajib sebesar{" "}
            <strong className="text-[#17211C]">
              Rp5.000 per bulan
            </strong>{" "}
            disetorkan setiap bulan untuk memperkuat likuiditas modal
            bersama. Anda dapat menyetor sekaligus untuk beberapa bulan
            ke depan melalui teller kasir Bendahara maupun formulir
            online.
          </p>
        </div>
      </div>

      {/* Tabel Mutasi Simpanan Lengkap */}
      <div className="bg-white rounded-2xl p-6 border border-[#DCE3DE] shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#17211C]">
            Buku Tabungan & Riwayat Mutasi Simpanan
          </h2>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            {/* Search Input */}
            <div className="relative">
              <input
                type="text"
                placeholder="Cari bukti / catatan..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full sm:w-52 pl-8 pr-3 py-1.5 text-xs bg-[#F8FAF7] border border-[#DCE3DE] rounded-xl focus:outline-none focus:border-[#0B6B4F]"
              />

              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#7A857F]">
                <IconSearch size={14} />
              </span>
            </div>

            {/* Filter Buttons */}
            <div className="flex items-center gap-1 bg-[#F8FAF7] p-1 rounded-xl border border-[#DCE3DE] text-xs">
              <button
                type="button"
                onClick={() => setFilterType("ALL")}
                className={`flex-1 sm:flex-none px-3 py-1 rounded-lg font-medium cursor-pointer transition-colors ${
                  filterType === "ALL"
                    ? "bg-white text-[#17211C] font-semibold shadow-xs"
                    : "text-[#526158] hover:text-[#17211C]"
                }`}
              >
                Semua ({anggotaSimpananHistory.length})
              </button>

              <button
                type="button"
                onClick={() => setFilterType("POKOK")}
                className={`flex-1 sm:flex-none px-3 py-1 rounded-lg font-medium cursor-pointer transition-colors ${
                  filterType === "POKOK"
                    ? "bg-white text-[#17211C] font-semibold shadow-xs"
                    : "text-[#526158] hover:text-[#17211C]"
                }`}
              >
                Pokok
              </button>

              <button
                type="button"
                onClick={() => setFilterType("WAJIB")}
                className={`flex-1 sm:flex-none px-3 py-1 rounded-lg font-medium cursor-pointer transition-colors ${
                  filterType === "WAJIB"
                    ? "bg-white text-[#17211C] font-semibold shadow-xs"
                    : "text-[#526158] hover:text-[#17211C]"
                }`}
              >
                Wajib
              </button>
            </div>
          </div>
        </div>

        {filteredList.length === 0 ? (
          <EmptyState
            title="Tidak Ada Data Simpanan"
            description="Tidak ditemukan mutasi yang sesuai dengan kriteria filter Anda."
          />
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#DCE3DE] text-xs text-[#7A857F] uppercase tracking-wider">
                    <th className="py-2.5 font-medium">
                      No. Referensi
                    </th>

                    <th className="py-2.5 font-medium">
                      Jenis Simpanan
                    </th>

                    <th className="py-2.5 font-medium">
                      Tanggal Transaksi
                    </th>

                    <th className="py-2.5 font-medium">
                      Petugas Pencatat
                    </th>

                    <th className="py-2.5 font-medium">
                      Keterangan
                    </th>

                    <th className="py-2.5 font-medium text-right">
                      Nominal
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F0F3EF]">
                  {filteredList.map((s) => (
                    <tr
                      key={s.id}
                      className="hover:bg-[#F8FAF7] transition-colors"
                    >
                      <td className="py-3 font-mono text-xs text-[#0B6B4F] font-semibold">
                        {s.referenceNumber}
                      </td>

                      <td className="py-3">
                        <Badge
                          variant={
                            s.type === "POKOK" ? "emerald" : "info"
                          }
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

                      <td className="py-3 text-xs text-[#7A857F]">
                        {s.notes ||
                          (s.type === "POKOK"
                            ? "Setoran awal anggota"
                            : "Setoran rutin")}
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
              {filteredList.map((s) => (
                <div
                  key={s.id}
                  className="p-3.5 rounded-xl border border-[#DCE3DE] bg-[#F8FAF7]/80 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-[#0B6B4F]">
                      {s.referenceNumber}
                    </span>

                    <Badge
                      variant={
                        s.type === "POKOK" ? "emerald" : "info"
                      }
                      size="sm"
                    >
                      {s.type === "POKOK" ? "Pokok" : "Wajib"}
                    </Badge>
                  </div>

                  <div className="text-xs text-[#526158]">
                    {s.notes ||
                      (s.type === "POKOK"
                        ? "Setoran awal anggota"
                        : "Setoran rutin")}
                  </div>

                  <div className="pt-2 border-t border-[#DCE3DE]/60 flex items-center justify-between text-xs">
                    <span className="text-[11px] text-[#7A857F]">
                      {s.transactionDate} • {s.recordedBy}
                    </span>

                    <span className="font-mono font-bold text-sm text-[#0B6B4F]">
                      +Rp{s.amount.toLocaleString("id-ID")}
                    </span>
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
                  depositMonths *
                  COOPERATIVE_RULES.MONTHLY_SAVINGS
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
              onClick={() => void handleDeposit()}
            >
              Konfirmasi Pembayaran
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}