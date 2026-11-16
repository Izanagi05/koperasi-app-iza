import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import PageHeader, { Card } from "@/components/common/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import ConfirmModal from "@/components/common/ConfirmModal";
import JournalFormModal from "@/components/accounting/JournalFormModal";
import { useNotice } from "@/hooks/useNotice";
import { fmtDate, rp } from "@/utils/format";
import { useAppDispatch } from "@/store/hooks";
import { cancelGeneralJournal, postGeneralJournal } from "@/store/slices/akuntansiSlice";

export default function AdminAkuntansiJurnalDetailPage() {
  const { id } = useParams();
  const { akuntansi, can } = useModules();
  const dispatch = useAppDispatch();
  const [notice, notify] = useNotice();
  const [edit, setEdit] = useState(false);
  const [dialog, setDialog] = useState<"post" | "cancel" | null>(null);

  const safeJournals = Array.isArray(akuntansi.journals) ? akuntansi.journals : [];
  const safePeriods = Array.isArray(akuntansi.periods) ? akuntansi.periods : [];
  const safeAccounts = Array.isArray(akuntansi.accounts) ? akuntansi.accounts : [];

  const j = safeJournals.find((x) => String(x.id) === String(id));
  if (!j) return <EmptyState title="Jurnal Tidak Ditemukan" description="Jurnal mungkin sudah dihapus atau ID salah." action={<Link to={ROUTES.admin.akuntansi.jurnal.root} className="text-[#09A46E] font-semibold text-sm">← Kembali ke daftar jurnal</Link>} />;

  const canEdit = can("accounting.manage");
  const period = safePeriods.find((p) => String(p.id) === String(j.accountingPeriodId));
  const nameOf = (aid: string) => safeAccounts.find((a) => String(a.id) === String(aid));

  return (
    <div className="space-y-6">
      <PageHeader title={`Jurnal ${j.number}`} description={j.description}
        actions={<>
          <Link to={ROUTES.admin.akuntansi.jurnal.root} className="text-xs font-semibold text-[#526158] hover:text-[#17211C]">← Daftar Jurnal</Link>
          {canEdit && j.status === "DRAFT" && <Button variant="secondary" size="sm" onClick={() => setEdit(true)}>Ubah</Button>}
          {canEdit && j.status === "DRAFT" && <Button size="sm" onClick={() => setDialog("post")}>Posting</Button>}
          {canEdit && j.status !== "CANCELLED" && !j.financeTransactionId && <Button variant="danger" size="sm" onClick={() => setDialog("cancel")}>Batalkan</Button>}
        </>} />
      {notice}
      <Card>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <Info label="Tanggal" value={fmtDate(j.date)} />
          <Info label="Periode" value={period?.name ?? "-"} />
          <Info label="Status" value={<StatusBadge status={j.status} />} />
          <Info label="Dibuat oleh" value={j.createdBy} />
          <Info label="Diposting oleh" value={j.postedBy ?? "-"} />
          <Info label="Waktu posting" value={j.postedAt ?? "-"} />
          <Info label="Sumber" value={j.financeTransactionId ? `Transaksi kas ${j.financeTransactionId}` : "Jurnal manual / sistem"} />
        </div>
      </Card>
      <Card title="Baris Jurnal">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead><tr className="border-b border-[#DCE3DE] text-[#7A857F] uppercase tracking-wider text-[10px]"><th className="py-2 text-left font-medium">Akun</th><th className="text-left font-medium">Keterangan</th><th className="text-right font-medium">Debit</th><th className="text-right font-medium">Kredit</th></tr></thead>
            <tbody className="divide-y divide-[#F0F3EF]">
              {j.lines.map((l, i) => (
                <tr key={l.id ?? i}>
                  <td className="py-2.5"><span className="font-mono text-[#09A46E] font-semibold">{nameOf(l.accountingAccountId)?.code}</span> <span className={`font-medium ${l.credit > 0 ? "pl-6" : ""}`}>{nameOf(l.accountingAccountId)?.name ?? l.accountingAccountId}</span></td>
                  <td className="text-[#526158]">{l.description ?? ""}</td>
                  <td className="text-right tabular-nums">{l.debit ? rp(l.debit) : ""}</td>
                  <td className="text-right tabular-nums">{l.credit ? rp(l.credit) : ""}</td>
                </tr>
              ))}
            </tbody>
            <tfoot><tr className="font-bold border-t border-[#DCE3DE]"><td colSpan={2} className="pt-3">Total</td><td className="pt-3 text-right tabular-nums">{rp(j.totalDebit)}</td><td className="pt-3 text-right tabular-nums">{rp(j.totalCredit)}</td></tr></tfoot>
          </table>
        </div>
      </Card>

      <JournalFormModal isOpen={edit} onClose={() => setEdit(false)} journal={j} onSaved={() => notify("Draf diperbarui.")} />
      <ConfirmModal isOpen={dialog === "post"} onClose={() => setDialog(null)} title="Posting Jurnal" message="Jurnal yang diposting tidak dapat diubah, hanya dapat dibatalkan dengan alasan. Lanjutkan?" confirmLabel="Posting"
        onConfirm={async () => { try { await dispatch(postGeneralJournal(j.id)).unwrap(); notify("Jurnal diposting."); } catch (error) { return typeof error === "string" ? error : "Gagal memposting jurnal."; } }} />
      <ConfirmModal isOpen={dialog === "cancel"} onClose={() => setDialog(null)} title="Batalkan Jurnal" danger askReason message="Pembatalan dicatat pada audit log. Jurnal tidak dihapus." confirmLabel="Batalkan Jurnal"
        onConfirm={async (reason) => { try { await dispatch(cancelGeneralJournal({ id: j.id, reason })).unwrap(); notify("Jurnal dibatalkan."); } catch (error) { return typeof error === "string" ? error : "Gagal membatalkan jurnal."; } }} />
    </div>
  );
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (<div><div className="text-[11px] text-[#7A857F] uppercase tracking-wide font-semibold mb-0.5">{label}</div><div className="font-semibold text-[#17211C]">{value}</div></div>);
}
