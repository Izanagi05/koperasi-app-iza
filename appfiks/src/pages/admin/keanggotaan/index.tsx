import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { verifyAnggota } from "@/store/slices/anggotaSlice";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  IconSearch,
  IconPenggunaCheck,
  IconAnggota,
  IconShield,
} from "@/components/ui/Icons";
import { useNotice } from "@/hooks/useNotice";
import AnggotaVerificationModal from "@/components/members/MemberVerificationModal";
import type { Anggota } from "@/types";
import { fetchAkunKasBank } from "@/store/slices/akuntansiSlice";

/* =========================================================
   CONSTANTS
========================================================= */

const PENDING_MEMBERSHIP_STATUSES = [
  "menunggu_verifikasi",
  "menunggu_revisi",
  "menunggu_sp",
];

/* =========================================================
   HELPERS
========================================================= */

const getStatusKeanggotaan = (anggota: Anggota): string =>
  (anggota as Anggota & {
    status_keanggotaan?: string;
  }).status_keanggotaan || "";

const getStatusKeanggotaanLabel = (status: string) => {
  const statuses: Record<string, string> = {
    menunggu_verifikasi: "Menunggu Verifikasi",
    menunggu_revisi: "Menunggu Revisi",
    menunggu_sp: "Menunggu Simpanan Pokok",
    aktif: "Aktif",
    keluar: "Keluar",
  };

  return statuses[status] || "Tidak diketahui";
};

const getStatusKeanggotaanVariant = (
  status: string,
): "success" | "warning" | "info" => {
  if (status === "aktif") return "success";
  if (status === "menunggu_sp") return "info";

  return "warning";
};

