import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import ConfirmModal from "@/components/common/ConfirmModal";
import DocumentDetail from "@/components/stock/DocumentDetail";
import { useNotice } from "@/hooks/useNotice";
import { fmtDate } from "@/utils/format";

export default function AdminPersediaanPembelianDetailPage() {
  const { id } = useParams();
  const { stock, ops } = useModules();
  const [notice, notify] = useNotice();
  const [dialog, setDialog] = useState<"receive" | "cancel" | null>(null);
  const p = stock.purchases.find((x) => x.id === id);
  if (!p) return <EmptyState title="Pembelian Tidak Ditemukan" action={<Link to={ROUTES.admin.persediaan.pembelian.root} className="text-[#0B6B4F] font-semibold text-sm">← Daftar pembelian</Link>} />;

  return (
    <>
      <div className="mb-4">{notice}</div>
      <DocumentDetail
        title="Pembelian" number={p.number} status={p.status} backTo={ROUTES.admin.persediaan.pembelian.root} backLabel="Daftar Pembelian"
        meta={[["Tanggal", fmtDate(p.date)], ["Pemasok", p.supplierName], ["No. Faktur", p.invoiceNumber ?? "-"], ["Dicatat oleh", p.recordedBy]]}
        lines={p.lines} total={p.total} financeTransactionId={p.financeTransactionId}
        actions={<>
          {p.status === "DRAFT" && <Button size="sm" variant="secondary" onClick={() => setDialog("receive")}>Terima Barang</Button>}
          {p.status === "DRAFT" && <Button size="sm" variant="danger" onClick={() => setDialog("cancel")}>Batalkan</Button>}
        </>}
        onPost={p.status === "RECEIVED" ? (acc) => { const r = ops.stock.postPurchase(p.id, acc); if (!r.ok) return r.message; notify("Pembelian diposting ke kas dan jurnal."); } : undefined}
        postLabel="Posting Pembelian"
      />
      <ConfirmModal isOpen={dialog === "receive"} onClose={() => setDialog(null)} title="Terima Barang" message="Stok bertambah dan harga pokok rata-rata dihitung ulang. Setelah ini dokumen tidak dapat dibatalkan." confirmLabel="Terima" onConfirm={() => { const r = ops.stock.receivePurchase(p.id); if (!r.ok) return r.message; notify("Barang diterima, stok diperbarui."); }} />
      <ConfirmModal isOpen={dialog === "cancel"} onClose={() => setDialog(null)} title="Batalkan Pembelian" danger message="Draf pembelian dibatalkan." confirmLabel="Batalkan" onConfirm={() => { const r = ops.stock.cancelPurchase(p.id); if (!r.ok) return r.message; notify("Pembelian dibatalkan."); }} />
    </>
  );
}
