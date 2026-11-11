import { Link, useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useAppSelector } from "@/store/hooks";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader, { Card } from "@/components/common/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import { fmtDate, rp } from "@/utils/format";

export default function AdminPinjamanDetailPage() {
  const { id } = useParams();
  const daftarPinjaman = useAppSelector((state) => state.pinjaman.allItems);
  const daftarAnggota = useAppSelector((state) => state.anggota.allItems);
  const pinjaman = daftarPinjaman.find((l) => l.id === id);
  if (!pinjaman) return <EmptyState title="Pinjaman Tidak Ditemukan" action={<Link to={ROUTES.admin.pinjaman.root} className="text-[#09A46E] font-semibold text-sm">← Daftar pinjaman</Link>} />;
  const anggota = daftarAnggota.find((m) => m.id === pinjaman.memberId);
  const timeline: Array<[string, string | undefined, string | undefined]> = [["Diajukan", pinjaman.applicationDate, pinjaman.memberName], ["Ditinjau", pinjaman.reviewedAt, pinjaman.reviewedBy], ["Disetujui", pinjaman.approvedAt, pinjaman.approvedBy], ["Dicairkan", pinjaman.disbursedAt, pinjaman.disbursedBy], ["Lunas", pinjaman.completedAt, undefined]];

  return (
    <div className="space-y-6">
      <PageHeader title={`Pinjaman ${pinjaman.loanNumber}`} description={`${pinjaman.memberName} (${pinjaman.memberNumber}) • ${pinjaman.purpose}`} actions={<><Link to={ROUTES.admin.pinjaman.root} className="text-xs font-semibold text-[#526158] hover:text-[#17211C]">← Daftar Pinjaman</Link><StatusBadge status={pinjaman.status} size="md" /></>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4"><StatCard label="Pokok Pinjaman" value={rp(pinjaman.principalAmount)} subValue={`${pinjaman.tenorMonths} bulan`} /><StatCard label="Angsuran Pokok / Bulan" value={rp(pinjaman.monthlyInstallment)} /><StatCard label="Sudah Dibayar" value={rp(pinjaman.paidBalance)} /><StatCard label="Sisa Pokok" value={rp(pinjaman.remainingBalance)} variant="highlight" /></div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Riwayat Proses">
          <div className="space-y-3 text-xs">{timeline.map(([k, d, by]) => (<div key={k} className="flex items-start gap-3"><span className={`mt-1 w-2.5 h-2.5 rounded-full ${d ? "bg-[#09A46E]" : "bg-stone-300"}`} /><div><div className="font-semibold text-[#17211C]">{k}</div><div className="text-[#7A857F]">{d ? `${fmtDate(d)}${by ? ` • ${by}` : ""}` : "Belum"}</div></div></div>))}</div>
          {anggota && <div className="pt-3 border-t border-[#F0F3EF] text-xs text-[#526158]">Kontak: {anggota.phone} • {anggota.email}</div>}
        </Card>
        <Card title="Periode & Biaya Admin" className="lg:col-span-2">
          <div className="overflow-x-auto"><table className="w-full text-xs"><thead><tr className="border-b border-[#DCE3DE] text-[10px] uppercase tracking-wider text-[#7A857F]"><th className="py-2 text-left font-medium">Periode</th><th className="text-left font-medium">Rentang</th><th className="text-right font-medium">Biaya Admin</th><th className="text-left font-medium pl-3">Status</th></tr></thead>
            <tbody className="divide-y divide-[#F0F3EF]">{pinjaman.periods.map((p) => (<tr key={p.id}><td className="py-2.5 font-semibold">Periode {p.periodNumber}</td><td>{fmtDate(p.startDate)} – {fmtDate(p.endDate)}</td><td className="text-right tabular-nums">{rp(p.adminFee)}</td><td className="pl-3">{p.adminFeePaid ? <StatusBadge status="PAID" /> : <StatusBadge status="UNPAID" />}</td></tr>))}</tbody></table></div>
        </Card>
      </div>
      <Card title="Jadwal Angsuran Pokok">
        <div className="overflow-x-auto"><table className="w-full text-xs"><thead><tr className="border-b border-[#DCE3DE] text-[10px] uppercase tracking-wider text-[#7A857F]"><th className="py-2 text-left font-medium">Bulan</th><th className="text-left font-medium">Jatuh Tempo</th><th className="text-right font-medium">Angsuran</th><th className="text-right font-medium">Dibayar</th><th className="text-left font-medium pl-3">Status</th></tr></thead>
          <tbody className="divide-y divide-[#F0F3EF]">{pinjaman.installments.map((i) => (<tr key={i.id}><td className="py-2.5 font-semibold">Bulan {i.monthNumber}</td><td>{fmtDate(i.dueDate)}</td><td className="text-right tabular-nums">{rp(i.amount)}</td><td className="text-right tabular-nums">{rp(i.paidAmount)}{i.paidAt ? ` • ${fmtDate(i.paidAt)}` : ""}</td><td className="pl-3"><StatusBadge status={i.status === "PAID" ? "PAID" : i.status === "DUE" ? "UNPAID" : "PENDING"} /></td></tr>))}</tbody></table></div>
      </Card>
    </div>
  );
}
