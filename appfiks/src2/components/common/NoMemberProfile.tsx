import { Link } from "react-router-dom";
import { EmptyState } from "@/components/ui/EmptyState";
import { HOME_BY_ROLE } from "@/config/access";
import { useApp } from "@/context/AppContext";

/** Ditampilkan bila pengurus membuka portal anggota/calon dan tidak punya profil keanggotaan. */
export default function NoMemberProfile() {
  const { currentUser } = useApp();
  return (
    <EmptyState
      title="Halaman Khusus Anggota"
      description="Akun ini tidak memiliki profil keanggotaan. Halaman ini hanya menampilkan data pribadi anggota atau calon anggota."
      action={<Link to={HOME_BY_ROLE[currentUser.role]} className="text-[#0B6B4F] font-semibold text-sm">← Kembali ke beranda</Link>}
    />
  );
}
