import TransaksiView from "@/components/finance/TransactionsView";

export default function AdminKeuanganPemasukanPage() {
  return <TransaksiView direction="INCOME" title="Pemasukan" description="Seluruh penerimaan kas/bank: simpanan, pengembalian pokok, jasa pinjaman, penjualan, bunga bank." />;
}
