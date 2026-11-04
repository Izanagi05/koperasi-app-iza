import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { StatCard } from "@/components/ui/StatCard";
import { IconPlus } from "@/components/ui/Icons";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import DocLinesEditor, { emptyLine } from "@/components/stock/DocLinesEditor";
import { Field, FormError, SelectInput, TextInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import { useAppSelector } from "@/store/hooks";
import { fmtDate, rp, todayStr } from "@/utils/format";
import type { MerchandiseSale } from "@/types/cooperative-modules";
import type { DocLineDraft } from "@/services/ops/stockOps";

export default function SalesView({ autoOpenCreate, returnTo }: { autoOpenCreate?: boolean; returnTo?: string }) {
  const { stock, ops, can } = useModules();
  const members = useAppSelector((s) => s.cooperative.members).filter((m) => m.status === "ACTIVE");
  const navigate = useNavigate();
  const canWrite = can("stock.manage");
  const [notice, notify] = useNotice();
  const [open, setOpen] = useState(!!autoOpenCreate && canWrite);
  const [error, setError] = useState("");
  const [date, setDate] = useState(todayStr());
  const [memberId, setMemberId] = useState("");
  const [buyer, setBuyer] = useState("");
  const [lines, setLines] = useState<DocLineDraft[]>([emptyLine()]);

  const close = () => { setOpen(false); setError(""); if (returnTo) navigate(returnTo, { replace: true }); };
  const rows = stock.sales.slice().sort((a, b) => b.date.localeCompare(a.date));
  const memberTotal = stock.sales.filter((s) => s.memberId && s.status !== "CANCELLED").reduce((a, s) => a + s.total, 0);

  const columns: Column<MerchandiseSale>[] = [
    { key: "n", header: "No. Dokumen", render: (s) => <span className="font-mono font-semibold text-[#0B6B4F]">{s.number}</span> },
    { key: "d", header: "Tanggal", render: (s) => fmtDate(s.date) },
    { key: "b", header: "Pembeli", render: (s) => <div><div className="font-medium text-[#17211C]">{s.buyerName}</div>{s.memberId && <div className="text-[10px] text-emerald-700 font-semibold">Anggota (dasar SHU pembelian)</div>}</div> },
    { key: "t", header: "Total", align: "right", render: (s) => <span className="tabular-nums font-bold">{rp(s.total)}</span> },
    { key: "st", header: "Status", render: (s) => <StatusBadge status={s.status} /> },
  ];

  const save = () => {
    const r = ops.stock.createSale({ date, memberId: memberId || undefined, buyerName: buyer, lines });
    if (!r.ok) return setError(r.message);
    notify(`Penjualan ${r.data.number} disimpan sebagai draf.`);
    setMemberId(""); setBuyer(""); setLines([emptyLine()]);
    close();
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Penjualan Barang" description="Alur: draf → barang diserahkan (stok berkurang pada HPP) → diposting (kas masuk, penjualan, HPP). Identitas anggota pembeli menjadi dasar SHU atas pembelian." actions={canWrite && <Button size="sm" onClick={() => { setError(""); setOpen(true); }} className="flex items-center gap-1.5"><IconPlus size={16} />Penjualan Baru</Button>} />
      {notice}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Penjualan" value={rp(stock.sales.filter((s) => s.status !== "CANCELLED").reduce((a, s) => a + s.total, 0))} />
        <StatCard label="Penjualan ke Anggota" value={rp(memberTotal)} />
        <StatCard label="Belum Diposting" value={stock.sales.filter((s) => s.status === "DRAFT" || s.status === "COMPLETED").length} />
      </div>
      <Card><DataTable rows={rows} columns={columns} rowKey={(s) => s.id} searchText={(s) => `${s.number} ${s.buyerName}`} onRowClick={(s) => navigate(ROUTES.admin.persediaan.penjualan.detail.replace(":id", s.id))} /></Card>

      <Modal isOpen={open} onClose={close} title="Penjualan Baru" maxWidth="xl">
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Tanggal"><TextInput type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
            <Field label="Anggota Pembeli (opsional)"><SelectInput value={memberId} onChange={(e) => setMemberId(e.target.value)}><option value="">Bukan anggota / umum</option>{members.map((m) => <option key={m.id} value={m.id}>{m.fullName} ({m.memberNumber})</option>)}</SelectInput></Field>
            <Field label="Nama Pembeli"><TextInput disabled={!!memberId} value={memberId ? "" : buyer} onChange={(e) => setBuyer(e.target.value)} placeholder={memberId ? "Dari data anggota" : "Pembeli umum"} /></Field>
          </div>
          <DocLinesEditor items={stock.items} lines={lines} onChange={setLines} mode="sale" />
          <FormError message={error} />
          <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={close}>Batal</Button><Button size="sm" onClick={save}>Simpan Draf</Button></div>
        </div>
      </Modal>
    </div>
  );
}

