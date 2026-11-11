import { useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import PenggunaView from "@/components/users/UsersView";

export default function AdminPenggunaDetailPage() {
  const { id } = useParams();
  return <PenggunaView openDetailId={id} returnTo={ROUTES.admin.pengguna.root} />;
}
