import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  activateAnggotaAfterBasicSimpanan,
  fetchAnggota,
  verifyAnggota,
} from "@/store/slices/anggotaSlice";
import {
  createSimpananTransaksi,
  fetchJenisSimpanan,
  fetchSimpanan,
  verifySavingsDeposit,
} from "@/store/slices/simpananSlice";
import { fetchAkunKasBank } from "@/store/slices/akuntansiSlice";
import {
  fetchCashTransaksi,
  fetchKeuanganOverview,
} from "@/store/slices/keuanganSlice";
import { useNotice } from "@/hooks/useNotice";
import { useLoading } from "@/context/LoadingContext";
import { MemberManagementSkeleton } from "@/components/ui/Skeleton";

import AnggotaVerificationModal, {
  type SpPaymentPayload,
} from "@/components/members/MemberVerificationModal";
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
function toRecord(value: unknown): Record<string, unknown> {
  if (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  ) {
    return value as Record<string, unknown>;
  }
  return {};
}

function extractArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  const record = toRecord(value);
  if (Array.isArray(record.data)) return record.data;
  const nestedData = toRecord(record.data);
  if (Array.isArray(nestedData.data)) return nestedData.data;
  return [];
}

function extractMembers(value: unknown): Anggota[] {
  return extractArray(value) as Anggota[];
}

function extractSavingsRecords(value: unknown): SavingsRecord[] {
  return extractArray(value) as SavingsRecord[];
}

function extractSavingsTypes(value: unknown): SavingsTypeOption[] {
  return extractArray(value)
    .map((item) => {
      const record = toRecord(item);
      const id = record.id_jenis_simpanan ?? record.id;
      if (id === undefined || id === null) return null;
      return {
        id: String(id),
        code: String(record.kode ?? record.code ?? "").toUpperCase(),
        name: String(
          record.nama ?? record.name ?? "Jenis Simpanan",
        ),
      };
    })
    .filter((item): item is SavingsTypeOption => item !== null);
}

const getStatusKeanggotaan = (anggota: Anggota): string =>
  (anggota as Anggota & { status_keanggotaan?: string })
    .status_keanggotaan || "";

