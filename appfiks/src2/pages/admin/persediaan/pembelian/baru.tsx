import { ROUTES } from "@/config/routes";
import PurchasesView from "@/components/stock/PurchasesView";

export default function AdminPersediaanPembelianBaruPage() {
  return <PurchasesView autoOpenCreate returnTo={ROUTES.admin.persediaan.pembelian.root} />;
}
