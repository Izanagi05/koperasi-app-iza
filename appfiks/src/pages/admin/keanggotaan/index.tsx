
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useAppDispatch, useAppSelector } from "@/store/hooks";

import { verifyAnggota } from "@/store/slices/anggotaSlice";
import { fetchAkunKasBank } from "@/store/slices/akuntansiSlice";

import { useNotice } from "@/hooks/useNotice";

import AnggotaVerificationModal from "@/components/members/MemberVerificationModal";
import MemberManagementTables from "@/components/members/MemberManagementTables";
import MemberManagementActionModal from "@/components/members/MemberManagementActionModal";

import type { Anggota } from "@/types";

/* =========================================================
   CONSTANTS
========================================================= */

const PENDING_MEMBERSHIP_STATUSES = [
  "menunggu_verifikasi",
  "menunggu_revisi",
  "menunggu_sp",
];

/* =========================================================
   TYPES
========================================================= */

interface SavingsSummary {
  pokok: number;
  wajib: number;
  total: number;
}

interface SavingsTypeRelation {
  id_jenis_simpanan?: number | string;
  kode?: string;
  nama?: string;
}

interface SavingsAccountRelation {
  id_anggota?: number | string;
  id_jenis_simpanan?: number | string;
  jenis_simpanan?: SavingsTypeRelation | null;
}

interface SavingsRecord {
  id_transaksi_simpanan?: number;
  id_simpanan?: number | string;
  id_anggota?: number | string;
  id_jenis_simpanan?: number | string;

  memberId?: number | string;

  nominal?: number | string | null;
  amount?: number | string | null;

  status?: string | null;
  type?: string;
  typeCode?: string;

  jenis_simpanan?: SavingsTypeRelation | null;
  simpanan?: SavingsAccountRelation | null;

  transaksi?: SavingsRecord[];
}

interface SavingsTypeOption {
  id: string;
  code: string;
  name: string;
}

/* =========================================================
   HELPERS
========================================================= */

/**
 * Mengubah unknown menjadi object yang aman dibaca.
 */
function toRecord(
  value: unknown,
): Record<string, unknown> {
  if (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  ) {
    return value as Record<string, unknown>;
  }

  return {};
}

/**
 * Mendukung:
 * - Array langsung.
 * - Laravel paginate: { data: [...] }
 * - Response API: { data: { data: [...] } }
 */
function extractArray(value: unknown): unknown[] {
  if (Array.isArray(value)) {
    return value;
  }

  const record = toRecord(value);

  if (Array.isArray(record.data)) {
    return record.data;
  }

  const nestedData = toRecord(record.data);

  if (Array.isArray(nestedData.data)) {
    return nestedData.data;
  }

  return [];
}

/**
 * Normalisasi data anggota.
 */
function extractMembers(value: unknown): Anggota[] {
  return extractArray(value) as Anggota[];
}

/**
 * Normalisasi transaksi simpanan.
 */
function extractSavingsRecords(
  value: unknown,
): SavingsRecord[] {
  return extractArray(value) as SavingsRecord[];
}

/**
 * Normalisasi master jenis simpanan.
 */
function extractSavingsTypes(
  value: unknown,
): SavingsTypeOption[] {
  return extractArray(value)
    .map((item) => {
      const record = toRecord(item);

      const id =
        record.id_jenis_simpanan ??
        record.id;

      if (id === undefined || id === null) {
        return null;
      }

      return {
        id: String(id),
        code: String(
          record.kode ?? record.code ?? "",
        ).toUpperCase(),
        name: String(
          record.nama ?? record.name ?? "Jenis Simpanan",
        ),
      };
    })
    .filter(
      (item): item is SavingsTypeOption =>
        item !== null,
    );
}

/**
 * Mendapatkan status anggota.
 */
const getStatusKeanggotaan = (
  anggota: Anggota,
): string =>
  (
    anggota as Anggota & {
      status_keanggotaan?: string;
    }
  ).status_keanggotaan || "";

/**
 * Label status keanggotaan.
 */
const getStatusKeanggotaanLabel = (
  status: string,
): string => {
  const statuses: Record<string, string> = {
    menunggu_verifikasi: "Menunggu Verifikasi",
    menunggu_revisi: "Menunggu Revisi",
    menunggu_sp: "Menunggu Simpanan Pokok",
    aktif: "Aktif",
    keluar: "Keluar",
  };

  return statuses[status] || "Tidak diketahui";
};

/**
 * Warna status keanggotaan.
 */
const getStatusKeanggotaanVariant = (
  status: string,
): "success" | "warning" | "info" => {
  if (status === "aktif") return "success";
  if (status === "menunggu_sp") return "info";

  return "warning";
};

