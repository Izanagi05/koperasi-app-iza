import { StatCard } from "@/components/ui/StatCard";
import { rp } from "@/utils/format";

interface Props {
  inventoryValue: number;
  totalItems: number;
  lowStockCount: number;
  monthlySales: number;
  draftCount: number;
}

export default function PersediaanStatCards({
  inventoryValue,
  totalItems,
  lowStockCount,
  monthlySales,
  draftCount,
}: Props) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Nilai Persediaan"
        value={rp(inventoryValue)}
        variant="highlight"
      />

      <StatCard
        label="Jenis Barang"
        value={`${totalItems} Item`}
      />

      <StatCard
        label="Stok Menipis"
        value={`${lowStockCount} Item`}
        subValue="Berdasarkan batas stok minimum"
      />

      <StatCard
        label="Penjualan Bulan Ini"
        value={rp(monthlySales)}
        subValue={`${draftCount} dokumen berstatus draft`}
      />
    </div>
  );
}