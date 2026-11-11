import { Link, useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useMe } from "@/hooks/useMe";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCard } from "@/components/ui/StatCard";
import { Button } from "@/components/ui/Button";
import PageHeader, { Card } from "@/components/common/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import NoAnggotaProfile from "@/components/common/NoMemberProfile";
import { fmtDate, rp } from "@/utils/format";

export default function AnggotaPinjamanDetailPage() {
  const { id } = useParams();
  const { me, myPinjaman } = useMe();
  if (!me) return <NoAnggotaProfile />;
  const pinjaman = myPinjaman.find((l) => l.id === id);
  if (!pinjaman) return <EmptyState title="Pinjaman Tidak Ditemukan" action={<Link to={ROUTES.anggota.pinjaman.root} className="text-[#09A46E] font-semibold text-sm">← Pinjaman saya</Link>} />;
  const active = ["ACTIVE", "EXTENDED"].includes(pinjaman.status);

  return (
    <div className="space-y-6">
      <PageHeader title={`Pinjaman ${pinjaman.loanNumber}`} description={pinjaman.purpose} actions={<><Link to={ROUTES.anggota.pinjaman.root} className="text-xs font-semibold text-[#526158] hover:text-[#17211C]">← Pinjaman Saya</Link><StatusBadge status={pinjaman.status} size="md" />{active && <Link to={ROUTES.anggota.pinjaman.bayar.replace(":id", pinjaman.id)}><Button size="sm">Cara Bayar</Button></Link>}</>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4"><StatCard label="Pokok" value={rp(pinjaman.principalAmount)} subValue={`${pinjaman.tenorMonths} bulan`} /><StatCard label="Angsuran / Bulan" value={rp(pinjaman.monthlyInstallment)} /><StatCard label="Sudah Dibayar" value={rp(pinjaman.paidBalance)} /><StatCard label="Sisa Pokok" value={rp(pinjaman.remainingBalance)} variant="highlight" /></div>
      <Card title="Periode & Biaya Administrasi"><div className="space-y-2 text-xs">{pinjaman.periods.map((p) => (<div key={p.id} className="flex justify-between border-b border-[#F0F3EF] py-2"><span>Periode {p.periodNumber}: {fmtDate(p.startDate)} – {fmtDate(p.endDate)}</span><span className="font-semibold">{rp(p.adminFee)} • {p.adminFeePaid ? "dibayar" : "belum"}</span></div>))}</div></Card>
      <Card title="Jadwal Angsuran"><div className="overflow-x-auto"><table className="w-full text-xs"><thead><tr className="border-b border-[#DCE3DE] text-[10px] uppercase tracking-wider text-[#7A857F]"><th className="py-2 text-left font-medium">Bulan</th><th className="text-left font-medium">Jatuh Tempo</th><th className="text-right font-medium">Angsuran</th><th className="text-left font-medium pl-3">Status</th></tr></thead><tbody className="divide-y divide-[#F0F3EF]">{pinjaman.installments.map((i) => (<tr key={i.id}><td className="py-2.5 font-semibold">Bulan {i.monthNumber}</td><td>{fmtDate(i.dueDate)}</td><td className="text-right tabular-nums">{rp(i.amount)}</td><td className="pl-3"><StatusBadge status={i.status === "PAID" ? "PAID" : i.status === "DUE" ? "UNPAID" : "PENDING"} /></td></tr>))}</tbody></table></div></Card>
    </div>
  );
}
