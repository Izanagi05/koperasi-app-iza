import { useMe } from "@/hooks/useMe";
import { useAppSelector } from "@/store/hooks";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import NoAnggotaProfile from "@/components/common/NoMemberProfile";
import { paidAmount } from "@/services/ops/shuOps";
import { rp } from "@/utils/format";
import type { ShuRecipient } from "@/types/cooperative-modules";

export default function AnggotaShuRiwayatPage() {
  const { me } = useMe();
  const shu = useAppSelector((s) => s.shu);
  if (!me) return <NoAnggotaProfile />;
  const rows = shu.recipients.filter((r) => r.memberId === me.id && shu.calculations.find((c) => c.id === r.calculationId)?.status !== "CANCELLED");
  const calcOf = (r: ShuRecipient) => shu.calculations.find((c) => c.id === r.calculationId);

  const columns: Column<ShuRecipient>[] = [
    { key: "y", header: "Tahun", render: (r) => <span className="font-semibold">SHU {shu.periods.find((p) => p.id === calcOf(r)?.shuPeriodId)?.fiscalYear} (v{calcOf(r)?.version})</span> },
    { key: "g", header: "Bruto", align: "right", render: (r) => rp(r.grossShu) },
    { key: "d", header: "Potongan", align: "right", render: (r) => rp(r.totalDeductions) },
    { key: "n", header: "Bersih", align: "right", render: (r) => <span className="font-bold tabular-nums">{rp(r.netShu)}</span> },
    { key: "p", header: "Dibayar", align: "right", render: (r) => rp(paidAmount(shu.payments, r.id)) },
    { key: "s", header: "Status", render: (r) => <StatusBadge status={calcOf(r)?.status === "APPROVED" ? r.paymentStatus : (calcOf(r)?.status ?? "DRAFT")} /> },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Riwayat SHU" description="Hak SHU Anda dari tahun ke tahun." />
      <Card><DataTable rows={rows} columns={columns} rowKey={(r) => r.id} emptyTitle="Belum Ada Riwayat SHU" /></Card>
    </div>
  );
}
