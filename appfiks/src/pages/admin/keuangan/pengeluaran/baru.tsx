import { ROUTES } from "@/config/routes";
import TransaksiView from "@/components/finance/TransactionsView";

export default function AdminKeuanganPengeluaranBaruPage() {
  return (
    <TransaksiView
      direction="EXPENSE"
      title="Pengeluaran Operasional"
      description="Pengeluaran dicatat sebagai transaksi keuangan dengan kategori berkelompok beban."
      autoOpenCreate
      returnTo={ROUTES.admin.keuangan.pengeluaran.root}
    />
  );
}
