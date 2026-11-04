import { useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import SavingsTransactionsView from "@/components/savings/SavingsTransactionsView";

// Detail transaksi simpanan berupa modal; URL tetap dapat dibagikan.
export default function AdminSimpananTransaksiDetailPage() {
  const { id } = useParams();
  return <SavingsTransactionsView openDetailId={id} returnTo={ROUTES.admin.simpanan.transaksi.root} />;
}
