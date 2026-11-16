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
import { useAppDispatch } from "@/store/hooks";
import { cancelPersediaanSale, completePersediaanSale, postPersediaanSale } from "@/store/slices/persediaanSlice";

export default function AdminPersediaanPenjualanDetailPage() {
  const { id } = useParams();
  const { persediaan } = useModules();
  const dispatch = useAppDispatch();
  const [notice, notify] = useNotice();
  const [dialog, setDialog] = useState<"complete" | "cancel" | null>(null);
  const safeSales = Array.isArray(persediaan.sales) ? persediaan.sales : [];
  const s = safeSales.find((x) => String(x.id) === String(id));
  if (!s) return <EmptyState title="Penjualan Tidak Ditemukan" action={<Link to={ROUTES.admin.persediaan.penjualan.root} className="text-[#09A46E] font-semibold text-sm">← Daftar penjualan</Link>} />;

  return (
    <>
      <div className="mb-4">{notice}</div>
      <DocumentDetail
        title="Penjualan" number={s.number} status={s.status} backTo={ROUTES.admin.persediaan.penjualan.root} backLabel="Daftar Penjualan" showCost
        meta={[["Tanggal", fmtDate(s.date)], ["Pembeli", s.buyerName], ["Jenis Pembeli", s.memberId ? "Anggota" : "Umum"], ["Dicatat oleh", s.recordedBy]]}
        lines={s.lines} total={s.total} keuanganTransaksiId={s.financeTransactionId}
        actions={<>
          {s.status === "DRAFT" && <Button size="sm" variant="secondary" onClick={() => setDialog("complete")}>Serahkan Barang</Button>}
          {s.status === "DRAFT" && <Button size="sm" variant="danger" onClick={() => setDialog("cancel")}>Batalkan</Button>}
        </>}
        onPost={s.status === "COMPLETED" ? async (accountId) => { try { await dispatch(postPersediaanSale({ id: s.id, cashBankAccountId: accountId })).unwrap(); notify("Penjualan diposting (kas, penjualan, HPP)."); } catch (error) { return typeof error === "string" ? error : "Gagal memposting penjualan."; } } : undefined}
        postLabel="Posting Penjualan"
      />
      <ConfirmModal isOpen={dialog === "complete"} onClose={() => setDialog(null)} title="Serahkan Barang" message="Stok berkurang pada harga pokok rata-rata saat ini." confirmLabel="Serahkan" onConfirm={async () => { try { await dispatch(completePersediaanSale(s.id)).unwrap(); notify("Barang diserahkan, stok berkurang."); } catch (error) { return typeof error === "string" ? error : "Gagal menyerahkan barang."; } }} />
      <ConfirmModal isOpen={dialog === "cancel"} onClose={() => setDialog(null)} title="Batalkan Penjualan" danger message="Draf penjualan dibatalkan." confirmLabel="Batalkan" onConfirm={async () => { try { await dispatch(cancelPersediaanSale(s.id)).unwrap(); notify("Penjualan dibatalkan."); } catch (error) { return typeof error === "string" ? error : "Gagal membatalkan penjualan."; } }} />
    </>
  );
}
