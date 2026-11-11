import { useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import PaymentsView from "@/components/loans/PaymentsView";

export default function AdminPinjamanPembayaranDetailPage() {
  const { id } = useParams();
  return <PaymentsView openDetailId={id} returnTo={ROUTES.admin.pinjaman.pembayaran.root} />;
}
