import { Link, useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { COOPERATIVE_INFO } from "@/config/constants/rules";
import { useMe } from "@/hooks/useMe";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import PageHeader from "@/components/common/PageHeader";
import NoAnggotaProfile from "@/components/common/NoMemberProfile";
import { fmtDate, rp } from "@/utils/format";

// Bukti setoran yang dapat dicetak (halaman karena dicetak penuh).
export default function AnggotaSimpananDetailPage() {
  const { id } = useParams();
  const { me, mySimpanan } = useMe();
  if (!me) return <NoAnggotaProfile />;
  const tx = mySimpanan.find((s) => s.id === id);
  if (!tx) return <EmptyState title="Transaksi Tidak Ditemukan" action={<Link to={ROUTES.anggota.simpanan.transaksi.root} className="text-[#09A46E] font-semibold text-sm">← Riwayat simpanan</Link>} />;
  const rows: Array<[string, string]> = [["No. Referensi", tx.referenceNumber], ["Tanggal", fmtDate(tx.transactionDate)], ["Anggota", `${tx.memberName} (${me.memberNumber})`], ["Jenis", tx.type === "POKOK" ? "Simpanan Pokok" : "Simpanan Wajib"], ["Nominal", rp(tx.amount)], ["Dicatat oleh", tx.recordedBy]];
  return (
    <div className="space-y-6 max-w-xl">
      <PageHeader title="Bukti Setoran Simpanan" description={tx.referenceNumber} actions={<><Link to={ROUTES.anggota.simpanan.transaksi.root} className="text-xs font-semibold text-[#526158] hover:text-[#17211C]">← Riwayat</Link><Button size="sm" variant="outline" onClick={() => window.print()}>Cetak</Button></>} />
      <div className="bg-white rounded-2xl p-6 border border-[#DCE3DE] shadow-xs">
        <div className="text-center border-b-2 border-[#17211C]/70 pb-3 mb-4"><div className="text-sm font-black uppercase">{COOPERATIVE_INFO.NAME}</div><div className="text-xs text-[#526158]">Bukti Setoran Simpanan</div></div>
        {rows.map(([k, v]) => (<div key={k} className="flex justify-between py-2 border-b border-[#F0F3EF] text-xs"><span className="text-[#7A857F]">{k}</span><span className="font-semibold text-[#17211C]">{v}</span></div>))}
        {tx.notes && <p className="mt-3 text-xs text-[#526158]">{tx.notes}</p>}
      </div>
    </div>
  );
}
