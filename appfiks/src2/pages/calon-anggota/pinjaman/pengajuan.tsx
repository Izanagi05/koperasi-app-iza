import { Link } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useMe } from "@/hooks/useMe";
import { useModules } from "@/context/ModulesContext";
import PageHeader, { Card } from "@/components/common/PageHeader";
import NoMemberProfile from "@/components/common/NoMemberProfile";

// Pengajuan pinjaman baru dibuka setelah aktif, kecuali pengurus mengaktifkan produk khusus calon anggota.
export default function CalonAnggotaPinjamanPengajuanPage() {
  const { me } = useMe();
  const { master } = useModules();
  if (!me) return <NoMemberProfile />;
  const product = master.loanProducts.find((p) => p.forProspectiveMembers && p.isActive);
  return (
    <div className="space-y-6">
      <PageHeader title="Pengajuan Pinjaman" description="Fitur pinjaman untuk anggota aktif." />
      <Card>
        {product ? <p className="text-sm text-[#17211C]">Produk <b>{product.name}</b> tersedia untuk calon anggota. Hubungi sekretariat untuk pengajuan.</p> : (
          <div className="space-y-3 text-sm text-[#526158]"><p>Pengajuan pinjaman <b>belum tersedia</b> untuk calon anggota. Selesaikan verifikasi berkas dan pembayaran simpanan pokok agar menjadi anggota aktif.</p><Link to={ROUTES.calonAnggota.statusPendaftaran} className="inline-block text-[#0B6B4F] font-semibold text-xs hover:underline">Lihat status pendaftaran →</Link></div>
        )}
      </Card>
    </div>
  );
}
