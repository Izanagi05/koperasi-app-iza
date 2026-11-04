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
import { useAppDispatch } from "@/store/hooks";
import { createPersediaanSale } from "@/store/slices/persediaanSlice";

export default function SalesView({ autoOpenCreate, returnTo }: { autoOpenCreate?: boolean; returnTo?: string }) {
  const { persediaan, can } = useModules();
  const dispatch = useAppDispatch();
  const daftarAnggota = useAppSelector((s) => s.anggota.allItems).filter((m) => m.status === "ACTIVE");
  const navigate = useNavigate();
  const canWrite = can("stock.manage");
  const [notice, notify] = useNotice();
  const [open, setOpen] = useState(!!autoOpenCreate && canWrite);
  const [error, setError] = useState("");
  const [date, setDate] = useState(todayStr());
  const [anggotaId, setAnggotaId] = useState("");
  const [buyer, setBuyer] = useState("");
  const [lines, setLines] = useState<DocLineDraft[]>([emptyLine()]);

  const close = () => { setOpen(false); setError(""); if (returnTo) navigate(returnTo, { replace: true }); };
  const rows = persediaan.sales.slice().sort((a, b) => b.date.localeCompare(a.date));
  const anggotaTotal = persediaan.sales.filter((s) => s.memberId && s.status !== "CANCELLED").reduce((a, s) => a + s.total, 0);

  const columns: Column<MerchandiseSale>[] = [
    { key: "n", header: "No. Dokumen", render: (s) => <span className="font-mono font-semibold text-[#0B6B4F]">{s.number}</span> },
    { key: "d", header: "Tanggal", render: (s) => fmtDate(s.date) },
    { key: "b", header: "Pembeli", render: (s) => <div><div className="font-medium text-[#17211C]">{s.buyerName}</div>{s.memberId && <div className="text-[10px] text-emerald-700 font-semibold">Anggota (dasar SHU pembelian)</div>}</div> },
    { key: "t", header: "Total", align: "right", render: (s) => <span className="tabular-nums font-bold">{rp(s.total)}</span> },
    { key: "st", header: "Status", render: (s) => <StatusBadge status={s.status} /> },
  ];

  const save = async () => {
    const anggota = anggotaId ? daftarAnggota.find((item) => item.id === anggotaId) : undefined;
    const saleLines = lines
      .filter((line) => line.itemId && line.quantity > 0)
      .map((line) => ({
        ...line,
        subtotal: Math.round(line.quantity * line.unitPrice),
      }));
    if (anggotaId && !anggota) return setError("Anggota pembeli tidak ditemukan atau belum dimuat.");
    if (!anggotaId && !buyer.trim()) return setError("Nama pembeli wajib diisi.");
    if (saleLines.length === 0) return setError("Tambahkan minimal satu baris barang dengan jumlah lebih dari 0.");
    setError("");
    try {
      const sale = await dispatch(createPersediaanSale({
        date,
        memberId: anggotaId || undefined,
        buyerName: anggota?.fullName ?? buyer.trim(),
        lines: saleLines,
        total: saleLines.reduce((sum, line) => sum + line.subtotal, 0),
      })).unwrap();
      notify(`Penjualan ${sale.number} disimpan sebagai draf.`);
      setAnggotaId(""); setBuyer(""); setLines([emptyLine()]);
      close();
    } catch (caught) {
      setError(typeof caught === "string" ? caught : "Gagal menyimpan penjualan.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Penjualan Barang" description="Alur: draf → barang diserahkan (stok berkurang pada HPP) → diposting (kas masuk, penjualan, HPP). Identitas anggota pembeli menjadi dasar SHU atas pembelian." actions={canWrite && <Button size="sm" onClick={() => { setError(""); setOpen(true); }} className="flex items-center gap-1.5"><IconPlus size={16} />Penjualan Baru</Button>} />
      {notice}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Penjualan" value={rp(persediaan.sales.filter((s) => s.status !== "CANCELLED").reduce((a, s) => a + s.total, 0))} />
        <StatCard label="Penjualan ke Anggota" value={rp(anggotaTotal)} />
        <StatCard label="Belum Diposting" value={persediaan.sales.filter((s) => s.status === "DRAFT" || s.status === "COMPLETED").length} />
      </div>
      <Card><DataTable rows={rows} columns={columns} rowKey={(s) => s.id} searchText={(s) => `${s.number} ${s.buyerName}`} onRowClick={(s) => navigate(ROUTES.admin.persediaan.penjualan.detail.replace(":id", s.id))} /></Card>

      <Modal isOpen={open} onClose={close} title="Penjualan Baru" maxWidth="xl">
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Tanggal"><TextInput type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
            <Field label="Anggota Pembeli (opsional)"><SelectInput value={anggotaId} onChange={(e) => setAnggotaId(e.target.value)}><option value="">Bukan anggota / umum</option>{daftarAnggota.map((m) => <option key={m.id} value={m.id}>{m.fullName} ({m.memberNumber})</option>)}</SelectInput></Field>
            <Field label="Nama Pembeli"><TextInput disabled={!!anggotaId} value={anggotaId ? "" : buyer} onChange={(e) => setBuyer(e.target.value)} placeholder={anggotaId ? "Dari data anggota" : "Pembeli umum"} /></Field>
          </div>
          <DocLinesEditor items={persediaan.items} lines={lines} onChange={setLines} mode="sale" />
          <FormError message={error} />
          <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={close}>Batal</Button><Button size="sm" onClick={save}>Simpan Draf</Button></div>
        </div>
      </Modal>
    </div>
  );
}
