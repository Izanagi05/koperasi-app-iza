import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useAppSelector } from "@/store/hooks";
import { COOPERATIVE_RULES } from "@/config/constants/rules";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import { fmtDate, rp } from "@/utils/format";
import type { Anggota } from "@/types";

export default function AdminSimpananRekeningIndexPage() {
  const anggota = useAppSelector((state) => state.anggota.allItems);
  const simpanan = useAppSelector((state) => state.simpanan.allItems);
  const jenisSimpananItems = useAppSelector((state) => state.simpanan.jenisSimpananItems);
  const monthlySavingsAmount = Number(
    jenisSimpananItems.find((j) => String(j.kode || "").toUpperCase() === "WAJIB")?.nominal_standar
  ) || COOPERATIVE_RULES.MONTHLY_SAVINGS || 50_000;
  const navigate = useNavigate();
  const active = anggota.filter((m) => m.status === "ACTIVE");
  const last = (id: string) => simpanan.filter((s) => s.memberId === id).map((s) => s.transactionDate).sort().pop();
  const summaries = new Map<string, { pokok: number; wajib: number; total: number }>();
  simpanan.forEach((entry) => {
    const summary = summaries.get(entry.memberId) ?? { pokok: 0, wajib: 0, total: 0 };
    if (entry.type === "POKOK") summary.pokok += entry.amount;
    if (entry.type === "WAJIB") summary.wajib += entry.amount;
    summary.total += entry.amount;
    summaries.set(entry.memberId, summary);
  });
  const summaryOf = (anggotaId: string) => summaries.get(anggotaId) ?? { pokok: 0, wajib: 0, total: 0 };

  const columns: Column<Anggota>[] = [
    { key: "n", header: "No. Anggota", render: (m) => <span className="font-mono font-semibold text-[#09A46E]">{m.memberNumber}</span> },
    { key: "m", header: "Anggota", render: (m) => <span className="font-semibold text-[#17211C]">{m.fullName}</span> },
    { key: "p", header: "Simpanan Pokok", align: "right", render: (m) => rp(summaryOf(m.id).pokok) },
    { key: "w", header: "Simpanan Wajib", align: "right", render: (m) => rp(summaryOf(m.id).wajib) },
    { key: "b", header: "Wajib (bulan)", align: "right", render: (m) => Math.round(summaryOf(m.id).wajib / monthlySavingsAmount) },
    { key: "t", header: "Total", align: "right", render: (m) => <span className="tabular-nums font-bold">{rp(summaryOf(m.id).total)}</span> },
    { key: "l", header: "Setoran Terakhir", render: (m) => fmtDate(last(m.id)) },
  ];
  const total = active.reduce((sum, anggota) => sum + summaryOf(anggota.id).total, 0);

  return (
    <div className="space-y-6">
      <PageHeader title="Rekening Simpanan" description="Satu rekening pokok dan satu wajib per anggota aktif. Klik anggota untuk melihat mutasi." />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4"><StatCard label="Anggota Aktif" value={active.length} /><StatCard label="Total Simpanan" value={rp(total)} variant="highlight" /><StatCard label="Rata-rata / Anggota" value={rp(active.length ? total / active.length : 0)} /></div>
      <Card><DataTable rows={active} columns={columns} rowKey={(m) => m.id} searchText={(m) => `${m.memberNumber} ${m.fullName}`} onRowClick={(m) => navigate(ROUTES.admin.simpanan.rekening.detail.replace(":id", m.id))} /></Card>
    </div>
  );
}
