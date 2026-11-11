import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import PinjamanApplyModal from "@/components/anggota/LoanApplyModal";
import AnggotaPinjamanIndexPage from "./index";

// Form pengajuan berupa modal di atas halaman pinjaman.
export default function AnggotaPinjamanAjukanPage() {
  const navigate = useNavigate();
  const back = () => navigate(ROUTES.anggota.pinjaman.root, { replace: true });
  return (
    <>
      <AnggotaPinjamanIndexPage />
      <PinjamanApplyModal isOpen onClose={back} onSubmitted={back} />
    </>
  );
}
