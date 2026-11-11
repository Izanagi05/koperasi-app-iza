import { Link } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useMe } from "@/hooks/useMe";
import { useAppSelector } from "@/store/hooks";
import { StatCard } from "@/components/ui/StatCard";
import { EmptyState } from "@/components/ui/EmptyState";
import PageHeader, { Card } from "@/components/common/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import NoAnggotaProfile from "@/components/common/NoMemberProfile";
import { paidAmount } from "@/services/ops/shuOps";
import { rp } from "@/utils/format";

export default function AnggotaShuIndexPage() {
  const { me } = useMe();
  const shu = useAppSelector((s) => s.shu);
  if (!me) return <NoAnggotaProfile />;

  const mine = shu.recipients.filter((r) => r.memberId === me.id).map((r) => ({ r, calc: shu.calculations.find((c) => c.id === r.calculationId)! })).filter((x) => x.calc && x.calc.status !== "CANCELLED");
  const current = mine.find((x) => x.calc.status === "APPROVED") ?? mine.sort((a, b) => b.calc.version - a.calc.version)[0];
  if (!current) return <EmptyState title="Belum Ada SHU" description="Hak SHU Anda akan tampil setelah perhitungan tahun buku berjalan disetujui rapat/pengurus." />;

  const { r, calc } = current;
  const year = shu.periods.find((p) => p.id === calc.shuPeriodId)?.fiscalYear;
  const comps = shu.recipientDetails.filter((c) => c.recipientResultId === r.id);
  const paid = paidAmount(shu.payments, r.id);
  const final = calc.status === "APPROVED";

  return (
    <div className="space-y-6">
      <PageHeader title={`SHU Tahun ${year}`} description="Sisa Hasil Usaha dibagi berdasarkan simpanan, jasa pinjaman, dan pembelian Anda." actions={<><StatusBadge status={calc.status} size="md" /><Link to={ROUTES.anggota.shu.riwayat} className="text-xs font-semibold text-[#09A46E] hover:underline">Riwayat SHU →</Link></>} />
      {!final && <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium">Perhitungan ini belum disetujui, angka dapat berubah.</div>}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4"><StatCard label="Hak Bruto" value={rp(r.grossShu)} /><StatCard label="Potongan" value={rp(r.totalDeductions)} /><StatCard label="Hak Bersih" value={rp(r.netShu)} variant="highlight" /><StatCard label="Sisa Belum Dibayar" value={rp(final ? r.netShu - paid : r.netShu)} subValue={final ? `dibayar ${rp(paid)}` : "menunggu persetujuan"} /></div>
      <Card title="Rincian Komponen">
        <div className="overflow-x-auto"><table className="w-full text-xs"><thead><tr className="border-b border-[#DCE3DE] text-[10px] uppercase tracking-wider text-[#7A857F]"><th className="py-2 text-left font-medium">Komponen</th><th className="text-right font-medium">Basis Anda</th><th className="text-right font-medium">Basis Seluruh Anggota</th><th className="text-right font-medium">SHU</th></tr></thead>
          <tbody className="divide-y divide-[#F0F3EF]">{comps.map((c) => (<tr key={c.id}><td className="py-2.5 font-semibold">{shu.schemeComponents.find((k) => k.id === c.schemeComponentId)?.name}</td><td className="text-right tabular-nums">{rp(c.recipientBasisAmount)}</td><td className="text-right tabular-nums text-[#526158]">{rp(c.collectiveBasisAmount)}</td><td className="text-right tabular-nums font-bold">{rp(c.shuAmount)}</td></tr>))}</tbody></table></div>
        <p className="text-[11px] text-[#7A857F]">SHU komponen = basis Anda ÷ basis seluruh anggota × alokasi komponen. Potongan pajak mengikuti aturan koperasi.</p>
      </Card>
    </div>
  );
}
