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
import { Field, FormError, TextInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import { fmtDate, rp, todayStr } from "@/utils/format";
import type { MerchandisePurchase } from "@/types/cooperative-modules";
import type { DocLineDraft } from "@/services/ops/stockOps";
import { useAppDispatch } from "@/store/hooks";
import { createPersediaanPurchase } from "@/store/slices/persediaanSlice";

export default function PurchasesView({ autoOpenCreate, returnTo }: { autoOpenCreate?: boolean; returnTo?: string }) {
  const { persediaan, can } = useModules();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const canWrite = can("stock.manage");
  const [notice, notify] = useNotice();
  const [open, setOpen] = useState(!!autoOpenCreate && canWrite);
  const [error, setError] = useState("");
  const [date, setDate] = useState(todayStr());
  const [supplier, setSupplier] = useState("");
  const [invoice, setInvoice] = useState("");
  const [lines, setLines] = useState<DocLineDraft[]>([emptyLine()]);

  const close = () => { setOpen(false); setError(""); if (returnTo) navigate(returnTo, { replace: true }); };
  const rows = persediaan.purchases.slice().sort((a, b) => b.date.localeCompare(a.date));
  const goDetail = (p: MerchandisePurchase) => navigate(ROUTES.admin.persediaan.pembelian.detail.replace(":id", p.id));

  const columns: Column<MerchandisePurchase>[] = [
    { key: "n", header: "No. Dokumen", render: (p) => <span className="font-mono font-semibold text-[#0B6B4F]">{p.number}</span> },
    { key: "d", header: "Tanggal", render: (p) => fmtDate(p.date) },
    { key: "s", header: "Pemasok", render: (p) => <div><div className="font-medium text-[#17211C]">{p.supplierName}</div>{p.invoiceNumber && <div className="text-[10px] text-[#7A857F]">{p.invoiceNumber}</div>}</div> },
    { key: "l", header: "Baris", align: "right", render: (p) => p.lines.length },
    { key: "t", header: "Total", align: "right", render: (p) => <span className="tabular-nums font-bold">{rp(p.total)}</span> },
    { key: "st", header: "Status", render: (p) => <StatusBadge status={p.status} /> },
  ];

  const save = async () => {
    const purchaseLines = lines
      .filter((line) => line.itemId && line.quantity > 0)
      .map((line) => ({
        ...line,
        subtotal: Math.round(line.quantity * line.unitPrice),
      }));
    if (!supplier.trim()) return setError("Nama pemasok wajib diisi.");
    if (purchaseLines.length === 0) return setError("Tambahkan minimal satu baris barang dengan jumlah lebih dari 0.");
    setError("");
    try {
      const purchase = await dispatch(createPersediaanPurchase({
        date,
        supplierName: supplier.trim(),
        invoiceNumber: invoice.trim() || undefined,
        lines: purchaseLines,
        total: purchaseLines.reduce((sum, line) => sum + line.subtotal, 0),
      })).unwrap();
      notify(`Pembelian ${purchase.number} disimpan sebagai draf. Buka detail untuk menerima barang dan memposting.`);
      setSupplier(""); setInvoice(""); setLines([emptyLine()]);
      close();
    } catch (caught) {
      setError(typeof caught === "string" ? caught : "Gagal menyimpan pembelian.");
    }
  };

  const total = persediaan.purchases.filter((p) => p.status !== "CANCELLED").reduce((s, p) => s + p.total, 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Pembelian Barang" description="Alur: draf → barang diterima (stok & HPP bertambah) → diposting (kas keluar + jurnal persediaan)." actions={canWrite && <Button size="sm" onClick={() => { setError(""); setOpen(true); }} className="flex items-center gap-1.5"><IconPlus size={16} />Pembelian Baru</Button>} />
      {notice}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Pembelian" value={rp(total)} />
        <StatCard label="Dokumen" value={persediaan.purchases.length} />
        <StatCard label="Belum Diposting" value={persediaan.purchases.filter((p) => p.status === "DRAFT" || p.status === "RECEIVED").length} />
      </div>
      <Card><DataTable rows={rows} columns={columns} rowKey={(p) => p.id} searchText={(p) => `${p.number} ${p.supplierName} ${p.invoiceNumber ?? ""}`} onRowClick={goDetail} /></Card>

      <Modal isOpen={open} onClose={close} title="Pembelian Barang Baru" maxWidth="xl">
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Tanggal"><TextInput type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
            <Field label="Pemasok"><TextInput value={supplier} onChange={(e) => setSupplier(e.target.value)} /></Field>
            <Field label="No. Faktur"><TextInput value={invoice} onChange={(e) => setInvoice(e.target.value)} /></Field>
          </div>
          <DocLinesEditor items={persediaan.items} lines={lines} onChange={setLines} mode="purchase" />
          <FormError message={error} />
          <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={close}>Batal</Button><Button size="sm" onClick={save}>Simpan Draf</Button></div>
        </div>
      </Modal>
    </div>
  );
}
