import { useMe } from "@/hooks/useMe";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import NoMemberProfile from "@/components/common/NoMemberProfile";
import { fmtDate, rp } from "@/utils/format";
import type { SavingsTransaction } from "@/types";

export default function CalonAnggotaRiwayatPembayaranPage() {
  const { me, mySavings } = useMe();
  if (!me) return <NoMemberProfile />;
  const columns: Column<SavingsTransaction>[] = [
    { key: "d", header: "Tanggal", render: (s) => fmtDate(s.transactionDate) },
    { key: "r", header: "Referensi", render: (s) => <span className="font-mono font-semibold text-[#0B6B4F]">{s.referenceNumber}</span> },
    { key: "t", header: "Jenis", render: (s) => (s.type === "POKOK" ? "Simpanan Pokok" : "Simpanan Wajib") },
    { key: "a", header: "Nominal", align: "right", render: (s) => <span className="font-bold tabular-nums">{rp(s.amount)}</span> },
    { key: "b", header: "Dicatat Oleh", render: (s) => s.recordedBy },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Riwayat Pembayaran" description="Pembayaran yang sudah dicatat bendahara." />
      <Card><DataTable rows={mySavings} columns={columns} rowKey={(s) => s.id} emptyTitle="Belum Ada Pembayaran" emptyDescription="Simpanan pokok muncul di sini setelah dibayar dan dicatat bendahara." /></Card>
    </div>
  );
}
