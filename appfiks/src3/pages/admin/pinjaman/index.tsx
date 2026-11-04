import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  IconLoans,
  IconSearch,
  IconShield,
  IconCheck,
  IconDollar,
} from "@/components/ui/Icons";
import type { Loan } from "@/types";
import { hasPermission } from "@/services/rbac";

export default function AdminPinjamanIndexPage() {
  const {
    currentUser,
    loans,
    reviewLoan,
    approveLoan,
    disburseLoan,
    extendLoan,
  } = useApp();

  const [selectedLoan, setSelectedLoan] = useState<Loan | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "pending" | "active" | "completed"
  >("active");
  const [searchQuery, setSearchQuery] = useState("");

  const canReview =
    hasPermission(currentUser.role, "loans.review") ||
    currentUser.role === "ketua";

  const canApprove =
    hasPermission(currentUser.role, "loans.approve") ||
    currentUser.role === "ketua";

  const canDisburse =
    hasPermission(currentUser.role, "loans.disburse") ||
    currentUser.role === "ketua";

  const canExtend =
    hasPermission(currentUser.role, "loans.extend") ||
    currentUser.role === "ketua";

  const pendingLoans = loans.filter(
    (l) =>
      l.status === "SUBMITTED" ||
      l.status === "UNDER_REVIEW" ||
      l.status === "APPROVED",
  );

  const activeLoans = loans.filter(
    (l) => l.status === "ACTIVE" || l.status === "EXTENDED",
  );

  const completedLoans = loans.filter(
    (l) => l.status === "PAID_OFF" || l.status === "REJECTED",
  );

  const baseList =
    activeTab === "pending"
      ? pendingLoans
      : activeTab === "active"
        ? activeLoans
        : completedLoans;

  const currentDisplayList = baseList.filter((l) => {
    if (!searchQuery.trim()) return true;

    const q = searchQuery.toLowerCase();

    return (
      l.loanNumber.toLowerCase().includes(q) ||
      l.memberName.toLowerCase().includes(q) ||
      l.purpose.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-[#17211C] tracking-tight">
            Manajemen Pinjaman Koperasi
          </h1>

          <p className="text-xs sm:text-sm text-[#526158] mt-0.5">
            Persetujuan, pencairan dana, pemantauan jadwal angsuran, dan
            perpanjangan periode 3 bulanan tanpa denda.
          </p>
        </div>

        {/* Tab Filter */}
        <div className="flex items-center gap-1.5 bg-[#F8FAF7] p-1 rounded-xl border border-[#DCE3DE] text-xs">
          <button
            type="button"
            onClick={() => setActiveTab("active")}
            className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
              activeTab === "active"
                ? "bg-white text-[#17211C] font-semibold shadow-xs"
                : "text-[#526158] hover:text-[#17211C]"
            }`}
          >
            Pinjaman Aktif ({activeLoans.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("pending")}
            className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
              activeTab === "pending"
                ? "bg-white text-[#17211C] font-semibold shadow-xs"
                : "text-[#526158] hover:text-[#17211C]"
            }`}
          >
            Pengajuan Masuk ({pendingLoans.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("completed")}
            className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
              activeTab === "completed"
                ? "bg-white text-[#17211C] font-semibold shadow-xs"
                : "text-[#526158] hover:text-[#17211C]"
            }`}
          >
            Lunas ({completedLoans.length})
          </button>
        </div>
      </div>

      {/* Reassurance Rule Box */}
      <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-2.5">
          <IconShield size={18} className="text-emerald-700 shrink-0" />

          <span>
            <strong>Aturan Kebijakan Pinjaman:</strong> Tidak ada sistem
            denda atau bunga majemuk. Pinjaman berjalan per siklus 3 bulan
            dengan biaya admin terjangkau Rp30.000. Jika belum lunas,
            perpanjangan periode dapat dieksekusi dengan mendebit admin fee
            periode baru Rp30.000 secara transparan.
          </span>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-2xl p-6 border border-[#DCE3DE] shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#17211C]">
            Daftar Pinjaman ({currentDisplayList.length})
          </h2>

          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari peminjam / nomor..."
              className="w-full sm:w-60 pl-8 pr-3 py-1.5 text-xs rounded-xl border border-[#DCE3DE] focus:border-[#0B6B4F] focus:outline-none bg-[#F8FAF7]"
            />

            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#7A857F]">
              <IconSearch size={14} />
            </span>
          </div>
        </div>

        {currentDisplayList.length === 0 ? (
          <EmptyState
            icon={<IconLoans size={28} />}
            title="Tidak Ada Data Pinjaman"
            description={
              searchQuery
                ? "Tidak ditemukan pinjaman yang cocok dengan pencarian."
                : "Tidak ada pinjaman pada kategori ini."
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#DCE3DE] text-xs text-[#7A857F] uppercase tracking-wider">
                  <th className="py-2.5 font-medium">No. Pinjaman</th>
                  <th className="py-2.5 font-medium">Nama Anggota</th>
                  <th className="py-2.5 font-medium">Pokok Pinjaman</th>
                  <th className="py-2.5 font-medium">Tenor / Periode</th>
                  <th className="py-2.5 font-medium">Sisa Pokok</th>
                  <th className="py-2.5 font-medium">Status Pinjaman</th>
                  <th className="py-2.5 font-medium text-right">
                    Tindakan Pengurus
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#F0F3EF]">
                {currentDisplayList.map((loan) => (
                  <tr
                    key={loan.id}
                    className="hover:bg-[#F8FAF7] transition-colors"
                  >
                    <td className="py-3 font-mono text-xs text-[#0B6B4F] font-semibold">
                      {loan.loanNumber}
                    </td>

                    <td className="py-3">
                      <div className="font-semibold text-[#17211C]">
                        {loan.memberName}
                      </div>

                      <div className="text-xs text-[#7A857F] truncate max-w-xs">
                        {loan.purpose}
                      </div>
                    </td>

                    <td className="py-3 font-semibold text-[#17211C] tabular-nums">
                      Rp{loan.principalAmount.toLocaleString("id-ID")}
                    </td>

                    <td className="py-3 text-xs text-[#526158]">
                      {loan.tenorMonths} Bulan ({loan.periods.length} Periode)
                    </td>

                    <td className="py-3 font-bold text-[#17211C] tabular-nums">
                      Rp{loan.remainingBalance.toLocaleString("id-ID")}
                    </td>

                    <td className="py-3">
                      <Badge
                        variant={
                          loan.status === "ACTIVE"
                            ? "success"
                            : loan.status === "EXTENDED"
                              ? "warning"
                              : loan.status === "PAID_OFF"
                                ? "neutral"
                                : "info"
                        }
                        size="sm"
                      >
                        {loan.status === "ACTIVE"
                          ? "Pinjaman Aktif"
                          : loan.status === "EXTENDED"
                            ? "Periode Diperpanjang"
                            : loan.status === "SUBMITTED"
                              ? "Menunggu Review"
                              : loan.status === "UNDER_REVIEW"
                                ? "Sedang Ditinjau"
                                : loan.status === "APPROVED"
                                  ? "Disetujui, Siap Cair"
                                  : "Lunas"}
                      </Badge>
                    </td>

                    <td className="py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        {/* Workflow Actions */}
                        {loan.status === "SUBMITTED" && canReview && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => reviewLoan(loan.id)}
                            className="flex items-center gap-1"
                          >
                            <IconSearch size={12} />
                            Review
                          </Button>
                        )}

                        {loan.status === "UNDER_REVIEW" && canApprove && (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => approveLoan(loan.id)}
                            className="flex items-center gap-1"
                          >
                            <IconCheck size={12} />
                            Setujui
                          </Button>
                        )}

                        {loan.status === "APPROVED" && canDisburse && (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => disburseLoan(loan.id)}
                            className="flex items-center gap-1"
                          >
                            <IconDollar size={12} />
                            Cairkan Dana
                          </Button>
                        )}

                        {/* Loan Extension Action */}
                        {(loan.status === "ACTIVE" ||
                          loan.status === "EXTENDED") &&
                          canExtend && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => extendLoan(loan.id)}
                              title="Perpanjang 3 bulan ke depan & catat biaya admin Rp30.000 (tanpa denda)"
                            >
                              Perpanjang (+3 Bln)
                            </Button>
                          )}

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedLoan(loan);
                            setIsDetailOpen(true);
                          }}
                        >
                          Detail ↗
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Detail & Timeline Pinjaman */}
      <Modal
        isOpen={isDetailOpen && !!selectedLoan}
        onClose={() => setIsDetailOpen(false)}
        title={`Detail Pinjaman: ${selectedLoan?.loanNumber}`}
        subtitle={`Peminjam: ${selectedLoan?.memberName} (${selectedLoan?.memberNumber})`}
        maxWidth="lg"
      >
        {selectedLoan && (
          <div className="space-y-5 text-xs">
            {/* KPI Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-[#F8FAF7] border border-[#DCE3DE]">
              <div>
                <span className="text-[#7A857F] block">
                  Pokok Pinjaman:
                </span>

                <span className="font-bold text-sm text-[#17211C] tabular-nums">
                  Rp{selectedLoan.principalAmount.toLocaleString("id-ID")}
                </span>
              </div>

              <div>
                <span className="text-[#7A857F] block">
                  Sisa Saldo Pokok:
                </span>

                <span className="font-bold text-sm text-[#0B6B4F] tabular-nums">
                  Rp{selectedLoan.remainingBalance.toLocaleString("id-ID")}
                </span>
              </div>

              <div>
                <span className="text-[#7A857F] block">
                  Angsuran per Bulan:
                </span>

                <span className="font-semibold text-sm text-[#17211C] tabular-nums">
                  Rp{selectedLoan.monthlyInstallment.toLocaleString("id-ID")}
                </span>
              </div>

              <div>
                <span className="text-[#7A857F] block">
                  Total Biaya Admin:
                </span>

                <span className="font-semibold text-sm text-[#17211C] tabular-nums">
                  Rp{selectedLoan.totalAdminFees.toLocaleString("id-ID")}
                </span>
              </div>
            </div>

            {/* Timeline Periode 3 Bulanan */}
            <div>
              <h3 className="font-bold text-sm text-[#17211C] mb-2 flex items-center gap-1.5">
                <IconShield size={16} className="text-[#0B6B4F]" />
                Timeline Riwayat Periode Pinjaman (Siklus 3 Bulan):
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {selectedLoan.periods.map((p) => (
                  <div
                    key={p.id}
                    className={`p-3 rounded-xl border ${
                      p.status === "ACTIVE"
                        ? "border-[#0B6B4F] bg-emerald-50/50"
                        : p.status === "EXTENDED"
                          ? "border-amber-300 bg-amber-50/50"
                          : "border-[#DCE3DE] bg-[#F8FAF7]"
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold mb-1">
                      <span>Periode {p.periodNumber}</span>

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

                    <div className="text-[#0B6B4F] font-semibold mt-1 tabular-nums">
                      Biaya Admin: Rp{p.adminFee.toLocaleString("id-ID")} (Lunas)
                    </div>

                    <div className="text-[10px] text-[#7A857F] mt-1">
                      {p.notes}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Jadwal Angsuran */}
            <div>
              <h3 className="font-bold text-sm text-[#17211C] mb-2">
                Tabel Cicilan Angsuran:
              </h3>

              <div className="overflow-x-auto max-h-48 overflow-y-auto border border-[#DCE3DE] rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAF7] border-b border-[#DCE3DE] sticky top-0">
                    <tr>
                      <th className="py-2 px-3">Bulan</th>
                      <th className="py-2 px-3">Jatuh Tempo</th>
                      <th className="py-2 px-3">Nominal</th>
                      <th className="py-2 px-3">Status</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#F0F3EF]">
                    {selectedLoan.installments.map((ins) => (
                      <tr key={ins.id}>
                        <td className="py-2 px-3 font-semibold">
                          Bulan ke-{ins.monthNumber}
                        </td>

                        <td className="py-2 px-3 text-[#526158]">
                          {ins.dueDate}
                        </td>

                        <td className="py-2 px-3 font-bold tabular-nums">
                          Rp{ins.amount.toLocaleString("id-ID")}
                        </td>

                        <td className="py-2 px-3">
                          <Badge
                            variant={
                              ins.status === "PAID" ? "success" : "neutral"
                            }
                            size="sm"
                          >
                            {ins.status === "PAID"
                              ? "Lunas"
                              : "Belum Dibayar"}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsDetailOpen(false)}
              >
                Tutup
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}