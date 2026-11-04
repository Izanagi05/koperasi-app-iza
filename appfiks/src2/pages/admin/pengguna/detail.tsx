import { useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import UsersView from "@/components/users/UsersView";

export default function AdminPenggunaDetailPage() {
  const { id } = useParams();
  return <UsersView openDetailId={id} returnTo={ROUTES.admin.pengguna.root} />;
}
