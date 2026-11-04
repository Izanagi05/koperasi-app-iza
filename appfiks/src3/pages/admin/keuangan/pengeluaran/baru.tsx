import { ROUTES } from "@/config/routes";
import ExpensesView from "@/components/finance/ExpensesView";

export default function AdminKeuanganPengeluaranBaruPage() {
  return <ExpensesView autoOpenCreate returnTo={ROUTES.admin.keuangan.pengeluaran.root} />;
}
