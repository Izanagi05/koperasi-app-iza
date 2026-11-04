import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { StatCard } from "@/components/ui/StatCard";
import { IconPlus } from "@/components/ui/Icons";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import Tabs from "@/components/common/Tabs";
import ConfirmModal from "@/components/common/ConfirmModal";
import { Field, FormError, MoneyInput, SelectInput, TextInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import { cashBalance } from "@/services/ops/financeOps";
import { fmtDate, rp, todayStr } from "@/utils/format";
import type { FinanceTransaction } from "@/types/cooperative-modules";

type Props = {
  direction?: "INCOME" | "EXPENSE";
  title?: string;
  description?: string;
  autoOpenCreate?: boolean;
  openDetailId?: string;
  /** Rute tujuan saat modal ditutup (dipakai halaman /baru dan /:id). */
  returnTo?: string;
};

export default function TransactionsView({ direction, title = "Transaksi Kas & Bank", description = "Setiap transaksi melewati alur: dicatat → diverifikasi → diposting ke jurnal.", autoOpenCreate, openDetailId, returnTo }: Props) {
  const { finance, accounting, ops, can, actor } = useModules();
  const navigate = useNavigate();
  const canWrite = can("cash.create");
  const [notice, notify] = useNotice();
  const [tab, setTab] = useState<"ALL" | FinanceTransaction["status"]>("ALL");
  const [createOpen, setCreateOpen] = useState(!!autoOpenCreate && canWrite);
  const [detailId, setDetailId] = useState<string | null>(openDetailId ?? null);
  const [dialog, setDialog] = useState<"verify" | "post" | "cancel" | null>(null);

  const [form, setForm] = useState({ date: todayStr(), direction: direction ?? "INCOME", categoryId: "", cashBankAccountId: "", amount: 0, description: "", counterAccountId: "" });
  const [error, setError] = useState("");

  useEffect(() => { if (openDetailId) setDetailId(openDetailId); }, [openDetailId]);

  const leave = () => { if (returnTo) navigate(returnTo, { replace: true }); };
  const closeCreate = () => { setCreateOpen(false); setError(""); leave(); };
  const closeDetail = () => { setDetailId(null); leave(); };

  const rows = finance.transactions
    .filter((t) => (!direction || t.direction === direction) && (tab === "ALL" || t.status === tab))
    .slice().sort((a, b) => b.date.localeCompare(a.date) || b.referenceNumber.localeCompare(a.referenceNumber));
  const posted = finance.transactions.filter((t) => t.status === "POSTED" && (!direction || t.direction === direction));
  const totalIn = posted.filter((t) => t.direction === "INCOME").reduce((s, t) => s + t.amount, 0);
  const totalOut = posted.filter((t) => t.direction === "EXPENSE").reduce((s, t) => s + t.amount, 0);
  const pending = finance.transactions.filter((t) => ["PENDING_VERIFICATION", "VERIFIED"].includes(t.status)).length;

  const catName = (id: string) => finance.categories.find((c) => c.id === id)?.name ?? id;
  const accName = (id: string) => finance.accounts.find((a) => a.id === id)?.name ?? id;
  const detail = detailId ? finance.transactions.find((t) => t.id === detailId) : undefined;
  const journal = detail ? accounting.journals.find((j) => j.financeTransactionId === detail.id) : undefined;

  const cats = finance.categories.filter((c) => c.isActive && c.direction === form.direction);
  const chosenCat = finance.categories.find((c) => c.id === form.categoryId);
  const needsCounter = !!chosenCat && !chosenCat.accountingAccountId;

  const columns: Column<FinanceTransaction>[] = [
    { key: "ref", header: "Referensi", render: (t) => <span className="font-mono font-semibold text-[#0B6B4F]">{t.referenceNumber}</span> },
    { key: "d", header: "Tanggal", render: (t) => fmtDate(t.date) },
    { key: "u", header: "Uraian", render: (t) => <div><div className="font-medium text-[#17211C]">{t.description}</div><div className="text-[10px] text-[#7A857F]">{catName(t.categoryId)} • {accName(t.cashBankAccountId)}</div></div> },
    { key: "a", header: "Nominal", align: "right", render: (t) => <span className={`tabular-nums font-bold ${t.direction === "INCOME" ? "text-emerald-700" : "text-rose-700"}`}>{t.direction === "INCOME" ? "+" : "-"}{rp(t.amount)}</span> },
    { key: "s", header: "Status", render: (t) => <StatusBadge status={t.status} /> },
  ];

  const create = () => {
    const r = ops.finance.createFinanceTransaction({ ...form, direction: direction ?? (form.direction as "INCOME" | "EXPENSE"), counterAccountId: needsCounter ? form.counterAccountId : undefined });
    if (!r.ok) return setError(r.message);
    notify(`Transaksi ${r.data.referenceNumber} dicatat. Lanjutkan verifikasi dan posting.`);
    setForm({ ...form, amount: 0, description: "" });
    setCreateOpen(false);
    leave();
  };

  const act = (fn: () => { ok: boolean; message?: string }, okMsg: string) => { const r = fn(); if (!r.ok) return r.message; notify(okMsg); };

  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} actions={canWrite && <Button size="sm" onClick={() => { setError(""); setCreateOpen(true); }} className="flex items-center gap-1.5"><IconPlus size={16} />Catat Transaksi</Button>} />
      {notice}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {direction !== "EXPENSE" && <StatCard label="Total Masuk (Diposting)" value={rp(totalIn)} />}
        {direction !== "INCOME" && <StatCard label="Total Keluar (Diposting)" value={rp(totalOut)} />}
        <StatCard label="Belum Diposting" value={pending} subValue="menunggu verifikasi / posting" />
      </div>
      <Card actions={<Tabs value={tab} onChange={setTab} tabs={[{ id: "ALL", label: "Semua" }, { id: "PENDING_VERIFICATION", label: "Menunggu" }, { id: "VERIFIED", label: "Terverifikasi" }, { id: "POSTED", label: "Diposting" }, { id: "CANCELLED", label: "Batal" }]} />}>
        <DataTable rows={rows} columns={columns} rowKey={(t) => t.id} searchText={(t) => `${t.referenceNumber} ${t.description} ${catName(t.categoryId)}`} searchPlaceholder="Cari referensi / uraian..." onRowClick={(t) => setDetailId(t.id)} />
      </Card>

      <Modal isOpen={createOpen} onClose={closeCreate} title="Catat Transaksi Kas/Bank" subtitle="Disimpan menunggu verifikasi; belum mengubah buku besar." maxWidth="md">
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tanggal"><TextInput type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
            <Field label="Jenis">
              <SelectInput disabled={!!direction} value={direction ?? form.direction} onChange={(e) => setForm({ ...form, direction: e.target.value as "INCOME" | "EXPENSE", categoryId: "" })}>
                <option value="INCOME">Pemasukan</option><option value="EXPENSE">Pengeluaran</option>
              </SelectInput>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Kategori"><SelectInput value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}><option value="">Pilih...</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</SelectInput></Field>
            <Field label="Kas / Bank"><SelectInput value={form.cashBankAccountId} onChange={(e) => setForm({ ...form, cashBankAccountId: e.target.value })}><option value="">Pilih...</option>{finance.accounts.filter((a) => a.isActive).map((a) => <option key={a.id} value={a.id}>{a.name} ({rp(cashBalance(finance.transactions, a.id))})</option>)}</SelectInput></Field>
          </div>
          {needsCounter && (
            <Field label="Akun Lawan" hint="Kategori ini belum dipetakan ke akun akuntansi.">
              <SelectInput value={form.counterAccountId} onChange={(e) => setForm({ ...form, counterAccountId: e.target.value })}><option value="">Pilih akun...</option>{accounting.accounts.filter((a) => a.isActive && a.id !== "1101" && a.id !== "1102").map((a) => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}</SelectInput>
            </Field>
          )}
          <Field label="Nominal"><MoneyInput value={form.amount} onChange={(n) => setForm({ ...form, amount: n })} /></Field>
          <Field label="Uraian"><TextInput value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <FormError message={error} />
          <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={closeCreate}>Batal</Button><Button size="sm" onClick={create}>Simpan</Button></div>
        </div>
      </Modal>

      <Modal isOpen={!!detail} onClose={closeDetail} title={detail?.referenceNumber ?? "Detail"} subtitle={detail ? fmtDate(detail.date) : undefined} maxWidth="md">
        {detail && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <KV k="Jenis" v={detail.direction === "INCOME" ? "Pemasukan" : "Pengeluaran"} />
              <KV k="Status" v={<StatusBadge status={detail.status} />} />
              <KV k="Kategori" v={catName(detail.categoryId)} />
              <KV k="Kas / Bank" v={accName(detail.cashBankAccountId)} />
              <KV k="Nominal" v={<span className="font-bold">{rp(detail.amount)}</span>} />
              <KV k="Sumber" v={detail.sourceModule ?? "-"} />
              <KV k="Dicatat oleh" v={detail.createdBy} />
              <KV k="Diverifikasi oleh" v={detail.verifiedBy ?? "-"} />
            </div>
            <div className="p-3 rounded-xl bg-[#F8FAF7] border border-[#DCE3DE]">{detail.description}</div>
            {journal && <div>Jurnal: <Link className="font-mono font-semibold text-[#0B6B4F] hover:underline" to={ROUTES.admin.akuntansi.jurnal.detail.replace(":id", journal.id)}>{journal.number}</Link></div>}
            {canWrite && (
              <div className="flex flex-wrap justify-end gap-2 pt-1">
                {["PENDING_VERIFICATION", "DRAFT"].includes(detail.status) && <Button size="sm" variant="secondary" onClick={() => setDialog("verify")}>Verifikasi</Button>}
                {detail.status === "VERIFIED" && <Button size="sm" onClick={() => setDialog("post")}>Posting ke Jurnal</Button>}
                {detail.status !== "CANCELLED" && <Button size="sm" variant="danger" onClick={() => setDialog("cancel")}>Batalkan</Button>}
              </div>
            )}
            {detail.createdBy === actor.name && detail.status === "PENDING_VERIFICATION" && <p className="text-[11px] text-amber-700">Pemeriksa harus orang lain (pemisahan tugas); ketua dapat memverifikasi.</p>}
          </div>
        )}
      </Modal>

      {detail && <>
        <ConfirmModal isOpen={dialog === "verify"} onClose={() => setDialog(null)} title="Verifikasi Transaksi" message="Pastikan bukti dan nominal sudah sesuai." confirmLabel="Verifikasi" onConfirm={() => act(() => ops.finance.verifyFinanceTransaction(detail.id), "Transaksi diverifikasi.")} />
        <ConfirmModal isOpen={dialog === "post"} onClose={() => setDialog(null)} title="Posting ke Jurnal" message="Transaksi akan membuat jurnal otomatis dan mengubah saldo kas/bank." confirmLabel="Posting" onConfirm={() => act(() => ops.finance.postFinanceTransaction(detail.id), "Transaksi diposting.")} />
        <ConfirmModal isOpen={dialog === "cancel"} onClose={() => setDialog(null)} title="Batalkan Transaksi" danger askReason message="Jurnal terkait ikut dibatalkan bila periode masih terbuka." confirmLabel="Batalkan" onConfirm={(reason) => act(() => ops.finance.cancelFinanceTransaction(detail.id, reason), "Transaksi dibatalkan.")} />
      </>}
    </div>
  );
}

function KV({ k, v }: { k: string; v: React.ReactNode }) {
  return (<div><div className="text-[10px] text-[#7A857F] uppercase tracking-wide font-semibold">{k}</div><div className="font-semibold text-[#17211C]">{v}</div></div>);
}
