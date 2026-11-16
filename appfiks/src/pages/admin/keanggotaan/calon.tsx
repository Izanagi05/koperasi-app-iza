import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchAnggota } from "@/store/slices/anggotaSlice";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import ConfirmModal from "@/components/common/ConfirmModal";
import AnggotaStatusBadge from "@/components/members/MemberStatusBadge";
import { MemberManagementSkeleton } from "@/components/ui/Skeleton";
import { useAnggotaFlow } from "@/components/members/useMemberFlow";
import { TambahAnggotaManualModal } from "@/components/members/TambahAnggotaManualModal";
import { Button } from "@/components/ui/Button";
import { IconPlus, IconCheck } from "@/components/ui/Icons";
import { useNotice } from "@/hooks/useNotice";
import { fmtDate } from "@/utils/format";
import type { Anggota } from "@/types";

export default function AdminKeanggotaanCalonPage() {
  const dispatch = useAppDispatch();
  const { anggota, activate } = useAnggotaFlow();
  const anggotaLoading = useAppSelector((state) => state.anggota.loadingAll);
  const navigate = useNavigate();
  const [notice, notify] = useNotice();
  const [dialog, setDialog] = useState<{ kind: "verify" | "activate"; m: Anggota } | null>(null);
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);

  useEffect(() => {
    if (anggota.length === 0) {
      void dispatch(fetchAnggota());
    }
  }, [dispatch, anggota.length]);

  const handleRefresh = async () => {
    await dispatch(fetchAnggota());
  };

  const rows = anggota.filter((m) => {
    const s = String(m.status_keanggotaan || m.status || "").toLowerCase();
    return s === "menunggu_sp" || s === "payment_pending";
  });

  if (anggotaLoading && rows.length === 0) {
    return <MemberManagementSkeleton />;
  }

  const columns: Column<Anggota>[] = [
    {
      key: "n",
      header: "No. Registrasi / Anggota",
      render: (m) => (
        <span className="font-mono font-semibold text-[#09A46E]">
          {m.nomor_register || m.nomor_anggota || m.memberNumber || "-"}
        </span>
      ),
    },
    {
      key: "m",
      header: "Calon Anggota",
      render: (m) => (
        <div>
          <div className="font-semibold text-[#17211C]">{m.nama_lengkap || m.fullName}</div>
          <div className="text-[10px] text-[#7A857F]">{m.pekerjaan || m.occupation || "Warga"}</div>
        </div>
      ),
    },
    {
      key: "k",
      header: "Kontak",
      render: (m) => (
        <div>
          {m.nomor_telepon || m.phone || "-"}
          <div className="text-[10px] text-[#7A857F]">{m.email || "-"}</div>
        </div>
      ),
    },
    {
      key: "d",
      header: "Tgl Daftar",
      render: (m) => fmtDate(m.created_at || m.registrationDate),
    },
    {
      key: "s",
      header: "Status",
      render: (m) => (
        <AnggotaStatusBadge
          status={((m.status_keanggotaan || m.status) as any) || "pending"}
        />
      ),
    },
    {
      key: "x",
      header: "Aksi",
      align: "right",
      render: (m) => (
        <div className="flex justify-end gap-2 font-semibold" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="px-3 py-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
            onClick={() => setDialog({ kind: "activate", m })}
          >
            <IconCheck size={14} />
            Terima & Aktifkan
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <PageHeader
          title="Verifikasi & Registrasi Calon Anggota"
          description="Kelola tiket pendaftaran online dan verifikasi setoran awal Simpanan Pokok (Rp 100.000) untuk aktivasi ke Level 1."
        />
        <Button
          variant="primary"
          size="sm"
          onClick={() => setIsManualModalOpen(true)}
          className="flex items-center gap-1.5 shrink-0"
        >
          <IconPlus size={16} />
          Tambah Anggota Manual (Walk-in)
        </Button>
      </div>

      {notice}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Calon Menunggu Aktivasi"
          value={rows.length}
        />
        <StatCard
          label="Setoran SP Awal"
          value="Rp 100.000"
          subValue="Syarat Akun Level 1"
        />
        <StatCard
          label="Target SP Penuh"
          value="Rp 1.000.000"
          subValue="Syarat Level 3 (Full SHU)"
        />
      </div>

      <Card>
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(m) => String(m.id_anggota || m.id)}
          searchText={(m) =>
            `${m.nomor_register || ""} ${m.nomor_anggota || ""} ${m.nama_lengkap || m.fullName || ""} ${m.nik || ""}`
          }
          onRowClick={(m) =>
            navigate(ROUTES.admin.keanggotaan.detail.replace(":id", String(m.id_anggota || m.id)))
          }
          emptyTitle="Tidak Ada Calon Anggota Menunggu"
          onRefresh={handleRefresh}
          loading={anggotaLoading}
        />
      </Card>

      <ConfirmModal
        isOpen={!!dialog}
        onClose={() => setDialog(null)}
        title="Terima & Aktifkan Anggota (Level 1)"
        confirmLabel="Terima Setoran & Aktifkan"
        message={`Pastikan setoran awal Simpanan Pokok Rp 100.000 dari ${
          dialog?.m.nama_lengkap || dialog?.m.fullName
        } (Tiket: ${dialog?.m.nomor_register || dialog?.m.nomor_anggota}) telah diterima tunai atau diverifikasi via QRIS/Transfer. Anggota akan langsung berstatus Aktif (Level 1) dan tercatat ke kas.`}
        onConfirm={async () => {
          if (!dialog) return;
          try {
            await activate(String(dialog.m.id_anggota || dialog.m.id));
            notify("Anggota berhasil diaktifkan ke Level 1 dan Simpanan Pokok Rp 100.000 tercatat ke kas.");
          } catch (err: unknown) {
            notify(err instanceof Error ? err.message : "Gagal mengaktifkan anggota.", "error");
          }
        }}
      />

      <TambahAnggotaManualModal
        isOpen={isManualModalOpen}
        onClose={() => setIsManualModalOpen(false)}
        onSuccess={() => {
          notify("Anggota baru berhasil ditambahkan dan langsung aktif.");
          window.location.reload();
        }}
      />
    </div>
  );
}
