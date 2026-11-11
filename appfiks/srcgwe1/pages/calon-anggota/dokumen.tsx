import { useMe } from "@/hooks/useMe";
import PageHeader, { Card } from "@/components/common/PageHeader";
import NoAnggotaProfile from "@/components/common/NoMemberProfile";
import AnggotaDocuments from "@/components/members/MemberDocuments";
import { useNotice } from "@/hooks/useNotice";

export default function CalonAnggotaDokumenPage() {
  const { me } = useMe();
  const [notice, notify] = useNotice();
  if (!me) return <NoAnggotaProfile />;
  return (
    <div className="space-y-6">
      <PageHeader title="Dokumen Pendaftaran" description="Unggah salinan KTP dan formulir. Berkas asli/fisik tetap dibawa ke kantor untuk diperiksa sekretaris." />
      {notice}
      <Card><AnggotaDocuments anggotaId={me.id} canUpload={me.status === "PENDING_VERIFICATION"} onNotify={notify} /></Card>
    </div>
  );
}
