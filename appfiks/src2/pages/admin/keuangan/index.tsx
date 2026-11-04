import { useState } from "react";
import { useApp } from "@/context/AppContext";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import {
  IconPrinter,
  IconFileText,
} from "@/components/ui/Icons";
import { COOPERATIVE_INFO } from "@/config/constants/rules";

export default function AdminKeuanganIndexPage() {
  const {
    members,
    loans,
    savings,
    getCooperativeFinancialOverview,
  } = useApp();

  const [selectedReport, setSelectedReport] = useState<
    "NERACA" | "PINJAMAN" | "SIMPANAN"
  >("NERACA");

  const overview = getCooperativeFinancialOverview();

  const activeMembers = members.filter(
    (m) => m.status === "ACTIVE",
  );

  const totalSimpananPokok = savings
    .filter((s) => s.type === "POKOK")
    .reduce((a, b) => a + b.amount, 0);

  const totalSimpananWajib = savings
    .filter((s) => s.type === "WAJIB")
    .reduce((a, b) => a + b.amount, 0);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-[#17211C] tracking-tight">
            Laporan Keuangan & Akuntabilitas
          </h1>

          <p className="text-xs sm:text-sm text-[#526158] mt-0.5">
            Laporan resmi posisi keuangan, portofolio pinjaman, dan
            rekonsiliasi simpanan untuk rapat pengurus dan RAT.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          {/* Report Type Selector */}
          <div className="flex items-center gap-1 bg-[#F8FAF7] p-1 rounded-xl border border-[#DCE3DE] text-xs">
            <button
              type="button"
              onClick={() => setSelectedReport("NERACA")}
              className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
                selectedReport === "NERACA"
                  ? "bg-white text-[#17211C] font-semibold shadow-xs"
                  : "text-[#526158] hover:text-[#17211C]"
              }`}
            >
              Neraca Koperasi
            </button>

            <button
              type="button"
              onClick={() => setSelectedReport("PINJAMAN")}
              className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
                selectedReport === "PINJAMAN"
                  ? "bg-white text-[#17211C] font-semibold shadow-xs"
                  : "text-[#526158] hover:text-[#17211C]"
              }`}
            >
              Rekap Pinjaman
            </button>

            <button
              type="button"
              onClick={() => setSelectedReport("SIMPANAN")}
              className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
                selectedReport === "SIMPANAN"
                  ? "bg-white text-[#17211C] font-semibold shadow-xs"
                  : "text-[#526158] hover:text-[#17211C]"
              }`}
            >
              Rekap Simpanan
            </button>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handlePrint}
            className="flex items-center gap-1.5"
          >
            <IconPrinter size={16} />
            Cetak / Ekspor PDF
          </Button>
        </div>
      </div>

      {/* Report Container */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#DCE3DE] shadow-xs space-y-6">
        {/* Letterhead */}
        <div className="border-b border-[#DCE3DE] pb-5 text-center sm:text-left flex flex-col sm:flex-row justify-between items-center gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#17211C] tracking-tight">
              {COOPERATIVE_INFO.NAME}
            </h2>

            <p className="text-xs text-[#526158] mt-0.5">
              {COOPERATIVE_INFO.ADDRESS}
            </p>

            <p className="text-[11px] text-[#7A857F]">
              SK Kemenkumham: {COOPERATIVE_INFO.LEGAL_NUMBER}
            </p>
          </div>

          <div className="text-right text-xs text-[#526158]">
            <div>
              Periode Laporan:{" "}
              <strong>Tahun Berjalan 2026</strong>
            </div>

            <div>
              Dicetak pada:{" "}
              {new Date().toLocaleDateString("id-ID", {
                dateStyle: "long",
              })}
            </div>

            <div className="text-[10px] text-emerald-800 font-semibold mt-1">
              STATUS: LAPORAN RESMI KOPERASI
            </div>
          </div>
        </div>

        {/* 1. NERACA KOPERASI */}
        {selectedReport === "NERACA" && (
          <div className="space-y-6">
            <h3 className="font-bold text-base text-[#17211C] flex items-center gap-2">
              <IconFileText
                size={18}
                className="text-[#0B6B4F]"
              />
              Laporan Posisi Keuangan (Neraca Saldo)
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Sisi Aktiva (Aset) */}
              <div className="rounded-xl border border-[#DCE3DE] p-5 bg-[#F8FAF7] space-y-3">
                <div className="font-bold text-sm text-[#0B6B4F] border-b border-[#DCE3DE] pb-2 flex justify-between">
                  <span>A. AKTIVA / ASET KOPERASI</span>

                  <span className="text-xs text-[#7A857F]">
                    DEBIT
                  </span>
                </div>

                <div className="flex justify-between text-xs text-[#526158]">
                  <span>1. Kas Tunai & Rekening Bank:</span>

                  <span className="font-semibold text-[#17211C] tabular-nums">
                    Rp{overview.saldoKas.toLocaleString("id-ID")}
                  </span>
                </div>

                <div className="flex justify-between text-xs text-[#526158]">
                  <span>2. Piutang Pinjaman Anggota (Pokok):</span>

                  <span className="font-semibold text-[#17211C] tabular-nums">
                    Rp{overview.totalPiutang.toLocaleString("id-ID")}
                  </span>
                </div>

                <div className="border-t border-[#DCE3DE] pt-3 flex justify-between font-bold text-sm text-[#17211C]">
                  <span>TOTAL ASET KOPERASI:</span>

                  <span className="text-[#0B6B4F] tabular-nums text-base">
                    Rp{overview.totalAset.toLocaleString("id-ID")}
                  </span>
                </div>
              </div>

              {/* Sisi Pasiva (Kewajiban & Ekuitas) */}
              <div className="rounded-xl border border-[#DCE3DE] p-5 bg-[#F8FAF7] space-y-3">
                <div className="font-bold text-sm text-[#064E3B] border-b border-[#DCE3DE] pb-2 flex justify-between">
                  <span>B. PASIVA / MODAL ANGGOTA</span>

                  <span className="text-xs text-[#7A857F]">
                    KREDIT
                  </span>
                </div>

                <div className="flex justify-between text-xs text-[#526158]">
                  <span>
                    1. Simpanan Pokok Anggota ({activeMembers.length} Org):
                  </span>

                  <span className="font-semibold text-[#17211C] tabular-nums">
                    Rp{totalSimpananPokok.toLocaleString("id-ID")}
                  </span>
                </div>

                <div className="flex justify-between text-xs text-[#526158]">
                  <span>2. Simpanan Wajib Rutin:</span>

                  <span className="font-semibold text-[#17211C] tabular-nums">
                    Rp{totalSimpananWajib.toLocaleString("id-ID")}
                  </span>
                </div>

                <div className="flex justify-between text-xs text-[#526158]">
                  <span>3. Akumulasi Pendapatan Administrasi:</span>

                  <span className="font-semibold text-[#17211C] tabular-nums">
                    Rp{overview.pendapatanAdmin.toLocaleString("id-ID")}
                  </span>
                </div>

                <div className="border-t border-[#DCE3DE] pt-3 flex justify-between font-bold text-sm text-[#17211C]">
                  <span>TOTAL MODAL & SIMPANAN:</span>

                  <span className="text-[#064E3B] tabular-nums text-base">
                    Rp{overview.totalSimpanan.toLocaleString("id-ID")}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. REKAP PINJAMAN */}
        {selectedReport === "PINJAMAN" && (
          <div className="space-y-4">
            <h3 className="font-bold text-base text-[#17211C] flex items-center gap-2">
              <IconFileText
                size={18}
                className="text-[#0B6B4F]"
              />
              Rekapitulasi Portofolio Pinjaman Anggota
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#DCE3DE] bg-[#F8FAF7]">
                    <th className="py-2.5 px-3 font-medium">
                      No. Pinjaman
                    </th>
                    <th className="py-2.5 px-3 font-medium">
                      Nama Anggota
                    </th>
                    <th className="py-2.5 px-3 font-medium">
                      Pokok Pinjaman
                    </th>
                    <th className="py-2.5 px-3 font-medium">
                      Tenor
                    </th>
                    <th className="py-2.5 px-3 font-medium">
                      Biaya Admin
                    </th>
                    <th className="py-2.5 px-3 font-medium">
                      Sisa Piutang
                    </th>
                    <th className="py-2.5 px-3 font-medium">
                      Status
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F0F3EF]">
                  {loans.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2.5 px-3 font-mono font-semibold text-[#0B6B4F]">
                        {l.loanNumber}
                      </td>

                      <td className="py-2.5 px-3 font-medium text-[#17211C]">
                        {l.memberName}
                      </td>

                      <td className="py-2.5 px-3 font-semibold tabular-nums">
                        Rp{l.principalAmount.toLocaleString("id-ID")}
                      </td>

                      <td className="py-2.5 px-3 text-[#526158]">
                        {l.tenorMonths} Bulan
                      </td>

                      <td className="py-2.5 px-3 tabular-nums">
                        Rp{l.totalAdminFees.toLocaleString("id-ID")}
                      </td>

                      <td className="py-2.5 px-3 font-bold text-[#17211C] tabular-nums">
                        Rp{l.remainingBalance.toLocaleString("id-ID")}
                      </td>

                      <td className="py-2.5 px-3">
                        <Badge
                          variant={
                            l.status === "ACTIVE"
                              ? "success"
                              : l.status === "EXTENDED"
                                ? "warning"
                                : "neutral"
                          }
                          size="sm"
                        >
                          {l.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. REKAP SIMPANAN */}
        {selectedReport === "SIMPANAN" && (
          <div className="space-y-4">
            <h3 className="font-bold text-base text-[#17211C] flex items-center gap-2">
              <IconFileText
                size={18}
                className="text-[#0B6B4F]"
              />
              Rekapitulasi Tabungan per Anggota Aktif
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#DCE3DE] bg-[#F8FAF7]">
                    <th className="py-2.5 px-3 font-medium">
                      No. Anggota
                    </th>
                    <th className="py-2.5 px-3 font-medium">
                      Nama Anggota
                    </th>
                    <th className="py-2.5 px-3 font-medium">NIK</th>
                    <th className="py-2.5 px-3 font-medium">
                      Simpanan Pokok
                    </th>
                    <th className="py-2.5 px-3 font-medium">
                      Simpanan Wajib
                    </th>
                    <th className="py-2.5 px-3 font-medium text-right">
                      Total Tabungan
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F0F3EF]">
                  {activeMembers.map((m) => {
                    const memberSavings = savings.filter(
                      (s) => s.memberId === m.id,
                    );

                    const pokok = memberSavings
                      .filter((s) => s.type === "POKOK")
                      .reduce((a, b) => a + b.amount, 0);

                    const wajib = memberSavings
                      .filter((s) => s.type === "WAJIB")
                      .reduce((a, b) => a + b.amount, 0);

                    return (
                      <tr key={m.id}>
                        <td className="py-2.5 px-3 font-mono font-semibold text-[#0B6B4F]">
                          {m.memberNumber}
                        </td>

                        <td className="py-2.5 px-3 font-medium text-[#17211C]">
                          {m.fullName}
                        </td>

                        <td className="py-2.5 px-3 font-mono text-[#526158]">
                          {m.nik}
                        </td>

                        <td className="py-2.5 px-3 font-semibold tabular-nums">
                          Rp{pokok.toLocaleString("id-ID")}
                        </td>

                        <td className="py-2.5 px-3 font-semibold tabular-nums">
                          Rp{wajib.toLocaleString("id-ID")}
                        </td>

                        <td className="py-2.5 px-3 text-right font-bold text-[#0B6B4F] tabular-nums">
                          Rp{(pokok + wajib).toLocaleString("id-ID")}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Lembar Pengesahan Pengurus & Pengawas (RAT Signature Section) */}
        <div className="pt-8 border-t border-[#DCE3DE]">
          <div className="text-center text-xs text-[#7A857F] mb-6">
            Ditetapkan dan disahkan dalam Rapat Anggota Tahunan (RAT) /
            Rapat Pleno Pengurus
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 text-center text-xs">
            <div>
              <div className="text-[#7A857F] text-[11px]">
                Ketua Koperasi,
              </div>

              <div className="h-16 flex items-end justify-center font-bold text-[#17211C]">
                ( Ir. Bambang S. )
              </div>

              <div className="text-[10px] text-[#7A857F] border-t border-stone-300 pt-1">
                Ketua Pengurus
              </div>
            </div>

            <div>
              <div className="text-[#7A857F] text-[11px]">
                Sekretaris,
              </div>

              <div className="h-16 flex items-end justify-center font-bold text-[#17211C]">
                ( Siti Rahma, S.E. )
              </div>

              <div className="text-[10px] text-[#7A857F] border-t border-stone-300 pt-1">
                Sekretariat
              </div>
            </div>

            <div>
              <div className="text-[#7A857F] text-[11px]">
                Bendahara,
              </div>

              <div className="h-16 flex items-end justify-center font-bold text-[#17211C]">
                ( Ahmad Dahlan, S.Ak. )
              </div>

              <div className="text-[10px] text-[#7A857F] border-t border-stone-300 pt-1">
                Pengelola Kas
              </div>
            </div>

            <div>
              <div className="text-[#7A857F] text-[11px]">
                Badan Pengawas,
              </div>

              <div className="h-16 flex items-end justify-center font-bold text-[#17211C]">
                ( Hendra Wijaya )
              </div>

              <div className="text-[10px] text-[#7A857F] border-t border-stone-300 pt-1">
                Ketua Pengawas
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}