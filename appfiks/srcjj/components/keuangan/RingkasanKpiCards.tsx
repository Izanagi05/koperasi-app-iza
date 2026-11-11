import { StatCard } from "@/components/ui/StatCard";
import { Button } from "@/components/ui/Button";
import { rp } from "@/utils/format";
import type { KeuanganOverview } from "@/services/api/keuanganApi";

const IconRefresh = ({ size = 16, className = "" }: { size?: number; className?: string }) => (
  <svg
    className={className}
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.5}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
  </svg>
);

interface Props {
  overview?: KeuanganOverview | null;
  computedKasBank?: number;
  computedSimpanan?: number;
  computedPiutang?: number;
  computedPendapatan?: number;
  computedBeban?: number;
  isLoading?: boolean;
  onRefresh?: () => void;
}

export const RingkasanKpiCards = ({
  overview,
  computedKasBank = 0,
  computedSimpanan = 0,
  computedPiutang = 0,
  computedPendapatan = 0,
  computedBeban = 0,
  isLoading = false,
  onRefresh,
}: Props) => {
  const totalAset = overview?.totalAset ?? (computedKasBank + computedPiutang);
  const saldoKas = overview?.saldoKas ?? computedKasBank;
  const totalSimpanan = overview?.totalSimpanan ?? computedSimpanan;
  const totalPiutang = overview?.totalPiutang ?? computedPiutang;
  const totalBukuAset = (overview as any)?.totalNilaiBukuAset ?? 0;
  const nilaiPersediaan = (overview as any)?.nilaiPersediaan ?? 0;
  const totalPendapatan = (overview as any)?.totalPendapatan ?? computedPendapatan;
  const totalBeban = (overview as any)?.totalBeban ?? computedBeban;
  const shuBerjalan = (overview as any)?.shuBerjalan ?? (totalPendapatan - totalBeban);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-[#17211C]">Ikhtisar Keuangan Real-Time</h2>
          <p className="text-xs text-[#526158]">Posisi likuiditas kas/bank, aset, piutang, dan simpanan koperasi</p>
        </div>
        {onRefresh && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onRefresh}
            disabled={isLoading}
            className="flex items-center gap-1.5 text-xs"
          >
            <IconRefresh size={14} className={isLoading ? "animate-spin" : ""} />
            {isLoading ? "Menyinkronkan..." : "Sinkronkan Data"}
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Aset Koperasi"
          value={rp(totalAset)}
          variant="highlight"
          subValue="Kas, Bank, Piutang & Aset Tetap"
        />
        <StatCard
          label="Saldo Kas & Bank (Likuiditas)"
          value={rp(saldoKas)}
          subValue="Siap digunakan untuk operasional"
        />
        <StatCard
          label="Total Simpanan Anggota"
          value={rp(totalSimpanan)}
          subValue="Pokok, Wajib & Sukarela"
        />
        <StatCard
          label="Sisa Piutang Pinjaman"
          value={rp(totalPiutang)}
          subValue={`${overview?.activeLoansCount ?? 0} pinjaman berjalan`}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Nilai Buku Aset Tetap"
          value={rp(totalBukuAset)}
          subValue="Inventaris setelah penyusutan"
        />
        <StatCard
          label="Nilai Persediaan Dagang"
          value={rp(nilaiPersediaan)}
          subValue="Stok unit usaha aktif"
        />
        <StatCard
          label="Pendapatan vs Beban Berjalan"
          value={rp(totalPendapatan)}
          subValue={`Beban tercatat ${rp(totalBeban)}`}
        />
        <StatCard
          label="Estimasi SHU Berjalan"
          value={rp(shuBerjalan)}
          variant={shuBerjalan >= 0 ? "default" : "highlight"}
          subValue="Sebelum pajak & alokasi akhir tahun"
        />
      </div>
    </div>
  );
};
export default RingkasanKpiCards;
