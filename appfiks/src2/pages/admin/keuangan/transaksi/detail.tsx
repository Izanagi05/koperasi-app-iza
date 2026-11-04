import { useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import TransactionsView from "@/components/finance/TransactionsView";

// Detail transaksi berupa modal (datanya ringkas), URL tetap dapat dibagikan.
export default function AdminKeuanganTransaksiDetailPage() {
  const { id } = useParams();
  return <TransactionsView openDetailId={id} returnTo={ROUTES.admin.keuangan.transaksi.root} />;
}
