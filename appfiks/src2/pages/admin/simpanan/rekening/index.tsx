import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useApp } from "@/context/AppContext";
import { COOPERATIVE_RULES } from "@/config/constants/rules";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import { fmtDate, rp } from "@/utils/format";
import type { Member } from "@/types";

export default function AdminSimpananRekeningIndexPage() {
  const { members, savings, getMemberSavingsSummary } = useApp();
  const navigate = useNavigate();
  const active = members.filter((m) => m.status === "ACTIVE");
  const last = (id: string) => savings.filter((s) => s.memberId === id).map((s) => s.transactionDate).sort().pop();

  const columns: Column<Member>[] = [
    { key: "n", header: "No. Anggota", render: (m) => <span className="font-mono font-semibold text-[#0B6B4F]">{m.memberNumber}</span> },
    { key: "m", header: "Anggota", render: (m) => <span className="font-semibold text-[#17211C]">{m.fullName}</span> },
    { key: "p", header: "Simpanan Pokok", align: "right", render: (m) => rp(getMemberSavingsSummary(m.id).pokok) },
    { key: "w", header: "Simpanan Wajib", align: "right", render: (m) => rp(getMemberSavingsSummary(m.id).wajib) },
    { key: "b", header: "Wajib (bulan)", align: "right", render: (m) => Math.round(getMemberSavingsSummary(m.id).wajib / COOPERATIVE_RULES.MONTHLY_SAVINGS) },
    { key: "t", header: "Total", align: "right", render: (m) => <span className="tabular-nums font-bold">{rp(getMemberSavingsSummary(m.id).total)}</span> },
    { key: "l", header: "Setoran Terakhir", render: (m) => fmtDate(last(m.id)) },
  ];
  const total = active.reduce((s, m) => s + getMemberSavingsSummary(m.id).total, 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Rekening Simpanan" description="Satu rekening pokok dan satu wajib per anggota aktif. Klik anggota untuk melihat mutasi." />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4"><StatCard label="Anggota Aktif" value={active.length} /><StatCard label="Total Simpanan" value={rp(total)} variant="highlight" /><StatCard label="Rata-rata / Anggota" value={rp(active.length ? total / active.length : 0)} /></div>
      <Card><DataTable rows={active} columns={columns} rowKey={(m) => m.id} searchText={(m) => `${m.memberNumber} ${m.fullName}`} onRowClick={(m) => navigate(ROUTES.admin.simpanan.rekening.detail.replace(":id", m.id))} /></Card>
    </div>
  );
}
