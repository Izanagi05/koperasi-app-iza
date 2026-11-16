import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import PageHeader, { Card } from "@/components/common/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import { Field, FormError, SelectInput } from "@/components/common/Field";
import { cashBalance } from "@/services/ops/financeOps";
import { ROUTES } from "@/config/routes";
import { fmtDate, rp } from "@/utils/format";
import type { MerchandiseDocumentLine } from "@/types/cooperative-modules";

/** Halaman rincian dokumen pembelian/penjualan (datanya banyak, jadi berupa halaman). */
export default function DocumentDetail({
  title, backTo, backLabel, number, status, meta, lines, total, showCost, actions, keuanganTransaksiId,
  onPost, postLabel,
}: {
  title: string; backTo: string; backLabel: string; number: string; status: string; meta: Array<[string, ReactNode]>;
  lines: MerchandiseDocumentLine[]; total: number; showCost?: boolean; actions?: ReactNode; keuanganTransaksiId?: string;
  /** Pemilihan kas/bank + posting. Mengembalikan pesan galat bila gagal. */
  onPost?: (cashBankAccountId: string) => string | void | Promise<string | void>; postLabel?: string;
}) {
  const { persediaan, keuangan, akuntansi, can } = useModules();
  const [postOpen, setPostOpen] = useState(false);
  const [acc, setAcc] = useState("");
  const [error, setError] = useState("");
  const safeLines = Array.isArray(lines) ? lines : [];
  const itemOf = (id: string) => persediaan.items.find((i) => i.id === id);
  const journals = keuanganTransaksiId ? akuntansi.journals.filter((j) => j.financeTransactionId === keuanganTransaksiId) : [];
  const cogs = safeLines.reduce((s, l) => s + (l.subtotalCostOfGoods ?? 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader title={`${title} ${number}`} description={`Status dokumen: ${status}`} actions={<>
        <Link to={backTo} className="text-xs font-semibold text-[#526158] hover:text-[#17211C]">← {backLabel}</Link>
        {can("stock.manage") && actions}
        {can("stock.manage") && onPost && <Button size="sm" onClick={() => { setError(""); setPostOpen(true); }}>{postLabel ?? "Posting"}</Button>}
      </>} />
      <Card>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div><div className="text-[11px] text-[#7A857F] uppercase font-semibold">Status</div><StatusBadge status={status} /></div>
          {meta.map(([k, v]) => (<div key={k}><div className="text-[11px] text-[#7A857F] uppercase font-semibold">{k}</div><div className="font-semibold text-[#17211C]">{v}</div></div>))}
        </div>
      </Card>
      <Card title="Rincian Barang">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead><tr className="border-b border-[#DCE3DE] text-[10px] uppercase tracking-wider text-[#7A857F]"><th className="py-2 text-left font-medium">Barang</th><th className="text-right font-medium">Jumlah</th><th className="text-right font-medium">Harga</th><th className="text-right font-medium">Subtotal</th>{showCost && <th className="text-right font-medium">HPP</th>}</tr></thead>
            <tbody className="divide-y divide-[#F0F3EF]">
              {safeLines.map((l) => { const it = itemOf(l.itemId); return (<tr key={l.id}><td className="py-2.5"><span className="font-mono text-[#09A46E] font-semibold">{it?.code}</span> {it?.name}</td><td className="text-right tabular-nums">{l.quantity} {it?.unit}</td><td className="text-right tabular-nums">{rp(l.unitPrice)}</td><td className="text-right tabular-nums font-semibold">{rp(l.subtotal)}</td>{showCost && <td className="text-right tabular-nums text-[#526158]">{l.subtotalCostOfGoods !== undefined ? rp(l.subtotalCostOfGoods) : "-"}</td>}</tr>); })}
            </tbody>
            <tfoot><tr className="font-bold border-t border-[#DCE3DE]"><td colSpan={3} className="pt-3">Total</td><td className="pt-3 text-right tabular-nums">{rp(total)}</td>{showCost && <td className="pt-3 text-right tabular-nums">{rp(cogs)}</td>}</tr></tfoot>
          </table>
        </div>
      </Card>
      {journals.length > 0 && <Card title="Jurnal Terkait"><div className="text-xs space-y-1">{journals.map((j) => (<Link key={j.id} to={ROUTES.admin.akuntansi.jurnal.detail.replace(":id", j.id)} className="block font-mono font-semibold text-[#09A46E] hover:underline">{j.number} — {j.description}</Link>))}</div></Card>}

      <Modal isOpen={postOpen} onClose={() => setPostOpen(false)} title={postLabel ?? "Posting"} subtitle="Pilih akun kas/bank. Dokumen akan membuat transaksi kas dan jurnal." maxWidth="sm">
        <div className="space-y-3 text-xs">
          <Field label="Kas / Bank"><SelectInput value={acc} onChange={(e) => setAcc(e.target.value)}><option value="">Pilih...</option>{keuangan.cashBankAccounts.filter((a) => a.isActive).map((a) => <option key={a.id} value={a.id}>{a.name} ({rp(cashBalance(keuangan.transactions, a.id, a.openingBalance, a.openingBalanceDate))})</option>)}</SelectInput></Field>
          <FormError message={error} />
          <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setPostOpen(false)}>Batal</Button><Button size="sm" onClick={async () => { const e = await onPost?.(acc); if (e) setError(e); else setPostOpen(false); }}>Posting</Button></div>
        </div>
      </Modal>
    </div>
  );
}
export { fmtDate };
