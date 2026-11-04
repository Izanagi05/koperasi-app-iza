import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  IconSavings,
  IconShield,
  IconTrendingUp,
  IconPlus,
  IconSearch,
} from "@/components/ui/Icons";
import { COOPERATIVE_RULES } from "@/config/constants/rules";
import { hasPermission } from "@/services/rbac";

export default function AdminSimpananIndexPage() {
  const {
    currentUser,
    members,
    savings,
    depositSimpananWajib,
  } = useApp();

  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState<string>(
    members[0]?.id || "",
  );
  const [depositMonths, setDepositMonths] = useState(1);
  const [filterType, setFilterType] = useState<
    "ALL" | "POKOK" | "WAJIB"
  >("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const canMutate =
    hasPermission(currentUser.role, "savings.create") ||
    currentUser.role === "ketua";

  const activeMembers = members.filter(
    (m) => m.status === "ACTIVE",
  );

  const totalPokok = savings
    .filter((s) => s.type === "POKOK")
    .reduce((sum, s) => sum + s.amount, 0);

  const totalWajib = savings
    .filter((s) => s.type === "WAJIB")
    .reduce((sum, s) => sum + s.amount, 0);

  const filteredSavings = savings.filter((s) => {
    if (filterType === "POKOK" && s.type !== "POKOK") {
      return false;
    }

    if (filterType === "WAJIB" && s.type !== "WAJIB") {
      return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();

      return (
        s.memberName.toLowerCase().includes(q) ||
        s.referenceNumber.toLowerCase().includes(q) ||
        s.recordedBy.toLowerCase().includes(q)
      );
    }

    return true;
  });

  const handleDeposit = () => {
    if (!selectedMemberId) return;

    depositSimpananWajib(
      selectedMemberId,
      depositMonths * COOPERATIVE_RULES.MONTHLY_SAVINGS,
    );

    setIsDepositModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-[#17211C] tracking-tight">
            Pengelolaan Simpanan Koperasi
          </h1>

          <p className="text-xs sm:text-sm text-[#526158] mt-0.5">
            Buku besar Simpanan Pokok (Rp1.000.000) dan Simpanan Wajib
            rutin (Rp5.000/bulan) seluruh anggota.
          </p>
        </div>

        {canMutate && (
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsDepositModalOpen(true)}
            className="flex items-center gap-1.5"
          >
            <IconPlus size={16} />
            Catat Setoran Simpanan Wajib
          </Button>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <StatCard
          label="Total Simpanan Terkumpul"
          value={`Rp${(totalPokok + totalWajib).toLocaleString("id-ID")}`}
          subValue="Saldo tabungan anggota di neraca"
          variant="highlight"
          icon={<IconSavings size={22} />}
        />

        <StatCard
          label="Total Simpanan Pokok"
          value={`Rp${totalPokok.toLocaleString("id-ID")}`}
          subValue={`${
            totalPokok / COOPERATIVE_RULES.BASIC_SAVINGS
          } Anggota telah melunasi`}
          icon={<IconShield size={22} />}
        />

        <StatCard
          label="Total Simpanan Wajib"
          value={`Rp${totalWajib.toLocaleString("id-ID")}`}
          subValue={`Akumulasi setoran bulanan (@Rp${COOPERATIVE_RULES.MONTHLY_SAVINGS.toLocaleString("id-ID")})`}
          icon={<IconTrendingUp size={22} />}
        />
      </div>

      {/* Tabel Mutasi Simpanan Keseluruhan */}
      <div className="bg-white rounded-2xl p-6 border border-[#DCE3DE] shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#17211C]">
            Catatan Mutasi Simpanan ({filteredSavings.length})
          </h2>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari anggota / bukti..."
                className="w-full sm:w-52 pl-8 pr-3 py-1.5 text-xs rounded-xl border border-[#DCE3DE] focus:border-[#0B6B4F] focus:outline-none bg-[#F8FAF7]"
              />

              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#7A857F]">
                <IconSearch size={14} />
              </span>
            </div>

            <div className="flex items-center gap-1 bg-[#F8FAF7] p-1 rounded-xl border border-[#DCE3DE] text-xs">
              <button
                type="button"
                onClick={() => setFilterType("ALL")}
                className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
                  filterType === "ALL"
                    ? "bg-white text-[#17211C] font-semibold shadow-xs"
                    : "text-[#526158] hover:text-[#17211C]"
                }`}
              >
                Semua ({savings.length})
              </button>

              <button
                type="button"
                onClick={() => setFilterType("POKOK")}
                className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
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
                className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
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

        {filteredSavings.length === 0 ? (
          <EmptyState
            icon={<IconSavings size={28} />}
            title="Tidak Ada Mutasi Simpanan"
            description={
              searchQuery
                ? "Tidak ditemukan catatan mutasi simpanan yang cocok dengan pencarian."
                : "Belum ada data simpanan yang tercatat."
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#DCE3DE] text-xs text-[#7A857F] uppercase tracking-wider">
                  <th className="py-2.5 font-medium">
                    No. Bukti Kuitansi
                  </th>
                  <th className="py-2.5 font-medium">
                    Nama Anggota
                  </th>
                  <th className="py-2.5 font-medium">
                    Jenis Simpanan
                  </th>
                  <th className="py-2.5 font-medium">Tanggal</th>
                  <th className="py-2.5 font-medium">
                    Petugas Bendahara
                  </th>
                  <th className="py-2.5 font-medium text-right">
                    Nominal Masuk
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#F0F3EF]">
                {filteredSavings.map((s) => (
                  <tr
                    key={s.id}
                    className="hover:bg-[#F8FAF7] transition-colors"
                  >
                    <td className="py-3 font-mono text-xs text-[#0B6B4F] font-semibold">
                      {s.referenceNumber}
                    </td>

                    <td className="py-3 font-semibold text-[#17211C]">
                      {s.memberName}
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

                    <td className="py-3 text-right font-bold text-[#0B6B4F] tabular-nums">
                      +Rp{s.amount.toLocaleString("id-ID")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Catat Setoran Simpanan Wajib */}
      <Modal
        isOpen={isDepositModalOpen}
        onClose={() => setIsDepositModalOpen(false)}
        title="Catat Setoran Simpanan Wajib"
        subtitle="Oleh Bendahara / Kasir Koperasi"
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-[#17211C] mb-1">
              Pilih Anggota:
            </label>

            <select
              value={selectedMemberId}
              onChange={(e) => setSelectedMemberId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#DCE3DE] text-sm font-medium focus:outline-none focus:border-[#0B6B4F] bg-[#F8FAF7]"
            >
              {activeMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName} ({m.memberNumber})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-[#17211C] mb-1">
              Jumlah Bulan Setoran:
            </label>

            <div className="grid grid-cols-4 gap-2">
              {[1, 3, 6, 12].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDepositMonths(m)}
                  className={`py-2 px-3 rounded-xl font-medium border cursor-pointer transition-all ${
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

          <div className="p-3 rounded-xl bg-[#F8FAF7] border border-[#DCE3DE] space-y-1">
            <div className="flex justify-between">
              <span>Nominal per bulan:</span>

              <span className="tabular-nums">
                Rp{COOPERATIVE_RULES.MONTHLY_SAVINGS.toLocaleString("id-ID")}
              </span>
            </div>

            <div className="border-t border-[#DCE3DE] pt-1.5 flex justify-between font-bold text-sm text-[#17211C]">
              <span>Total Setoran Diterima:</span>

              <span className="text-[#0B6B4F] tabular-nums">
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
              onClick={handleDeposit}
            >
              Simpan & Cetak Bukti
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}