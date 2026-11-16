import { useEffect } from "react";
import { Link } from "react-router-dom";

import { ROUTES } from "@/config/routes";
import {
  COOPERATIVE_INFO,
  COOPERATIVE_RULES,
} from "@/config/constants/rules";

import { useAppDispatch, useAppSelector } from "@/store/hooks";

import { StatCard } from "@/components/ui/StatCard";
import PageHeader, { Card } from "@/components/common/PageHeader";
import NoAnggotaProfile from "@/components/common/NoMemberProfile";
import AnggotaStatusBadge from "@/components/members/MemberStatusBadge";
import CalonSteps from "@/components/anggota/CalonSteps";
import CalonAnggotaSimpananPokok from "@/components/anggota/CalonAnggotaSimpananPokok";

import { fetchAnggotaDocuments } from "@/store/slices/anggotaSlice";
import type { AnggotaStatus } from "@/types";
import { rp } from "@/utils/format";

const STATUS_INFORMATION: Record<string, string> = {
  pending:
    "Pendaftaran Anda sudah tercatat dan sedang menunggu proses verifikasi berkas oleh pengurus.",
  menunggu_verifikasi:
    "Pendaftaran Anda sudah tercatat dan sedang menunggu verifikasi data & berkas e-KTP oleh Sekretaris/Ketua. Formulir pembayaran Simpanan Pokok (Rp 100.000) dinonaktifkan sementara dan akan dibuka setelah data Anda dinyatakan terverifikasi.",
  menunggu_revisi:
    "Berkas pendaftaran Anda memerlukan perbaikan. Silakan periksa catatan revisi dari pengurus dan lengkapi kembali dokumen yang diperlukan.",
  menunggu_sp:
    "Berkas pendaftaran Anda telah diverifikasi oleh Sekretaris/Ketua. Formulir pembayaran Simpanan Pokok Rp 100.000 telah terbuka. Silakan selesaikan pembayaran via transfer online atau setor tunai di kantor koperasi.",
  aktif:
    "Keanggotaan Anda sudah aktif. Anda dapat melihat informasi simpanan dan riwayat transaksi melalui menu yang tersedia.",
  keluar:
    "Status keanggotaan Anda telah berakhir. Silakan hubungi pengurus koperasi untuk informasi lebih lanjut.",
};

export default function CalonAnggotaDashboardPage() {
  const dispatch = useAppDispatch();

  const currentPengguna = useAppSelector(
    (state) => state.autentikasi.currentUser,
  );
  const anggota = currentPengguna?.anggota;

  const anggotaId = anggota?.id_anggota;

  const documents = useAppSelector(
    (state) =>
      state.anggota.documentsByMemberId[String(anggotaId ?? "")] ?? [],
  );

  useEffect(() => {
    if (anggotaId) {
      void dispatch(fetchAnggotaDocuments(String(anggotaId)));
    }
  }, [dispatch, anggotaId]);

  if (!currentPengguna || !anggota) {
    return <NoAnggotaProfile />;
  }

  const membershipStatus: AnggotaStatus = (anggota.status_keanggotaan ?? "menunggu_verifikasi") as AnggotaStatus;
  const memberName = currentPengguna.name;
  const nomorAnggota = anggota.nomor_anggota;

  const canPaySavings = membershipStatus === "menunggu_sp";
  const alreadyPaid =
    Number(anggota.total_simpanan_pokok) >=
    Number(COOPERATIVE_RULES.BASIC_SAVINGS);

  const nextInformation =
    STATUS_INFORMATION[membershipStatus] ??
    "Silakan periksa informasi keanggotaan dan simpanan Anda.";

  const acceptedDocuments = documents.filter(
    (document) => document.verificationStatus?.toUpperCase() === "ACCEPTED",
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Halo, ${memberName}`}
        description={`No. anggota ${nomorAnggota}`}
        actions={<AnggotaStatusBadge status={membershipStatus} />}
      />

      <div className={`rounded-2xl border p-4 text-sm font-medium ${
        membershipStatus === "menunggu_sp" || membershipStatus === "aktif"
          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
          : "border-amber-200 bg-amber-50 text-amber-900"
      }`}>
        {nextInformation}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Simpanan Pokok"
          value={rp(COOPERATIVE_RULES.BASIC_SAVINGS)}
          subValue={
            alreadyPaid
              ? "Sudah dibayar"
              : canPaySavings
                ? "Menunggu pembayaran"
                : "Terkunci (menunggu verifikasi)"
          }
        />

        <StatCard
          label="Dokumen Diunggah"
          value={documents.length}
          subValue={`${acceptedDocuments.length} diterima`}
        />

        <StatCard
          label="Jam Layanan"
          value={COOPERATIVE_INFO.OFFICE_HOURS}
        />
      </div>

      <Card title="Informasi Pembayaran Simpanan Pokok">
        <CalonAnggotaSimpananPokok
          memberId={String(anggotaId)}
          memberName={memberName}
          registrationNumber={String(nomorAnggota)}
          canSubmit={canPaySavings}
          alreadyPaid={alreadyPaid}
          fallbackAmount={Number(COOPERATIVE_RULES.BASIC_SAVINGS)}
          // ✅ pass langsung dari auth state, tanpa fetch tambahan
          setoranAwal={anggota.setoran_awal_sp ?? null}
        />
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Tahapan Keanggotaan">
          <CalonSteps status={membershipStatus} />
        </Card>

        <Card title="Langkah Berikutnya">
          <div className="grid grid-cols-1 gap-2 text-xs font-semibold">
            <Link
              to={ROUTES.calonAnggota.dokumen}
              className="rounded-xl border border-[#DCE3DE] p-3 text-[#17211C] hover:bg-[#F8FAF7]"
            >
              Kelola dokumen →
            </Link>

            <Link
              to={ROUTES.calonAnggota.simpananPokok.root}
              className="rounded-xl border border-[#DCE3DE] p-3 text-[#17211C] hover:bg-[#F8FAF7]"
            >
              Informasi pembayaran Simpanan Pokok →
            </Link>

            <Link
              to={ROUTES.calonAnggota.statusPendaftaran}
              className="rounded-xl border border-[#DCE3DE] p-3 text-[#17211C] hover:bg-[#F8FAF7]"
            >
              Lihat status pendaftaran →
            </Link>

            <Link
              to={ROUTES.calonAnggota.profil}
              className="rounded-xl border border-[#DCE3DE] p-3 text-[#17211C] hover:bg-[#F8FAF7]"
            >
              Periksa biodata →
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}