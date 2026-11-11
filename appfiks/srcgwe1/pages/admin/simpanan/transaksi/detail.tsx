import { useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import SimpananTransaksiView from "@/components/savings/SavingsTransactionsView";

// Detail transaksi simpanan berupa modal; URL tetap dapat dibagikan.
export default function AdminSimpananTransaksiDetailPage() {
  const { id } = useParams();
  return <SimpananTransaksiView openDetailId={id} returnTo={ROUTES.admin.simpanan.transaksi.root} />;
}
