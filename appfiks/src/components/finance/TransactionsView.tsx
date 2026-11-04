import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { StatCard } from "@/components/ui/StatCard";
import { IconPlus } from "@/components/ui/Icons";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import Tabs from "@/components/common/Tabs";
import { Field, FormError, MoneyInput, SelectInput, TextInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import { cashBalance } from "@/services/ops/financeOps";
import { fmtDate, rp, todayStr } from "@/utils/format";
import type { KeuanganTransaksi } from "@/types/cooperative-modules";
import DetailTransaksiKeuanganModal from "@/components/keuangan/DetailTransaksiKeuanganModal";
import { useAppDispatch } from "@/store/hooks";
import {
  createKeuanganTransaksi,
  cancelKeuanganTransaksi,
  postKeuanganTransaksi,
  verifyKeuanganTransaksi,
} from "@/store/slices/keuanganSlice";

type Props = {
  direction?: "INCOME" | "EXPENSE";
  title?: string;
  description?: string;
  autoOpenCreate?: boolean;
  openDetailId?: string;
  /** Rute tujuan saat modal ditutup (dipakai halaman /baru dan /:id). */
  returnTo?: string;
};

export default function TransaksiView({ direction, title = "Transaksi Kas & Bank", description = "Daftar dan pencatatan transaksi kas/bank dari buku keuangan.", autoOpenCreate, openDetailId, returnTo }: Props) {
  const { keuangan, can, actor } = useModules();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const canWrite = can("cash.create");
  const [notice, notify] = useNotice();
  const [tab, setTab] = useState<"ALL" | KeuanganTransaksi["status"]>("ALL");
  const [createOpen, setCreateOpen] = useState(!!autoOpenCreate && canWrite);
  const [selectedDetailId, setSelectedDetailId] = useState<string | null>(null);
  const detailId = openDetailId ?? selectedDetailId;

  const [form, setForm] = useState({ date: todayStr(), direction: direction ?? "INCOME", categoryId: "", cashBankAccountId: "", paymentMethod: "tunai", amount: 0, description: "" });
  const [error, setError] = useState("");

  const leave = () => { if (returnTo) navigate(returnTo, { replace: true }); };
  const closeCreate = () => { setCreateOpen(false); setError(""); leave(); };
  const closeDetail = () => { setSelectedDetailId(null); leave(); };

  const rows = keuangan.transactions
    .filter((t) => (!direction || t.direction === direction) && (tab === "ALL" || t.status === tab))
    .slice().sort((a, b) => b.date.localeCompare(a.date) || b.referenceNumber.localeCompare(a.referenceNumber));
  const posted = keuangan.transactions.filter((t) => t.status === "POSTED" && (!direction || t.direction === direction));
  const totalIn = posted.filter((t) => t.direction === "INCOME").reduce((s, t) => s + t.amount, 0);
  const totalOut = posted.filter((t) => t.direction === "EXPENSE").reduce((s, t) => s + t.amount, 0);
  const pending = keuangan.transactions.filter((t) =>
    ["PENDING_VERIFICATION", "VERIFIED"].includes(t.status) &&
    (!direction || t.direction === direction),
  ).length;

  const catName = (id: string) => keuangan.categories.find((c) => c.id === id)?.name ?? id;
  const accName = (id: string) => keuangan.cashBankAccounts.find((a) => a.id === id)?.name ?? id;
  const accountDescription = (transaction: KeuanganTransaksi) =>
    transaction.direction === "TRANSFER"
      ? `${accName(transaction.sourceCashBankAccountId ?? "")} → ${accName(transaction.targetCashBankAccountId ?? "")}`
      : accName(transaction.cashBankAccountId);
  const detail = detailId
    ? keuangan.transactions.find((transaction) => transaction.id === detailId)
    : undefined;
  const cats = keuangan.categories.filter((c) => c.isActive && c.direction === form.direction);

  const columns: Column<KeuanganTransaksi>[] = [
    { key: "ref", header: "Referensi", render: (t) => <span className="font-mono font-semibold text-[#0B6B4F]">{t.referenceNumber}</span> },
    { key: "d", header: "Tanggal", render: (t) => fmtDate(t.date) },
    { key: "u", header: "Uraian", render: (t) => <div><div className="font-medium text-[#17211C]">{t.description}</div><div className="text-[10px] text-[#7A857F]">{catName(t.categoryId)} • {accountDescription(t)}</div></div> },
    { key: "a", header: "Nominal", align: "right", render: (t) => <span className={`tabular-nums font-bold ${t.direction === "INCOME" ? "text-emerald-700" : t.direction === "EXPENSE" ? "text-rose-700" : "text-slate-700"}`}>{t.direction === "INCOME" ? "+" : t.direction === "EXPENSE" ? "-" : ""}{rp(t.amount)}</span> },
    { key: "m", header: "Metode", render: (t) => t.paymentMethod ?? "-" },
    { key: "s", header: "Status", render: (t) => <StatusBadge status={t.status} /> },
  ];

  const create = async () => {
    setError("");
    try {
      const transaksi = await dispatch(createKeuanganTransaksi({
        ...form,
        direction: direction ?? form.direction,
        recordedBy: actor.id,
      })).unwrap();
      notify(`Transaksi ${transaksi.referenceNumber} berhasil dicatat.`);
      setForm({ ...form, amount: 0, description: "" });
      setCreateOpen(false);
      leave();
    } catch (caught) {
      setError(typeof caught === "string" ? caught : "Gagal mencatat transaksi.");
    }
  };

  const act = async (fn: () => Promise<unknown>, okMsg: string) => {
    try {
      await fn();
      notify(okMsg);
    } catch (caught) {
      return typeof caught === "string" ? caught : "Gagal memproses transaksi.";
    }
  };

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
        <DataTable rows={rows} columns={columns} rowKey={(t) => t.id} searchText={(t) => `${t.referenceNumber} ${t.description} ${catName(t.categoryId)}`} searchPlaceholder="Cari referensi / uraian..." onRowClick={(t) => setSelectedDetailId(t.id)} />
      </Card>

      <Modal isOpen={createOpen} onClose={closeCreate} title="Catat Transaksi Kas/Bank" subtitle="Transaksi disimpan melalui endpoint buku kas keuangan." maxWidth="md">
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
            <Field label="Kas / Bank"><SelectInput value={form.cashBankAccountId} onChange={(e) => { const account = keuangan.cashBankAccounts.find((item) => item.id === e.target.value); setForm({ ...form, cashBankAccountId: e.target.value, paymentMethod: account?.type === "BANK" ? "transfer" : "tunai" }); }}><option value="">Pilih...</option>{keuangan.cashBankAccounts.filter((a) => a.isActive).map((a) => <option key={a.id} value={a.id}>{a.name} ({rp(cashBalance(keuangan.transactions, a.id, a.openingBalance, a.openingBalanceDate))})</option>)}</SelectInput></Field>
          </div>
          <Field label="Metode Pembayaran">
            <SelectInput value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
              <option value="tunai">Tunai</option>
              <option value="transfer">Transfer</option>
            </SelectInput>
          </Field>
          <Field label="Nominal"><MoneyInput value={form.amount} onChange={(n) => setForm({ ...form, amount: n })} /></Field>
          <Field label="Uraian"><TextInput value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <FormError message={error} />
          <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={closeCreate}>Batal</Button><Button size="sm" onClick={create}>Simpan</Button></div>
        </div>
      </Modal>

      {detail && <DetailTransaksiKeuanganModal
        transaction={detail}
        categoryName={catName}
        accountDescription={accountDescription}
        currentUserId={actor.id}
        canWrite={canWrite}
        onClose={closeDetail}
        onVerify={() =>
          act(
            () =>
              dispatch(
                verifyKeuanganTransaksi({
                  id: detail.id,
                  verifiedBy: actor.id,
                }),
              ).unwrap(),
            "Transaksi diverifikasi.",
          )
        }
        onPost={() =>
          act(
            () => dispatch(postKeuanganTransaksi(detail.id)).unwrap(),
            "Status transaksi diperbarui.",
          )
        }
        onCancel={() =>
          act(
            () => dispatch(cancelKeuanganTransaksi(detail.id)).unwrap(),
            "Transaksi dibatalkan.",
          )
        }
      />}
    </div>
  );
}