/**
 * Menentukan apakah transaksi simpanan sudah diterima.
 */
function isAcceptedSavings(status?: string | null) {
  if (!status) return true;

  return ["diterima", "terverifikasi"].includes(
    status.toLowerCase(),
  );
}

/* =========================================================
   PAGE
========================================================= */

export default function AdminKeanggotaanIndexPage() {
  const dispatch = useAppDispatch();

  /* =======================================================
     REDUX
  ======================================================= */

  const currentPengguna = useAppSelector(
    (state) => state.autentikasi.currentUser,
  );

  const anggotaRaw = useAppSelector(
    (state) => state.anggota.allItems,
  );

  const simpananRaw = useAppSelector(
    (state) => state.simpanan.allItems,
  );

  const savingsTypesRaw = useAppSelector(
    (state) => state.referensi.savingsTypes,
  );

  const { akunKasBank } = useAppSelector(
    (state) => state.akuntansi,
  );

  /* =======================================================
     EFFECT
  ======================================================= */

  useEffect(() => {
    dispatch(fetchAkunKasBank());
  }, [dispatch]);

  /* =======================================================
     LOCAL STATE
  ======================================================= */

  const [activeTab, setActiveTab] = useState<
    "calon" | "aktif"
  >("calon");

  const [selectedAnggotaId, setSelectedAnggotaId] =
    useState<string | null>(null);

  const [anggotaStatusOverrides, setAnggotaStatusOverrides] =
    useState<Record<string, string>>({});

  const [isActionModalOpen, setIsActionModalOpen] =
    useState(false);

  const [notice, notify] = useNotice();

  /* =======================================================
     NORMALIZATION
  ======================================================= */

  const anggota = useMemo(
    () => extractMembers(anggotaRaw),
    [anggotaRaw],
  );

  const simpanan = useMemo(
    () => extractSavingsRecords(simpananRaw),
    [simpananRaw],
  );

  const savingsTypes = useMemo(
    () => extractSavingsTypes(savingsTypesRaw),
    [savingsTypesRaw],
  );

  const savingsTypeMap = useMemo(
    () =>
      new Map(
        savingsTypes.map((type) => [
          type.id,
          type.code,
        ]),
      ),
    [savingsTypes],
  );

  /* =======================================================
     ROLE ACCESS
  ======================================================= */

  const currentRole = currentPengguna?.role ?? "";

  const canVerify =
    currentRole === "sekretaris" ||
    currentRole === "ketua";

  const canManageMembers =
    currentRole === "sekretaris" ||
    currentRole === "ketua";

  /* =======================================================
     MEMBER STATUS
  ======================================================= */

  const getCurrentStatusKeanggotaan = useCallback(
    (dataAnggota: Anggota): string => {
      const anggotaId = String(
        dataAnggota.id_anggota,
      );

      return (
        anggotaStatusOverrides[anggotaId] ||
        getStatusKeanggotaan(dataAnggota)
      );
    },
    [anggotaStatusOverrides],
  );

  /* =======================================================
     FIND MEMBER
  ======================================================= */

  const getCurrentAnggota = useCallback(
    (anggotaId: string): Anggota | null => {
      return (
        anggota.find(
          (item) =>
            String(item.id_anggota) === anggotaId,
        ) ?? null
      );
    },
    [anggota],
  );

  /* =======================================================
     SELECTED MEMBER
  ======================================================= */

  const selectedAnggota = useMemo(() => {
    if (!selectedAnggotaId) return null;

    const foundAnggota =
      getCurrentAnggota(selectedAnggotaId);

    if (!foundAnggota) return null;

    return {
      ...foundAnggota,
      status_keanggotaan:
        getCurrentStatusKeanggotaan(foundAnggota),
    } as Anggota;
  }, [
    selectedAnggotaId,
    getCurrentAnggota,
    getCurrentStatusKeanggotaan,
  ]);

  /* =======================================================
     SAVINGS SUMMARY
  ======================================================= */

  const getSavingsSummary = useCallback(
    (anggotaId: string): SavingsSummary => {
      /**
       * Transaksi dapat berasal dari:
       * 1. TransaksiSimpanan langsung.
       * 2. Rekening Simpanan dengan relasi transaksi.
       */
      const entries = simpanan.flatMap((record) => {
        if (
          Array.isArray(record.transaksi) &&
          record.transaksi.length > 0
        ) {
          return record.transaksi.map((transaction) => ({
            ...transaction,

            id_anggota:
              transaction.id_anggota ??
              record.id_anggota,

            memberId:
              transaction.memberId ??
              record.memberId,

            id_jenis_simpanan:
              transaction.id_jenis_simpanan ??
              record.id_jenis_simpanan,

            jenis_simpanan:
              transaction.jenis_simpanan ??
              record.jenis_simpanan,

            simpanan:
              transaction.simpanan ?? {
                id_anggota: record.id_anggota,
                id_jenis_simpanan:
                  record.id_jenis_simpanan,
                jenis_simpanan:
                  record.jenis_simpanan,
              },
          }));
        }

        return [record];
      });

      let pokok = 0;
      let wajib = 0;

      for (const entry of entries) {
        const memberId =
          entry.id_anggota ??
          entry.memberId ??
          entry.simpanan?.id_anggota;

        if (String(memberId) !== anggotaId) {
          continue;
        }

        if (!isAcceptedSavings(entry.status)) {
          continue;
        }

        const typeId = String(
          entry.id_jenis_simpanan ??
            entry.simpanan?.id_jenis_simpanan ??
            "",
        );

        const typeCode = String(
          entry.type ??
            entry.typeCode ??
            entry.jenis_simpanan?.kode ??
            entry.simpanan?.jenis_simpanan?.kode ??
            savingsTypeMap.get(typeId) ??
            "",
        ).toUpperCase();

        const amount = Number(
          entry.nominal ?? entry.amount ?? 0,
        );

        if (!Number.isFinite(amount)) {
          continue;
        }

        if (typeCode === "POKOK") {
          pokok += amount;
        }

        if (typeCode === "WAJIB") {
          wajib += amount;
        }
      }

      return {
        pokok,
        wajib,
        total: pokok + wajib,
      };
    },
    [simpanan, savingsTypeMap],
  );

  /* =======================================================
     VERIFY MEMBER
  ======================================================= */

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

      const foundAnggota =
        getCurrentAnggota(anggotaId);

      if (!foundAnggota) {
        notify(
          "Data anggota tidak ditemukan.",
          "error",
        );

        return false;
      }

      const status =
        getCurrentStatusKeanggotaan(foundAnggota);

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

  /* =======================================================
     VERIFICATION MODAL
  ======================================================= */

  const openAnggotaModal = (anggotaId: string) => {
    setSelectedAnggotaId(anggotaId);
  };

  const closeAnggotaModal = () => {
    setSelectedAnggotaId(null);
  };

  /* =======================================================
     MEMBER ACTION MODAL
  ======================================================= */

  const openActionModal = () => {
    if (!canManageMembers) {
      notify(
        "Anda tidak memiliki hak akses untuk mengelola data anggota.",
        "error",
      );

      return;
    }

    setIsActionModalOpen(true);
  };

  const closeActionModal = () => {
    setIsActionModalOpen(false);
  };

  /* =======================================================
     MEMBER LISTS
  ======================================================= */

  const calonList = useMemo(
    () =>
      anggota.filter((item) =>
        PENDING_MEMBERSHIP_STATUSES.includes(
          getCurrentStatusKeanggotaan(item),
        ),
      ),
    [anggota, getCurrentStatusKeanggotaan],
  );

  const activeList = useMemo(
    () =>
      anggota.filter(
        (item) =>
          getCurrentStatusKeanggotaan(item) === "aktif",
      ),
    [anggota, getCurrentStatusKeanggotaan],
  );

  /* =======================================================
     EXISTING NIK
  ======================================================= */

  const existingNik = useMemo(
    () =>
      anggota
        .map((item) => item.nik)
        .filter(
          (nik): nik is string => Boolean(nik),
        ),
    [anggota],
  );

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <div className="space-y-6">
      {notice}

      <MemberManagementTables
        activeTab={activeTab}
        onActiveTabChange={setActiveTab}
        calonList={calonList}
        activeList={activeList}
        getCurrentStatus={getCurrentStatusKeanggotaan}
        getStatusLabel={getStatusKeanggotaanLabel}
        getStatusVariant={getStatusKeanggotaanVariant}
        getSavingsSummary={getSavingsSummary}
        canManageMembers={canManageMembers}
        onOpenAnggota={openAnggotaModal}
        onOpenActionModal={openActionModal}
      />

      <AnggotaVerificationModal
        isOpen={!!selectedAnggota}
        anggota={selectedAnggota}
        role={currentRole}
        cashAccounts={akunKasBank || []}
        onClose={closeAnggotaModal}
        onVerifyAnggota={handleVerifyAnggota}
      />

      <MemberManagementActionModal
        isOpen={isActionModalOpen}
        onClose={closeActionModal}
        existingNik={existingNik}
      />
    </div>
  );
}
