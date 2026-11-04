import { Link, useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useApp } from "@/context/AppContext";
import { COOPERATIVE_RULES } from "@/config/constants/rules";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import { fmtDate, rp } from "@/utils/format";
import type { SavingsTransaction } from "@/types";

export default function AdminSimpananRekeningDetailPage() {
  const { id } = useParams();
  const { members, savings, getMemberSavingsSummary } = useApp();
  const m = members.find((x) => x.id === id);
  if (!m) return <EmptyState title="Rekening Tidak Ditemukan" action={<Link to={ROUTES.admin.simpanan.rekening.root} className="text-[#0B6B4F] font-semibold text-sm">← Daftar rekening</Link>} />;

  const s = getMemberSavingsSummary(m.id);
  const rows = savings.filter((x) => x.memberId === m.id).slice().sort((a, b) => a.transactionDate.localeCompare(b.transactionDate));
  let run = 0;
  const withBal = rows.map((r) => ({ r, bal: (run += r.amount) })).reverse();
  const columns: Column<{ r: SavingsTransaction; bal: number }>[] = [
    { key: "d", header: "Tanggal", render: ({ r }) => fmtDate(r.transactionDate) },
    { key: "f", header: "Referensi", render: ({ r }) => <span className="font-mono">{r.referenceNumber}</span> },
    { key: "t", header: "Jenis", render: ({ r }) => <Badge variant={r.type === "POKOK" ? "info" : "neutral"} size="sm">{r.type === "POKOK" ? "Pokok" : "Wajib"}</Badge> },
    { key: "a", header: "Setoran", align: "right", render: ({ r }) => <span className="tabular-nums font-semibold text-emerald-700">+{rp(r.amount)}</span> },
    { key: "b", header: "Saldo", align: "right", render: ({ bal }) => <span className="tabular-nums font-bold">{rp(bal)}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={m.fullName} description={`${m.memberNumber} • rekening simpanan`} actions={<Link to={ROUTES.admin.simpanan.rekening.root} className="text-xs font-semibold text-[#526158] hover:text-[#17211C]">← Daftar Rekening</Link>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4"><StatCard label="Simpanan Pokok" value={rp(s.pokok)} subValue={s.pokok >= COOPERATIVE_RULES.BASIC_SAVINGS ? "lunas" : "belum lunas"} /><StatCard label="Simpanan Wajib" value={rp(s.wajib)} subValue={`${Math.round(s.wajib / COOPERATIVE_RULES.MONTHLY_SAVINGS)} bulan`} /><StatCard label="Total" value={rp(s.total)} variant="highlight" /><StatCard label="Transaksi" value={rows.length} /></div>
      <Card title="Mutasi Rekening"><DataTable rows={withBal} columns={columns} rowKey={({ r }) => r.id} emptyTitle="Belum Ada Mutasi" /></Card>
    </div>
  );
}