const getStatusKeanggotaanLabel = (status: string): string => {
  const statuses: Record<string, string> = {
    pending: "Pending",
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

function isAcceptedSavings(status?: string | null) {
  if (!status) return true;
  return ["diterima", "terverifikasi"].includes(status.toLowerCase());
}

/* =========================================================
   PAGE
========================================================= */
export default function AdminKeanggotaanIndexPage() {
  const dispatch = useAppDispatch();
  const { withActionLoading } = useLoading();

  /* =====================================================
     REDUX
  ===================================================== */
  const currentPengguna = useAppSelector(
    (state) => state.autentikasi.currentUser,
  );
  const anggotaLoading = useAppSelector((state) => state.anggota.loadingAll);
  const anggotaRaw = useAppSelector((state) => state.anggota.allItems);
  const simpananRaw = useAppSelector((state) => state.simpanan.allItems);
  const savingsTypesRaw = useAppSelector(
    (state) => state.referensi.savingsTypes,
  );
  const { akunKasBank } = useAppSelector((state) => state.akuntansi);
  const jenisSimpananItems = useAppSelector(
    (state) => state.simpanan.jenisSimpananItems,
  );

  const targetSpDinamis = useMemo(() => {
    const jenisPokok = jenisSimpananItems.find(
      (j) => String(j.kode || "").toUpperCase() === "POKOK",
    );
    return Number(jenisPokok?.nominal_standar) || 1_000_000;
  }, [jenisSimpananItems]);

  /* =====================================================
     EFFECT
  ===================================================== */
  useEffect(() => {
    dispatch(fetchAkunKasBank());
    dispatch(fetchJenisSimpanan());
  }, [dispatch]);

  /* =====================================================
     LOCAL STATE
  ===================================================== */
  const [activeTab, setActiveTab] = useState<"calon" | "aktif">("calon");
  const [selectedAnggotaId, setSelectedAnggotaId] = useState<
    string | null
  >(null);
  const [anggotaStatusOverrides, setAnggotaStatusOverrides] = useState<
    Record<string, string>
  >({});
  const [isActionModalOpen, setIsActionModalOpen] = useState(false);
  const [notice, notify] = useNotice();

  /* =====================================================
     NORMALIZATION
  ===================================================== */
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
    () => new Map(savingsTypes.map((t) => [t.id, t.code])),
    [savingsTypes],
  );

  /* =====================================================
     ROLE ACCESS
  ===================================================== */
  const currentRole = (currentPengguna?.role ?? "").toLowerCase().trim();
  const canVerify =
    currentRole === "sekretaris" ||
    currentRole === "ketua" ||
    currentRole === "admin";
  const canVerifyPayment =
    currentRole === "bendahara" ||
    currentRole === "ketua" ||
    currentRole === "admin";
  const canManageMembers =
    currentRole === "sekretaris" ||
    currentRole === "bendahara" ||
    currentRole === "ketua" ||
    currentRole === "admin";

  /* =====================================================
     MEMBER STATUS
  ===================================================== */
  const getCurrentStatusKeanggotaan = useCallback(
    (dataAnggota: Anggota): string => {
      const anggotaId = String(dataAnggota.id_anggota);
      return (
        anggotaStatusOverrides[anggotaId] ||
        getStatusKeanggotaan(dataAnggota)
      );
    },
    [anggotaStatusOverrides],
  );

  /* =====================================================
     FIND MEMBER
  ===================================================== */
  const getCurrentAnggota = useCallback(
    (anggotaId: string): Anggota | null =>
      anggota.find((item) => String(item.id_anggota) === anggotaId) ??
      null,
    [anggota],
  );

  /* =====================================================
     SELECTED MEMBER
  ===================================================== */
  const selectedAnggota = useMemo(() => {
    if (!selectedAnggotaId) return null;
    const found = getCurrentAnggota(selectedAnggotaId);
    if (!found) return null;
    return {
      ...found,
      status_keanggotaan: getCurrentStatusKeanggotaan(found),
    } as Anggota;
  }, [selectedAnggotaId, getCurrentAnggota, getCurrentStatusKeanggotaan]);

  /* =====================================================
     SAVINGS SUMMARY
  ===================================================== */
  const getSavingsSummary = useCallback(
    (anggotaId: string): SavingsSummary => {
      const entries = simpanan.flatMap((record) => {
        if (
          Array.isArray(record.transaksi) &&
          record.transaksi.length > 0
        ) {
          return record.transaksi.map((t) => ({
            ...t,
            id_anggota: t.id_anggota ?? record.id_anggota,
            memberId: t.memberId ?? record.memberId,
            id_jenis_simpanan:
              t.id_jenis_simpanan ?? record.id_jenis_simpanan,
            jenis_simpanan:
              t.jenis_simpanan ?? record.jenis_simpanan,
            simpanan: t.simpanan ?? {
              id_anggota: record.id_anggota,
              id_jenis_simpanan: record.id_jenis_simpanan,
              jenis_simpanan: record.jenis_simpanan,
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
        if (String(memberId) !== anggotaId) continue;
        if (!isAcceptedSavings(entry.status)) continue;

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
        const amount = Number(entry.nominal ?? entry.amount ?? 0);
        if (!Number.isFinite(amount)) continue;

        if (typeCode === "POKOK") pokok += amount;
        if (typeCode === "WAJIB") wajib += amount;
      }

      return { pokok, wajib, total: pokok + wajib };
    },
    [simpanan, savingsTypeMap],
  );

  /* =====================================================
     HANDLERS — VERIFY
  ===================================================== */
  const handleVerifyAnggota = async (
    anggotaId: string,
  ): Promise<boolean> => {
    try {
      if (!canVerify) {
        notify(
          "Hanya Sekretaris, Ketua, atau Admin yang dapat memverifikasi pendaftaran anggota.",
          "error",
        );
        return false;
      }

      const found = getCurrentAnggota(anggotaId);
      if (!found) {
        notify("Data anggota tidak ditemukan.", "error");
        return false;
      }

      const status = getCurrentStatusKeanggotaan(found);
      if (
        !["menunggu_verifikasi", "menunggu_revisi"].includes(status)
      ) {
        notify(
          "Status anggota tidak dapat diproses pada tahap verifikasi ini.",
          "error",
        );
        return false;
      }

      await withActionLoading(
        async () => {
          await dispatch(verifyAnggota({ memberId: anggotaId })).unwrap();

          setAnggotaStatusOverrides((prev) => ({
            ...prev,
            [anggotaId]: "menunggu_sp",
          }));

          void dispatch(fetchAnggota());
          return true;
        },
        {
          title: "Memverifikasi Berkas Calon Anggota",
          description: "Sekretaris sedang memverifikasi kesesuaian dokumen KTP dan data keanggotaan...",
          icon: "verify",
          successMessage: "Pendaftaran berhasil diverifikasi! Menunggu setoran Simpanan Pokok.",
        }
      );

      notify(
        "Pendaftaran berhasil diverifikasi. Status anggota berubah menjadi menunggu Simpanan Pokok (role tetap calon anggota sampai SP awal diterima).",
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

  /* =====================================================
     HANDLERS — TERIMA & AKTIFKAN (Bendahara / Ketua / Admin)
     menunggu_sp + setoran_awal_sp menunggu → aktif + role anggota
  ===================================================== */
  const handleTerimaAktifkan = async (
    anggotaId: string,
  ): Promise<boolean> => {
    try {
      if (!canVerifyPayment) {
        notify(
          "Hanya Bendahara, Ketua, atau Admin yang dapat menerima setoran awal dan mengaktifkan anggota.",
          "error",
        );
        return false;
      }

      const today = new Date().toISOString().slice(0, 10);
      await withActionLoading(
        async () => {
          await dispatch(
            activateAnggotaAfterBasicSimpanan({
              memberId: anggotaId,
              payment: {
                receiptNumber: `SP-ACT-${anggotaId}-${Date.now().toString().slice(-4)}`,
                date: today,
              },
            }),
          ).unwrap();

          setAnggotaStatusOverrides((prev) => ({
            ...prev,
            [anggotaId]: "aktif",
          }));

          void dispatch(fetchAnggota());
          void dispatch(fetchSimpanan());
          void dispatch(fetchCashTransaksi());
          void dispatch(fetchKeuanganOverview());
          closeAnggotaModal();
          return true;
        },
        {
          title: "Menerima Simpanan Pokok & Mengaktifkan Anggota",
          description: "Bendahara membukukan setoran Simpanan Pokok dan meresmikan keanggotaan aktif...",
          icon: "cash",
          successMessage: "Simpanan Pokok diterima! Status keanggotaan resmi Aktif.",
        }
      );

      notify(
        "Setoran awal Simpanan Pokok diterima. Status keanggotaan resmi Aktif dan role akun berubah menjadi Anggota.",
      );
      return true;
    } catch (error: unknown) {
      notify(
        error instanceof Error
          ? error.message
          : "Gagal mengaktifkan anggota.",
        "error",
      );
      return false;
    }
  };

  /* =====================================================
     HANDLERS — TOLAK SETORAN AWAL
  ===================================================== */
  const handleTolakSetoranAwal = async (
    anggotaId: string,
  ): Promise<boolean> => {
    try {
      if (!canVerifyPayment) {
        notify(
          "Hanya Bendahara, Ketua, atau Admin yang dapat menolak pengajuan setoran awal.",
          "error",
        );
        return false;
      }

      const found = getCurrentAnggota(anggotaId) as (Anggota & {
        setoran_awal_sp?: { id_transaksi_simpanan?: number | string };
      }) | null;
      const txId = found?.setoran_awal_sp?.id_transaksi_simpanan;

      if (!txId) {
        notify("Data transaksi setoran awal tidak ditemukan.", "error");
        return false;
      }

      await withActionLoading(
        async () => {
          await dispatch(
            verifySavingsDeposit({
              savingsId: String(txId),
              isApproved: false,
              rejectionReason:
                "Bukti pembayaran setoran awal Simpanan Pokok ditolak. Silakan unggah kembali bukti pembayaran yang valid.",
            }),
          ).unwrap();

          void dispatch(fetchAnggota());
          void dispatch(fetchSimpanan());
          return true;
        },
        {
          title: "Menolak Bukti Setoran Simpanan Pokok",
          description: "Mencatat penolakan berkas dan meminta calon anggota merevisi setoran...",
          icon: "trash",
          successMessage: "Setoran awal Simpanan Pokok telah ditolak.",
        }
      );

      notify("Setoran awal Simpanan Pokok telah ditolak.");
      return true;
    } catch (error: unknown) {
      notify(
        error instanceof Error
          ? error.message
          : "Gagal menolak pengajuan setoran awal.",
        "error",
      );
      return false;
    }
  };

  /* =====================================================
     HANDLERS — CATAT PEMBAYARAN SP MANUAL (PENGURUS)
  ===================================================== */
  const handleSubmitSpPayment = async (
    payload: SpPaymentPayload,
  ): Promise<boolean> => {
    try {
      if (!canVerifyPayment) {
        notify(
          "Hanya Bendahara, Ketua, atau Admin yang dapat mencatat pembayaran Simpanan Pokok secara manual.",
          "error",
        );
        return false;
      }

      await withActionLoading(
        async () => {
          await dispatch(
            createSimpananTransaksi({
              memberId: payload.memberId,
              type: "POKOK",
              amount: payload.nominal,
              transactionDate: payload.tanggalPembayaran,
              method: payload.metodePembayaran.toUpperCase(),
              id_akun_kas_bank: payload.idAkunKasBank,
              jenis_transaksi: "setor",
              status: "diterima",
              notes: `Setoran Simpanan Pokok manual (${payload.modePembayaran}) oleh pengurus`,
            }),
          ).unwrap();

          void dispatch(fetchAnggota());
          void dispatch(fetchSimpanan());
          void dispatch(fetchCashTransaksi());
          void dispatch(fetchKeuanganOverview());
          return true;
        },
        {
          title: "Mencatat Setoran Simpanan Pokok",
          description: "Membukukan pembayaran tunai Simpanan Pokok ke kas koperasi...",
          icon: "cash",
          successMessage: "Pembayaran Simpanan Pokok berhasil dicatat dan dibukukan.",
        }
      );

      notify(
        "Pembayaran Simpanan Pokok berhasil dicatat dan dibukukan ke sistem keuangan.",
      );
      return true;
    } catch (error: unknown) {
      notify(
        error instanceof Error
          ? error.message
          : "Gagal mencatat pembayaran Simpanan Pokok.",
        "error",
      );
      return false;
    }
  };

  /* =====================================================
     MODAL CONTROLS
  ===================================================== */
  const openAnggotaModal = (anggotaId: string) => {
    setSelectedAnggotaId(anggotaId);
  };

  const closeAnggotaModal = () => {
    setSelectedAnggotaId(null);
  };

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

  /* =====================================================
     MEMBER LISTS
  ===================================================== */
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
        (item) => getCurrentStatusKeanggotaan(item) === "aktif",
      ),
    [anggota, getCurrentStatusKeanggotaan],
  );

  const existingNik = useMemo(
    () =>
      anggota
        .map((item) => item.nik)
        .filter((nik): nik is string => Boolean(nik)),
    [anggota],
  );

  /* =====================================================
     RENDER
  ===================================================== */
  const handleRefresh = useCallback(async () => {
    await Promise.all([
      dispatch(fetchAnggota()),
      dispatch(fetchSimpanan()),
      dispatch(fetchJenisSimpanan()),
      dispatch(fetchAkunKasBank()),
    ]);
  }, [dispatch]);

  if (anggotaLoading && (!anggota || anggota.length === 0)) {
    return <MemberManagementSkeleton />;
  }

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
        onRefresh={handleRefresh}
        loading={anggotaLoading}
      />

      <AnggotaVerificationModal
        isOpen={!!selectedAnggota}
        anggota={selectedAnggota}
        role={currentRole}
        cashAccounts={akunKasBank || []}
        targetSimpananPokok={targetSpDinamis}
        onClose={closeAnggotaModal}
        onVerifyAnggota={handleVerifyAnggota}
        onTerimaAktifkan={handleTerimaAktifkan}
        onTolakSetoranAwal={handleTolakSetoranAwal}
        onSubmitSpPayment={handleSubmitSpPayment}
      />

      <MemberManagementActionModal
        isOpen={isActionModalOpen}
        onClose={closeActionModal}
        existingNik={existingNik}
      />
    </div>
  );
}