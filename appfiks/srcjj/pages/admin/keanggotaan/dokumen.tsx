import { Link, useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useAnggotaFlow } from "@/components/members/useMemberFlow";
import { EmptyState } from "@/components/ui/EmptyState";
import PageHeader, { Card } from "@/components/common/PageHeader";
import AnggotaDocuments from "@/components/members/MemberDocuments";
import { useNotice } from "@/hooks/useNotice";

export default function AdminKeanggotaanDokumenPage() {
  const { id } = useParams();
  const { anggota, canVerify } = useAnggotaFlow();
  const [notice, notify] = useNotice();
  const m = anggota.find((x) => x.id === id);
  if (!m) return <EmptyState title="Anggota Tidak Ditemukan" action={<Link to={ROUTES.admin.keanggotaan.root} className="text-[#09A46E] font-semibold text-sm">← Daftar anggota</Link>} />;
  return (
    <div className="space-y-6">
      <PageHeader title={`Dokumen — ${m.fullName}`} description={m.memberNumber} actions={<Link to={ROUTES.admin.keanggotaan.detail.replace(":id", m.id)} className="text-xs font-semibold text-[#526158] hover:text-[#17211C]">← Profil Anggota</Link>} />
      {notice}
      <Card><AnggotaDocuments anggotaId={m.id} canVerify={canVerify} canUpload={canVerify} onNotify={notify} /></Card>
    </div>
  );
}
