import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useAppSelector } from "@/store/hooks";
import { Modal } from "@/components/ui/Modal";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import { fmtDate, rp } from "@/utils/format";
import type { CashTransaksi } from "@/types";

/** Riwayat pembayaran pinjaman (angsuran pokok + biaya admin), bersumber dari catatan kas. */
export default function PaymentsView({ openDetailId, returnTo }: { openDetailId?: string; returnTo?: string }) {
  const cashTransaksi = useAppSelector((state) => state.keuangan.cashTransactions);
  const pinjaman = useAppSelector((state) => state.pinjaman.allItems);
  const navigate = useNavigate();
  const [detailId, setDetailId] = useState<string | null>(openDetailId ?? null);
  useEffect(() => { if (openDetailId) setDetailId(openDetailId); }, [openDetailId]);

  const rows = cashTransaksi.filter((c) => c.category === "PEMBAYARAN_CICILAN" || c.category === "BIAYA_ADMIN_PINJAMAN").slice().sort((a, b) => b.date.localeCompare(a.date));
  const pinjamanOf = (c: CashTransaksi) => pinjaman.find((l) => l.id === c.relatedId);
  const detail = detailId ? rows.find((r) => r.id === detailId) : undefined;
  const sum = (cat: string) => rows.filter((r) => r.category === cat).reduce((s, r) => s + r.amount, 0);
  const close = () => { setDetailId(null); if (returnTo) navigate(returnTo, { replace: true }); };

  const columns: Column<CashTransaksi>[] = [
    { key: "r", header: "Referensi", render: (c) => <span className="font-mono font-semibold text-[#09A46E]">{c.referenceNumber}</span> },
    { key: "d", header: "Tanggal", render: (c) => fmtDate(c.date) },
    { key: "l", header: "Pinjaman", render: (c) => <div><div className="font-medium text-[#17211C]">{pinjamanOf(c)?.loanNumber ?? "-"}</div><div className="text-[10px] text-[#7A857F]">{pinjamanOf(c)?.memberName}</div></div> },
    { key: "t", header: "Komponen", render: (c) => <Badge variant={c.category === "PEMBAYARAN_CICILAN" ? "info" : "success"} size="sm">{c.category === "PEMBAYARAN_CICILAN" ? "Pokok (piutang)" : "Biaya admin (pendapatan)"}</Badge> },
    { key: "a", header: "Nominal", align: "right", render: (c) => <span className="tabular-nums font-bold">{rp(c.amount)}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Pembayaran Pinjaman" description="Pokok yang dikembalikan mengurangi piutang; biaya admin diakui sebagai pendapatan jasa pinjaman." />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4"><StatCard label="Pokok Diterima" value={rp(sum("PEMBAYARAN_CICILAN"))} /><StatCard label="Biaya Admin Diterima" value={rp(sum("BIAYA_ADMIN_PINJAMAN"))} /><StatCard label="Jumlah Pembayaran" value={rows.length} /></div>
      <Card><DataTable rows={rows} columns={columns} rowKey={(c) => c.id} searchText={(c) => `${c.referenceNumber} ${pinjamanOf(c)?.loanNumber ?? ""} ${pinjamanOf(c)?.memberName ?? ""}`} onRowClick={(c) => setDetailId(c.id)} emptyTitle="Belum Ada Pembayaran" /></Card>
      <Modal isOpen={!!detail} onClose={close} title={detail?.referenceNumber ?? ""} subtitle={detail ? fmtDate(detail.date) : undefined} maxWidth="sm">
        {detail && (<div className="space-y-2 text-xs">
          {[["Pinjaman", pinjamanOf(detail)?.loanNumber ?? "-"], ["Peminjam", pinjamanOf(detail)?.memberName ?? "-"], ["Komponen", detail.category === "PEMBAYARAN_CICILAN" ? "Pokok pinjaman" : "Biaya administrasi periode"], ["Nominal", rp(detail.amount)], ["Dicatat oleh", detail.recordedBy]].map(([k, v]) => (<div key={k} className="flex justify-between border-b border-[#F0F3EF] py-1.5"><span className="text-[#7A857F]">{k}</span><span className="font-semibold text-[#17211C]">{v}</span></div>))}
          <p className="p-2.5 rounded-xl bg-[#F8FAF7] border border-[#DCE3DE] text-[#526158]">{detail.description}</p>
          {detail.relatedId && pinjamanOf(detail) && <button type="button" className="text-[#09A46E] font-semibold hover:underline cursor-pointer" onClick={() => navigate(ROUTES.admin.pinjaman.detail.replace(":id", detail.relatedId!))}>Buka detail pinjaman →</button>}
        </div>)}
      </Modal>
    </div>
  );
}
