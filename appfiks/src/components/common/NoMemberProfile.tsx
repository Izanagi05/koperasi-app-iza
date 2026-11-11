import { Link } from "react-router-dom";
import { EmptyState } from "@/components/ui/EmptyState";
import { HOME_BY_ROLE } from "@/config/access";
import { useAppSelector } from "@/store/hooks";

/** Ditampilkan bila pengurus membuka portal anggota/calon dan tidak punya profil keanggotaan. */
export default function NoAnggotaProfile() {
  const currentPengguna = useAppSelector((state) => state.autentikasi.currentUser);
  return (
    <EmptyState
      title="Halaman Khusus Anggota"
      description="Akun ini tidak memiliki profil keanggotaan. Halaman ini hanya menampilkan data pribadi anggota atau calon anggota."
      action={<Link to={HOME_BY_ROLE[currentPengguna.role]} className="text-[#09A46E] font-semibold text-sm">← Kembali ke beranda</Link>}
    />
  );
}
