import { ROUTES } from "@/config/routes";
import TransactionsView from "@/components/finance/TransactionsView";

// Pencatatan transaksi memakai modal di atas daftar transaksi (bukan halaman terpisah).
export default function AdminKeuanganTransaksiBaruPage() {
  return <TransactionsView autoOpenCreate returnTo={ROUTES.admin.keuangan.transaksi.root} />;
}