const formatDateTime = (value?: string | null) => {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

/* =========================================================
   PAGE
========================================================= */

export default function AdminKeanggotaanIndexPage() {
  const dispatch = useAppDispatch();

  const currentPengguna = useAppSelector(
    (state) => state.autentikasi.currentUser,
  );

  const anggota = useAppSelector(
    (state) => state.anggota.allItems,
  );

  const simpanan = useAppSelector(
    (state) => state.simpanan.allItems,
  );

  const { akunKasBank } = useAppSelector(
  (state) => state.akuntansi,
);
useEffect(() => {
  dispatch(fetchAkunKasBank());
}, [dispatch]);

  const [activeTab, setActiveTab] = useState<
    "calon" | "aktif"
  >("calon");

  const [searchQuery, setSearchQuery] = useState("");

  // ID anggota yang sedang dibuka di modal.
  const [selectedAnggotaId, setSelectedAnggotaId] = useState<
    string | null
  >(null);

  // Perubahan sementara agar tabel langsung mengikuti hasil aksi.
  const [anggotaStatusOverrides, setAnggotaStatusOverrides] =
    useState<Record<string, string>>({});

  const [notice, notify] = useNotice();

  /* =========================================================
     ROLE ACCESS
  ========================================================= */

  const currentRole = currentPengguna.role;

  // Sekretaris dan Ketua dapat melakukan verifikasi pendaftaran.
  const canVerify =
    currentRole === "sekretaris" ||
    currentRole === "ketua";

  // Bendahara dan Ketua dapat mengelola pembayaran SP.
  /* =========================================================
     MEMBER HELPERS
  ========================================================= */

  const getCurrentStatusKeanggotaan = (anggota: Anggota) => {
    const anggotaId = String(anggota.id_anggota);

    return (
      anggotaStatusOverrides[anggotaId] ||
      getStatusKeanggotaan(anggota)
    );
  };

  const getCurrentAnggota = (
    anggotaId: string,
  ): Anggota | null => {
    return (
      anggota.find(
        (anggota) =>
          String(anggota.id_anggota) === anggotaId,
      ) ?? null
    );
  };

  const selectedAnggota = selectedAnggotaId
    ? (() => {
        const foundAnggota =
          getCurrentAnggota(selectedAnggotaId);

        if (!foundAnggota) return null;

        return {
          ...foundAnggota,
          status_keanggotaan:
            getCurrentStatusKeanggotaan(foundAnggota),
        } as Anggota;
      })()
    : null;

  /* =========================================================
     SAVINGS SUMMARY
  ========================================================= */

  const simpananSummary = (anggotaId: string) => {
    const entries = simpanan.filter(
      (entry) => entry.memberId === anggotaId,
    );

    const pokok = entries
      .filter((entry) => entry.type === "POKOK")
      .reduce(
        (sum, entry) => sum + entry.amount,
        0,
      );

    const wajib = entries
      .filter((entry) => entry.type === "WAJIB")
      .reduce(
        (sum, entry) => sum + entry.amount,
        0,
      );

    return {
      pokok,
      wajib,
      total: pokok + wajib,
    };
  };

  /* =========================================================
     VERIFY MEMBERSHIP
  ========================================================= */

  /**
   * Verifikasi pendaftaran oleh Sekretaris atau Ketua.
   *
   * ID yang dikirim adalah id_anggota.
   * Setelah berhasil, status menjadi menunggu_sp.
   */
  const handleVerifyAnggota = async (
    anggotaId: string,
  ): Promise<boolean> => {
    try {
      if (!canVerify) {
        notify(
          "Hanya Sekretaris atau Ketua yang dapat memverifikasi pendaftaran anggota.",
          "error",
        );

        return false;
      }

      const anggota = getCurrentAnggota(anggotaId);

      if (!anggota) {
        notify(
          "Data anggota tidak ditemukan.",
          "error",
        );

        return false;
      }

      const status = getCurrentStatusKeanggotaan(anggota);

      if (
        ![
          "menunggu_verifikasi",
          "menunggu_revisi",
        ].includes(status)
      ) {
        notify(
          "Status anggota tidak dapat diproses pada tahap verifikasi ini.",
          "error",
        );

        return false;
      }

      await dispatch(
        verifyAnggota({
          memberId: anggotaId,
        }),
      ).unwrap();

      setAnggotaStatusOverrides((previous) => ({
        ...previous,
        [anggotaId]: "menunggu_sp",
      }));

      notify(
        "Pendaftaran berhasil diverifikasi. Status anggota berubah menjadi menunggu Simpanan Pokok.",
      );

      return true;
    } catch (error: unknown) {
      notify(
        error instanceof Error
          ? error.message
          : "Verifikasi pendaftaran gagal diproses.",
        "error",
      );

      return false;
    }
  };

  /* =========================================================
     MODAL
  ========================================================= */

  const openAnggotaModal = (anggotaId: string) => {
    setSelectedAnggotaId(anggotaId);
  };

  const closeAnggotaModal = () => {
    setSelectedAnggotaId(null);
  };

  /* =========================================================
     MEMBER LISTS
  ========================================================= */

  const calonList = anggota.filter((anggota) =>
    PENDING_MEMBERSHIP_STATUSES.includes(
      getCurrentStatusKeanggotaan(anggota),
    ),
  );

  const activeList = anggota.filter(
    (anggota) =>
      getCurrentStatusKeanggotaan(anggota) === "aktif",
  );

  const filteredActiveList = activeList.filter(
    (anggota) =>
      (anggota.nama_lengkap ?? "")
        .toLowerCase()
        .includes(searchQuery.toLowerCase()) ||
      (anggota.nik ?? "").includes(searchQuery) ||
      (anggota.nomor_anggota ?? "")
        .toLowerCase()
        .includes(searchQuery.toLowerCase()),
  );

  /* =========================================================
     RENDER
  ========================================================= */

  return (
    <div className="space-y-6">
      {notice}

      {/* HEADER */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-[#17211C] tracking-tight">
            Manajemen Anggota
          </h1>

          <p className="text-xs sm:text-sm text-[#526158] mt-0.5">
            Verifikasi pendaftaran, pengelolaan Simpanan Pokok,
            dan data anggota aktif.
          </p>
        </div>

        {/* TAB SELECTOR */}
        <div className="flex items-center gap-1.5 bg-[#F8FAF7] p-1 rounded-xl border border-[#DCE3DE] text-xs">
          <button
            onClick={() => setActiveTab("calon")}
            className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
              activeTab === "calon"
                ? "bg-white text-[#17211C] font-semibold shadow-xs"
                : "text-[#526158] hover:text-[#17211C]"
            }`}
          >
            Calon Anggota ({calonList.length})
          </button>

          <button
            onClick={() => setActiveTab("aktif")}
            className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
              activeTab === "aktif"
                ? "bg-white text-[#17211C] font-semibold shadow-xs"
                : "text-[#526158] hover:text-[#17211C]"
            }`}
          >
            Anggota Aktif ({activeList.length})
          </button>
        </div>
      </div>

      {/* =====================================================
          TAB 1: CALON ANGGOTA
      ===================================================== */}

      {activeTab === "calon" && (
        <div className="bg-white rounded-2xl p-6 border border-[#DCE3DE] shadow-xs space-y-4">
          <div className="border-b border-[#F0F3EF] pb-3">
            <h2 className="text-base font-bold text-[#17211C]">
              Antrean Verifikasi dan Aktivasi Anggota
            </h2>

            <p className="text-xs text-[#526158] mt-0.5">
              Sekretaris memeriksa pendaftaran. Setelah diverifikasi,
              Bendahara mengelola pembayaran Simpanan Pokok dan
              proses aktivasi anggota.
            </p>
          </div>

          {calonList.length === 0 ? (
            <EmptyState
              icon={<IconPenggunaCheck size={28} />}
              title="Tidak Ada Calon Anggota dalam Antrean"
              description="Tidak ada anggota yang sedang menunggu verifikasi atau penyelesaian Simpanan Pokok."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#DCE3DE] text-xs text-[#7A857F] uppercase tracking-wider">
                    <th className="py-2.5 font-medium">
                      No. Registrasi
                    </th>

                    <th className="py-2.5 font-medium">
                      Nama Calon
                    </th>

                    <th className="py-2.5 font-medium">
                      NIK
                    </th>

                    <th className="py-2.5 font-medium">
                      Kontak & Alamat
                    </th>

                    <th className="py-2.5 font-medium">
                      Status Proses
                    </th>

                    <th className="py-2.5 font-medium text-right">
                      Aksi
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F0F3EF]">
                  {calonList.map((calon) => {
                    const status =
                      getCurrentStatusKeanggotaan(calon);

                    return (
                      <tr
                        key={calon.id_anggota}
                        className="hover:bg-[#F8FAF7] transition-colors"
                      >
                        <td className="py-3 font-mono text-xs text-[#0B6B4F] font-semibold">
                          {calon.nomor_anggota}
                        </td>

                        <td className="py-3">
                          <div className="font-semibold text-[#17211C]">
                            {calon.nama_lengkap}
                          </div>

                          <div className="text-xs text-[#7A857F]">
                            {calon.pekerjaan}
                          </div>
                        </td>

                        <td className="py-3 font-mono text-xs text-[#526158]">
                          {calon.nik}
                        </td>

                        <td className="py-3 text-xs text-[#526158]">
                          <div>{calon.nomor_telepon}</div>

                          <div className="text-[#7A857F] text-[11px] truncate max-w-xs">
                            {calon.alamat}
                          </div>
                        </td>

                        <td className="py-3">
                          <Badge
                            variant={getStatusKeanggotaanVariant(status)}
                            size="sm"
                          >
                            {getStatusKeanggotaanLabel(status)}
                          </Badge>
                        </td>

                        <td className="py-3 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              openAnggotaModal(
                                String(calon.id_anggota),
                              )
                            }
                            className="flex items-center gap-1.5 ml-auto"
                          >
                            <IconShield size={14} />
                            {status === "menunggu_sp"
                              ? "Jadikan Anggota"
                              : "Proses"}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* =====================================================
          TAB 2: ANGGOTA AKTIF
      ===================================================== */}

      {activeTab === "aktif" && (
        <div className="bg-white rounded-2xl p-6 border border-[#DCE3DE] shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#17211C]">
              Daftar Anggota Aktif Koperasi ({activeList.length})
            </h2>

            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(event) =>
                  setSearchQuery(event.target.value)
                }
                placeholder="Cari nama, NIK, atau nomor anggota..."
                className="w-full sm:w-64 pl-8 pr-3 py-1.5 text-xs rounded-xl border border-[#DCE3DE] focus:border-[#0B6B4F] focus:outline-none bg-[#F8FAF7]"
              />

              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#7A857F]">
                <IconSearch size={14} />
              </span>
            </div>
          </div>

          {filteredActiveList.length === 0 ? (
            <EmptyState
              icon={<IconAnggota size={28} />}
              title="Tidak Ditemukan Anggota"
              description={
                searchQuery
                  ? "Tidak ada anggota aktif yang cocok dengan kriteria pencarian."
                  : "Belum ada data anggota aktif."
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#DCE3DE] text-xs text-[#7A857F] uppercase tracking-wider">
                    <th className="py-2.5 font-medium">
                      No. Anggota
                    </th>

                    <th className="py-2.5 font-medium">
                      Nama Lengkap
                    </th>

                    <th className="py-2.5 font-medium">
                      NIK
                    </th>

                    <th className="py-2.5 font-medium">
                      Simpanan Pokok
                    </th>

                    <th className="py-2.5 font-medium">
                      Total Simpanan
                    </th>

                    <th className="py-2.5 font-medium">
                      Tanggal Bergabung
                    </th>

                    <th className="py-2.5 font-medium text-right">
                      Detail
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#F0F3EF]">
                  {filteredActiveList.map((anggota) => {
                    const sav = simpananSummary(
                      String(anggota.id_anggota),
                    );

                    return (
                      <tr
                        key={anggota.id_anggota}
                        className="hover:bg-[#F8FAF7] transition-colors"
                      >
                        <td className="py-3 font-mono text-xs text-[#0B6B4F] font-semibold">
                          {anggota.nomor_anggota}
                        </td>

                        <td className="py-3">
                          <div className="font-semibold text-[#17211C]">
                            {anggota.nama_lengkap}
                          </div>

                          <div className="text-xs text-[#526158]">
                            {anggota.nomor_telepon}
                          </div>
                        </td>

                        <td className="py-3 font-mono text-xs text-[#526158]">
                          {anggota.nik}
                        </td>

                        <td className="py-3">
                          <Badge variant="success" size="sm">
                            Lunas
                          </Badge>
                        </td>

                        <td className="py-3 font-semibold text-[#17211C] tabular-nums">
                          Rp{sav.total.toLocaleString("id-ID")}
                        </td>

                        <td className="py-3 text-xs text-[#526158]">
                          {formatDateTime(
                            (
                              anggota as Anggota & {
                                diaktifkan_pada?: string | null;
                              }
                            ).diaktifkan_pada ||
                              anggota.created_at,
                          )}
                        </td>

                        <td className="py-3 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              openAnggotaModal(
                                String(anggota.id_anggota),
                              )
                            }
                          >
                            Lihat Profil
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* =====================================================
          MEMBER MODAL
      ===================================================== */}

      <AnggotaVerificationModal
        isOpen={!!selectedAnggota}
        anggota={selectedAnggota}
        role={currentRole}
        cashAccounts={akunKasBank || []}
        onClose={closeAnggotaModal}
        onVerifyAnggota={handleVerifyAnggota}

        /*
         * Callback berikut belum dipasang karena action creator
         * transaksi angsuran, pengajuan pinjaman awal, permintaan
         * revisi, dan aktivasi tanpa pembayaran baru belum ada
         * dalam kode slice yang Anda kirim.
         *
         * Ketika thunk/API-nya tersedia, hubungkan:
         * onRequestRevision
         * onSubmitSpPayment
         * onCreateInitialLoan
         * onActivatePaidMember
         */
      />
    </div>
  );
}