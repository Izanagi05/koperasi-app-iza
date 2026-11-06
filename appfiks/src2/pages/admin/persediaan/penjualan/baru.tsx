import { ROUTES } from "@/config/routes";
import SalesView from "@/components/stock/SalesView";

export default function AdminPersediaanPenjualanBaruPage() {
  return <SalesView autoOpenCreate returnTo={ROUTES.admin.persediaan.penjualan.root} />;
}
