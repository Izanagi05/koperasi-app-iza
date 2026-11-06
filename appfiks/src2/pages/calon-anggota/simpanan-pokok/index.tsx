import { Link } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { COOPERATIVE_RULES } from "@/config/constants/rules";
import { useMe } from "@/hooks/useMe";
import { StatCard } from "@/components/ui/StatCard";
import { Button } from "@/components/ui/Button";
import PageHeader, { Card } from "@/components/common/PageHeader";
import NoAnggotaProfile from "@/components/common/NoMemberProfile";
import { fmtDate, rp } from "@/utils/format";

export default function CalonAnggotaSimpananPokokPage() {
  const { me } = useMe();
  if (!me) return <NoAnggotaProfile />;
  return (
    <div className="space-y-6">
      <PageHeader title="Simpanan Pokok" description="Dibayar satu kali, secara offline kepada bendahara." actions={!me.simpananPokokPaid && <Link to={ROUTES.calonAnggota.simpananPokok.bayar}><Button size="sm">Cara Pembayaran</Button></Link>} />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4"><StatCard label="Nominal" value={rp(COOPERATIVE_RULES.BASIC_SAVINGS)} /><StatCard label="Status" value={me.simpananPokokPaid ? "Lunas" : me.status === "PAYMENT_PENDING" ? "Siap dibayar" : "Menunggu verifikasi berkas"} variant={me.simpananPokokPaid ? "highlight" : "default"} /><StatCard label="Tanggal Bayar" value={fmtDate(me.simpananPokokPaidAt)} subValue={me.simpananPokokReceiptNumber ?? ""} /></div>
      <Card title="Ketentuan"><ul className="text-xs text-[#526158] space-y-1.5 list-disc pl-4"><li>Pembayaran hanya dapat dilakukan setelah berkas fisik diverifikasi sekretaris.</li><li>Bayar langsung kepada bendahara dan minta kuitansi.</li><li>Setelah dicatat, status Anda otomatis menjadi anggota aktif.</li><li>Simpanan pokok adalah simpanan anggota, bukan pendapatan koperasi.</li></ul></Card>
    </div>
  );
}
