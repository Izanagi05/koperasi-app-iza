import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import ConfirmModal from "@/components/common/ConfirmModal";
import DocumentDetail from "@/components/stock/DocumentDetail";
import { useNotice } from "@/hooks/useNotice";
import { fmtDate } from "@/utils/format";
import { useAppDispatch } from "@/store/hooks";
import { cancelPersediaanPurchase, fetchPersediaanPurchases, postPersediaanPurchase, receivePersediaanPurchase } from "@/store/slices/persediaanSlice";

export default function AdminPersediaanPembelianDetailPage() {
  const { id } = useParams();
  const { persediaan } = useModules();
  const dispatch = useAppDispatch();
  const [notice, notify] = useNotice();
  const [dialog, setDialog] = useState<"receive" | "cancel" | null>(null);

  useEffect(() => {
    void dispatch(fetchPersediaanPurchases());
  }, [dispatch]);

  const safePurchases = Array.isArray(persediaan.purchases) ? persediaan.purchases : [];
  const p = safePurchases.find((x) => String(x.id) === String(id));
  if (!p) {
    if (persediaan.loadingPurchases || (!persediaan.purchasesLoaded && !persediaan.error)) {
      return <div className="py-10 text-center text-sm text-gray-500">Memuat data pembelian...</div>;
    }
    return <EmptyState title="Pembelian Tidak Ditemukan" action={<Link to={ROUTES.admin.persediaan.pembelian.root} className="text-[#09A46E] font-semibold text-sm">← Daftar pembelian</Link>} />;
  }

  return (
    <>
      <div className="mb-4">{notice}</div>
      <DocumentDetail
        title="Pembelian" number={p.number} status={p.status}
        backTo={ROUTES.admin.persediaan.pembelian.root} backLabel="Daftar Pembelian"
        meta={[["Tanggal", fmtDate(p.date)], ["Pemasok", p.supplierName], ["No. Faktur", p.invoiceNumber ?? "-"], ["Dicatat oleh", p.recordedBy]]}
        lines={p.lines} total={p.total} keuanganTransaksiId={p.financeTransactionId}
        actions={<>
          {p.status === "DRAFT" && <Button size="sm" variant="secondary" onClick={() => setDialog("receive")}>Terima Barang</Button>}
          {p.status === "DRAFT" && <Button size="sm" variant="danger" onClick={() => setDialog("cancel")}>Batalkan</Button>}
        </>}
        onPost={p.status === "RECEIVED" ? async (accountId) => {
          try {
            await dispatch(postPersediaanPurchase({ id: p.id, cashBankAccountId: accountId })).unwrap();
            notify("Pembelian diposting ke kas dan jurnal.");
          } catch (error) {
            return typeof error === "string" ? error : "Gagal memposting pembelian.";
          }
        } : undefined}
        postLabel="Posting Pembelian"
      />
      <ConfirmModal isOpen={dialog === "receive"} onClose={() => setDialog(null)} title="Terima Barang" message="Stok bertambah dan harga pokok rata-rata dihitung ulang. Setelah ini dokumen tidak dapat dibatalkan." confirmLabel="Terima"
        onConfirm={async () => {
          try {
            await dispatch(receivePersediaanPurchase(p.id)).unwrap();
            notify("Barang diterima, stok diperbarui.");
          } catch (caught) {
            return typeof caught === "string" ? caught : "Gagal menerima barang.";
          }
        }} />
      <ConfirmModal isOpen={dialog === "cancel"} onClose={() => setDialog(null)} title="Batalkan Pembelian" danger message="Draf pembelian dibatalkan." confirmLabel="Batalkan"
        onConfirm={async () => {
          try {
            await dispatch(cancelPersediaanPurchase(p.id)).unwrap();
            notify("Pembelian dibatalkan.");
          } catch (error) {
            return typeof error === "string" ? error : "Gagal membatalkan pembelian.";
          }
        }} />
    </>
  );
}