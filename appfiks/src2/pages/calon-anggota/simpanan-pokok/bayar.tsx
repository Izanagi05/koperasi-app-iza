import { Link } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { COOPERATIVE_INFO, COOPERATIVE_RULES } from "@/config/constants/rules";
import { useMe } from "@/hooks/useMe";
import { Button } from "@/components/ui/Button";
import PageHeader, { Card } from "@/components/common/PageHeader";
import NoAnggotaProfile from "@/components/common/NoMemberProfile";
import { rp } from "@/utils/format";

// Pembayaran offline (PRD): halaman ini hanya berisi slip & petunjuk, tidak memproses uang.
export default function CalonAnggotaSimpananPokokBayarPage() {
  const { me } = useMe();
  if (!me) return <NoAnggotaProfile />;
  const ready = me.status === "PAYMENT_PENDING";
  return (
    <div className="space-y-6 max-w-2xl">
      <PageHeader title="Pembayaran Simpanan Pokok" description="Slip pembayaran offline" actions={<><Link to={ROUTES.calonAnggota.simpananPokok.root} className="text-xs font-semibold text-[#526158] hover:text-[#17211C]">← Kembali</Link><Button size="sm" variant="outline" onClick={() => window.print()}>Cetak Slip</Button></>} />
      <Card title="Slip Pembayaran">
        <div className="space-y-2 text-xs">{[["Nama", me.fullName], ["No. Pendaftaran", me.memberNumber], ["Jenis", "Simpanan Pokok (sekali)"], ["Nominal", rp(COOPERATIVE_RULES.BASIC_SAVINGS)], ["Dibayar kepada", "Bendahara koperasi"]].map(([k, v]) => (<div key={k} className="flex justify-between border-b border-[#F0F3EF] py-2"><span className="text-[#7A857F]">{k}</span><span className="font-semibold text-[#17211C]">{v}</span></div>))}</div>
        <div className={`mt-4 p-3.5 rounded-xl border text-xs leading-relaxed ${ready ? "bg-emerald-50 border-emerald-200 text-emerald-900" : "bg-amber-50 border-amber-200 text-amber-900"}`}>{me.simpananPokokPaid ? "Simpanan pokok sudah lunas." : ready ? `Datang ke ${COOPERATIVE_INFO.ADDRESS} (${COOPERATIVE_INFO.OFFICE_HOURS}) membawa slip ini.` : "Berkas fisik Anda belum diverifikasi sekretaris. Pembayaran belum dapat diterima."}</div>
      </Card>
    </div>
  );
}
