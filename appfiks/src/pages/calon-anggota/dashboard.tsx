import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { COOPERATIVE_INFO, COOPERATIVE_RULES } from "@/config/constants/rules";
import { useMe } from "@/hooks/useMe";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader, { Card } from "@/components/common/PageHeader";
import NoAnggotaProfile from "@/components/common/NoMemberProfile";
import AnggotaStatusBadge from "@/components/members/MemberStatusBadge";
import CalonSteps from "@/components/anggota/CalonSteps";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchAnggotaDocuments } from "@/store/slices/anggotaSlice";
import { fmtDate, rp } from "@/utils/format";

export default function CalonAnggotaDashboardPage() {
  const { me } = useMe();
  const dispatch = useAppDispatch();
  const anggotaId = me?.id;
  const documents = useAppSelector(
    (state) => state.anggota.documentsByMemberId[anggotaId ?? ""] ?? [],
  );
  useEffect(() => {
    if (anggotaId) void dispatch(fetchAnggotaDocuments(anggotaId));
  }, [dispatch, anggotaId]);
  if (!me) return <NoAnggotaProfile />;
  const docs = documents.filter((d) => d.memberId === me.id);
  const next = me.status === "PENDING_VERIFICATION" ? "Bawa berkas fisik (KTP & formulir yang ditandatangani) ke kantor untuk diverifikasi sekretaris." : me.status === "PAYMENT_PENDING" ? `Berkas Anda sudah terverifikasi. Bayar Simpanan Pokok ${rp(COOPERATIVE_RULES.BASIC_SAVINGS)} kepada bendahara.` : "Anda sudah menjadi anggota aktif.";

  const displayName = (me.fullName || me.nama_lengkap || me.name || "Calon").split(" ")[0];
  const memberStatus = (me.status as any) || "calon";

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Halo, ${displayName}`}
        description={`No. pendaftaran ${me.memberNumber || me.nomor_anggota || "-"} • daftar ${fmtDate(me.registrationDate || me.created_at)}`}
        actions={<AnggotaStatusBadge status={memberStatus} />}
      />
      <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 font-medium">{next}</div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4"><StatCard label="Simpanan Pokok" value={rp(COOPERATIVE_RULES.BASIC_SAVINGS)} subValue={me.simpananPokokPaid ? "sudah dibayar" : "belum dibayar"} /><StatCard label="Dokumen Diunggah" value={docs.length} subValue={`${docs.filter((d) => d.verificationStatus === "ACCEPTED").length} diterima`} /><StatCard label="Jam Layanan" value={COOPERATIVE_INFO.OFFICE_HOURS} /></div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Tahapan Keanggotaan"><CalonSteps status={memberStatus} /></Card>
        <Card title="Langkah Berikutnya"><div className="grid grid-cols-1 gap-2 text-xs font-semibold">{[[ROUTES.calonAnggota.dokumen, "Kelola dokumen"], [ROUTES.calonAnggota.simpananPokok.root, "Info pembayaran Simpanan Pokok"], [ROUTES.calonAnggota.statusPendaftaran, "Lihat status pendaftaran"], [ROUTES.calonAnggota.profil, "Periksa biodata"]].map(([to, l]) => (<Link key={to} to={to} className="p-3 rounded-xl border border-[#DCE3DE] hover:bg-[#F8FAF7] text-[#17211C]">{l} →</Link>))}</div></Card>
      </div>
    </div>
  );
}
