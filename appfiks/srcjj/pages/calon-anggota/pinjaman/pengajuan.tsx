import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useMe } from "@/hooks/useMe";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchPinjamanProducts } from "@/store/slices/pinjamanSlice";
import PageHeader, { Card } from "@/components/common/PageHeader";
import NoAnggotaProfile from "@/components/common/NoMemberProfile";

// Pengajuan pinjaman baru dibuka setelah aktif, kecuali pengurus mengaktifkan produk khusus calon anggota.
export default function CalonAnggotaPinjamanPengajuanPage() {
  const { me } = useMe();
  const dispatch = useAppDispatch();
  const products = useAppSelector((state) => state.pinjaman.products);
  useEffect(() => {
    void dispatch(fetchPinjamanProducts(false));
  }, [dispatch]);
  if (!me) return <NoAnggotaProfile />;
  const product = products.find((p) => p.forProspectiveMembers && p.isActive);
  return (
    <div className="space-y-6">
      <PageHeader title="Pengajuan Pinjaman" description="Fitur pinjaman untuk anggota aktif." />
      <Card>
        {product ? <p className="text-sm text-[#17211C]">Produk <b>{product.name}</b> tersedia untuk calon anggota. Hubungi sekretariat untuk pengajuan.</p> : (
          <div className="space-y-3 text-sm text-[#526158]"><p>Pengajuan pinjaman <b>belum tersedia</b> untuk calon anggota. Selesaikan verifikasi berkas dan pembayaran simpanan pokok agar menjadi anggota aktif.</p><Link to={ROUTES.calonAnggota.statusPendaftaran} className="inline-block text-[#09A46E] font-semibold text-xs hover:underline">Lihat status pendaftaran →</Link></div>
        )}
      </Card>
    </div>
  );
}
