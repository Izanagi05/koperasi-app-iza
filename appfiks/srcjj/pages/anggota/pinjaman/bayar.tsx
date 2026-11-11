import { Link, useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { COOPERATIVE_INFO, COOPERATIVE_RULES } from "@/config/constants/rules";
import { useMe } from "@/hooks/useMe";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import PageHeader, { Card } from "@/components/common/PageHeader";
import NoAnggotaProfile from "@/components/common/NoMemberProfile";
import { fmtDate, rp } from "@/utils/format";

// Pembayaran angsuran dilakukan offline kepada bendahara; halaman ini berisi slip tagihan.
export default function AnggotaPinjamanBayarPage() {
  const { id } = useParams();
  const { me, myPinjaman } = useMe();
  if (!me) return <NoAnggotaProfile />;
  const pinjaman = myPinjaman.find((l) => l.id === id);
  if (!pinjaman) return <EmptyState title="Pinjaman Tidak Ditemukan" action={<Link to={ROUTES.anggota.pinjaman.root} className="text-[#09A46E] font-semibold text-sm">← Pinjaman saya</Link>} />;
  const next = pinjaman.installments.find((i) => i.status !== "PAID");
  const period = next ? pinjaman.periods.find((p) => p.periodNumber === next.periodNumber) : undefined;
  const fee = period && !period.adminFeePaid ? period.adminFee : 0;

  return (
    <div className="space-y-6 max-w-2xl">
      <PageHeader title="Pembayaran Angsuran" description={`${pinjaman.loanNumber} • ${pinjaman.purpose}`} actions={<Link to={ROUTES.anggota.pinjaman.detail.replace(":id", pinjaman.id)} className="text-xs font-semibold text-[#526158] hover:text-[#17211C]">← Detail Pinjaman</Link>} />
      {!next ? <EmptyState title="Tidak Ada Tagihan" description="Seluruh angsuran pinjaman ini sudah lunas." /> : (
        <Card title="Slip Tagihan" actions={<Button size="sm" variant="outline" onClick={() => window.print()}>Cetak</Button>}>
          <div className="space-y-2 text-xs">
            {[["Angsuran", `Bulan ke-${next.monthNumber} (periode ${next.periodNumber})`], ["Jatuh tempo", fmtDate(next.dueDate)], ["Angsuran pokok", rp(next.amount)], [`Biaya admin periode (${rp(COOPERATIVE_RULES.LOAN_ADMIN_FEE)})`, fee ? rp(fee) : "sudah dibayar"]].map(([k, v]) => (<div key={k} className="flex justify-between border-b border-[#F0F3EF] py-2"><span className="text-[#7A857F]">{k}</span><span className="font-semibold text-[#17211C]">{v}</span></div>))}
            <div className="flex justify-between pt-2 text-sm"><span className="font-bold">Total dibawa ke kantor</span><span className="font-bold text-[#09A46E]">{rp(next.amount + fee)}</span></div>
          </div>
          <div className="mt-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">Pembayaran dilakukan <b>langsung kepada bendahara</b> di {COOPERATIVE_INFO.ADDRESS} ({COOPERATIVE_INFO.OFFICE_HOURS}). Minta kuitansi; status angsuran berubah setelah bendahara mencatatnya. Tidak ada denda keterlambatan.</div>
        </Card>
      )}
    </div>
  );
}
