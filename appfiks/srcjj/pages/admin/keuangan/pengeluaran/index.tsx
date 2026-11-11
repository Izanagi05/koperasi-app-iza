import TransaksiView from "@/components/finance/TransactionsView";

export default function AdminKeuanganPengeluaranIndexPage() {
  return (
    <TransaksiView
      direction="EXPENSE"
      title="Pengeluaran Operasional"
      description="Pengeluaran dicatat sebagai transaksi keuangan dengan kategori berkelompok beban."
    />
  );
}
