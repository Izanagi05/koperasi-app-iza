import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchAnggota } from "@/store/slices/anggotaSlice";
import { fetchPinjaman } from "@/store/slices/pinjamanSlice";
import { fetchSimpanan } from "@/store/slices/simpananSlice";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import AnggotaStatusBadge from "@/components/members/MemberStatusBadge";
import { MemberManagementSkeleton } from "@/components/ui/Skeleton";
import { fmtDate, rp } from "@/utils/format";
import type { Anggota } from "@/types";

export default function AdminKeanggotaanAnggotaAktifPage() {
  const dispatch = useAppDispatch();
  const anggota = useAppSelector((state) => state.anggota.allItems);
  const anggotaLoading = useAppSelector((state) => state.anggota.loadingAll);
  const pinjaman = useAppSelector((state) => state.pinjaman.allItems);
  const simpanan = useAppSelector((state) => state.simpanan.allItems);
  const navigate = useNavigate();

  useEffect(() => {
    if (anggota.length === 0) {
      void dispatch(fetchAnggota());
    }
    if (simpanan.length === 0) {
      void dispatch(fetchSimpanan());
    }
    if (pinjaman.length === 0) {
      void dispatch(fetchPinjaman());
    }
  }, [dispatch, anggota.length, simpanan.length, pinjaman.length]);

  const handleRefresh = async () => {
    await Promise.all([
      dispatch(fetchAnggota()),
      dispatch(fetchSimpanan()),
      dispatch(fetchPinjaman()),
    ]);
  };

  const active = anggota.filter((m) => {
    const s = String(m.status_keanggotaan || m.status || "").toLowerCase();
    return s === "aktif" || s === "active";
  });

  const simpananSummary = (anggotaId: string | number) => {
    const entries = simpanan.filter(
      (entry) =>
        String(entry.id_anggota ?? entry.memberId ?? (entry.simpanan as any)?.id_anggota) ===
        String(anggotaId),
    );
    const pokok = entries
      .filter(
        (entry) =>
          String(entry.type || (entry.jenis_simpanan as any)?.kode || "").toUpperCase() ===
          "POKOK",
      )
      .reduce((sum, entry) => sum + Number(entry.nominal ?? (entry as any).amount ?? 0), 0);
    const wajib = entries
      .filter(
        (entry) =>
          String(entry.type || (entry.jenis_simpanan as any)?.kode || "").toUpperCase() ===
          "WAJIB",
      )
      .reduce((sum, entry) => sum + Number(entry.nominal ?? (entry as any).amount ?? 0), 0);
    const all = entries.reduce(
      (sum, entry) => sum + Number(entry.nominal ?? (entry as any).amount ?? 0),
      0,
    );
    return { pokok, wajib, total: all };
  };

  const debt = (id: string | number) =>
    pinjaman
      .filter(
        (l) =>
          String(l.id_anggota ?? (l as any).memberId) === String(id) &&
          ["aktif", "active", "extended", "macet"].includes(
            String(l.status || "").toLowerCase(),
          ),
      )
      .reduce((s, l) => s + Number(l.sisa_pinjaman ?? (l as any).remainingBalance ?? 0), 0);

  if (anggotaLoading && active.length === 0) {
    return <MemberManagementSkeleton />;
  }

  const columns: Column<Anggota>[] = [
    {
      key: "n",
      header: "No. Anggota",
      render: (m) => (
        <span className="font-mono font-semibold text-[#09A46E]">
          {m.nomor_anggota || m.memberNumber || m.nomor_register || "-"}
        </span>
      ),
    },
    {
      key: "m",
      header: "Anggota",
      render: (m) => (
        <div>
          <div className="font-semibold text-[#17211C]">
            {m.nama_lengkap || m.fullName}
          </div>
          <div className="text-[10px] text-[#7A857F]">NIK {m.nik || "-"}</div>
        </div>
      ),
    },
    {
      key: "a",
      header: "Aktif Sejak",
      render: (m) => fmtDate(m.diaktifkan_pada || m.activatedAt || m.created_at),
    },
    {
      key: "s",
      header: "Simpanan",
      align: "right",
      render: (m) => {
        const id = m.id_anggota || m.id;
        const total = m.grand_total_simpanan ?? simpananSummary(id).total;
        return rp(total);
      },
    },
    {
      key: "p",
      header: "Sisa Pinjaman",
      align: "right",
      render: (m) => {
        const id = m.id_anggota || m.id;
        const d = debt(id);
        return d > 0 ? (
          <span className="text-amber-700 font-semibold tabular-nums">
            {rp(d)}
          </span>
        ) : (
          "-"
        );
      },
    },
    {
      key: "st",
      header: "Status",
      render: (m) => (
        <AnggotaStatusBadge
          status={((m.status_keanggotaan || m.status) as any) || "aktif"}
        />
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Anggota Aktif"
        description="Daftar seluruh anggota resmi berstatus aktif koperasi Berkah Bersama."
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Anggota Aktif" value={active.length} />
        <StatCard
          label="Total Simpanan Anggota"
          value={rp(
            active.reduce(
              (s, m) =>
                s +
                Number(
                  m.grand_total_simpanan ??
                    simpananSummary(m.id_anggota || m.id).total,
                ),
              0,
            ),
          )}
          variant="highlight"
        />
        <StatCard
          label="Memiliki Pinjaman Berjalan"
          value={active.filter((m) => debt(m.id_anggota || m.id) > 0).length}
        />
      </div>
      <Card>
        <DataTable
          rows={active}
          columns={columns}
          rowKey={(m) => String(m.id_anggota || m.id)}
          searchText={(m) =>
            `${m.nomor_anggota || m.memberNumber || ""} ${m.nama_lengkap || m.fullName || ""} ${m.nik || ""}`
          }
          searchPlaceholder="Cari nama / NIK / nomor anggota..."
          emptyTitle="Tidak Ada Anggota Aktif"
          onRefresh={handleRefresh}
          loading={anggotaLoading}
          onRowClick={(m) =>
            navigate(
              ROUTES.admin.keanggotaan.detail.replace(
                ":id",
                String(m.id_anggota || m.id),
              ),
            )
          }
        />
      </Card>
    </div>
  );
}
