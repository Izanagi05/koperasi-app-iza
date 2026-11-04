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

export default function AdminPersediaanPenjualanDetailPage() {
  const { id } = useParams();
  const { stock, ops } = useModules();
  const [notice, notify] = useNotice();
  const [dialog, setDialog] = useState<"complete" | "cancel" | null>(null);
  const s = stock.sales.find((x) => x.id === id);
  if (!s) return <EmptyState title="Penjualan Tidak Ditemukan" action={<Link to={ROUTES.admin.persediaan.penjualan.root} className="text-[#0B6B4F] font-semibold text-sm">← Daftar penjualan</Link>} />;

  return (
    <>
      <div className="mb-4">{notice}</div>
      <DocumentDetail
        title="Penjualan" number={s.number} status={s.status} backTo={ROUTES.admin.persediaan.penjualan.root} backLabel="Daftar Penjualan" showCost
        meta={[["Tanggal", fmtDate(s.date)], ["Pembeli", s.buyerName], ["Jenis Pembeli", s.memberId ? "Anggota" : "Umum"], ["Dicatat oleh", s.recordedBy]]}
        lines={s.lines} total={s.total} financeTransactionId={s.financeTransactionId}
        actions={<>
          {s.status === "DRAFT" && <Button size="sm" variant="secondary" onClick={() => setDialog("complete")}>Serahkan Barang</Button>}
          {s.status === "DRAFT" && <Button size="sm" variant="danger" onClick={() => setDialog("cancel")}>Batalkan</Button>}
        </>}
        onPost={s.status === "COMPLETED" ? (acc) => { const r = ops.stock.postSale(s.id, acc); if (!r.ok) return r.message; notify("Penjualan diposting (kas, penjualan, HPP)."); } : undefined}
        postLabel="Posting Penjualan"
      />
      <ConfirmModal isOpen={dialog === "complete"} onClose={() => setDialog(null)} title="Serahkan Barang" message="Stok berkurang pada harga pokok rata-rata saat ini." confirmLabel="Serahkan" onConfirm={() => { const r = ops.stock.completeSale(s.id); if (!r.ok) return r.message; notify("Barang diserahkan, stok berkurang."); }} />
      <ConfirmModal isOpen={dialog === "cancel"} onClose={() => setDialog(null)} title="Batalkan Penjualan" danger message="Draf penjualan dibatalkan." confirmLabel="Batalkan" onConfirm={() => { const r = ops.stock.cancelSale(s.id); if (!r.ok) return r.message; notify("Penjualan dibatalkan."); }} />
    </>
  );
}
