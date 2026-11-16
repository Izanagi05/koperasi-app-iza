import { useEffect, useMemo, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

import {
  fetchJenisSimpanan,
  fetchSimpanan,
  verifySavingsDeposit,
} from "@/store/slices/simpananSlice";
import { fetchAnggota } from "@/store/slices/anggotaSlice";
import { fetchSimpananTypes } from "@/store/slices/referensiSlice";
import { fetchAkunKasBank } from "@/store/slices/akuntansiSlice";
import {
  fetchCashTransaksi,
  fetchKeuanganOverview,
} from "@/store/slices/keuanganSlice";

import { StatCard } from "@/components/ui/StatCard";
import { Button } from "@/components/ui/Button";
import { AdminDepositModal } from "@/components/savings/AdminDepositModal";
import { SavingsManagementSkeleton } from "@/components/ui/Skeleton";

import {
  IconSimpanan,
  IconPlus,
} from "@/components/ui/Icons";

import { hasPermission } from "@/services/rbac";
import { useNotice } from "@/hooks/useNotice";

import {
  SimpananMutationTable,
  type SavingsMutationApiItem,
  type SavingsMutationRow,
  type SavingsTypeOption,
} from "@/components/savings/SimpananMutationTable";

/**
 * Representasi anggota untuk pilihan pada modal.
 */
interface MemberOption {
  id?: number | string;
  id_anggota?: number | string;
  status?: string;
  status_keanggotaan?: string;
  fullName?: string;
  nama_lengkap?: string;
  memberNumber?: string;
  nomor_anggota?: string;
  total_simpanan_pokok?: number | string;
  basicSavingsPaid?: number | string;
}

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
 * Mengambil array dari response backend.
 *
 * Mendukung:
 * - Array langsung.
 * - Object dengan properti data.
 */
function extractArray(value: unknown): unknown[] {
  if (Array.isArray(value)) {
    return value;
  }

  const record = toRecord(value);

  if (Array.isArray(record.data)) {
    return record.data;
  }

  return [];
}

/**
 * Normalisasi transaksi simpanan dari Redux.
 *
 * Data utama berasal dari transaksi_simpanan,
 * dengan relasi simpanan.jenis_simpanan dan anggota.
 */
function extractSavingsTransactions(
  value: unknown,
): SavingsMutationApiItem[] {
  return extractArray(value) as SavingsMutationApiItem[];
}

/**
 * Normalisasi anggota.
 */
function extractMembers(
  value: unknown,
): MemberOption[] {
  return extractArray(value) as MemberOption[];
}

/**
 * Normalisasi jenis simpanan dari MasterState.
 *
 * Field backend:
 * id_jenis_simpanan
 * kode
 * nama
 * nominal_standar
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

      const code =
        record.kode ??
        record.code;

      const name =
        record.nama ??
        record.name;

      const standardAmount =
        record.nominal_standar ??
        record.standardAmount ??
        0;

      if (id === undefined || id === null) {
        return null;
      }

      return {
        id: String(id),
        code: String(code ?? "").toUpperCase(),
        name: String(name ?? "Jenis Simpanan"),
        standardAmount: Number(standardAmount) || 0,
      };
    })
    .filter(
      (item): item is SavingsTypeOption =>
        item !== null,
    );
}

/**
 * Mengambil ID jenis simpanan dari transaksi.
 */
function getSavingsTypeId(
  transaction: SavingsMutationApiItem,
): string {
  return String(
    transaction.simpanan?.jenis_simpanan?.id_jenis_simpanan ??
      transaction.simpanan?.id_jenis_simpanan ??
      "",
  );
}

/**
 * Memastikan transaksi sudah diterima.
 */
function isVerifiedTransaction(status: string): boolean {
  return ["diterima", "terverifikasi"].includes(
    status?.toLowerCase(),
  );
}

/**
 * Format nominal rupiah.
 */
function formatCurrency(value: number) {
  return value.toLocaleString("id-ID");
}

export default function AdminSimpananIndexPage() {
  const dispatch = useAppDispatch();

  /**
   * Data pengguna yang sedang login.
   */
  const currentPengguna = useAppSelector(
    (state) => state.autentikasi.currentUser,
  );

  /**
   * Data anggota.
   */
  const anggotaRaw = useAppSelector(
    (state) => state.anggota.allItems,
  );

  /**
   * Data transaksi simpanan.
   */
  const simpananRaw = useAppSelector(
    (state) => state.simpanan.allItems,
  );

  const simpananLoading = useAppSelector(
    (state) => state.simpanan.loadingAll,
  );

  const simpananError = useAppSelector(
    (state) => state.simpanan.error,
  );

  /**
   * Data jenis simpanan dari MasterState & SimpananState.
   */
  const savingsTypesRaw = useAppSelector(
    (state) => state.referensi.savingsTypes,
  );
  const jenisSimpananItems = useAppSelector(
    (state) => state.simpanan.jenisSimpananItems,
  );
  const akunKasBankList = useAppSelector(
    (state) => state.akuntansi.akunKasBank,
  );

  useEffect(() => {
    void dispatch(fetchSimpanan());
    void dispatch(fetchJenisSimpanan());
    void dispatch(fetchSimpananTypes());
    void dispatch(fetchAnggota());
    void dispatch(fetchAkunKasBank());
  }, [dispatch]);

  /**
   * State modal dan form.
   */
  const [isDepositModalOpen, setIsDepositModalOpen] =
    useState(false);

  const [notice, notify] = useNotice();

  /**
   * Normalisasi data Redux.
   */
  const anggota = useMemo(
    () => extractMembers(anggotaRaw),
    [anggotaRaw],
  );

  const mutasiSimpanan = useMemo(
    () => extractSavingsTransactions(simpananRaw),
    [simpananRaw],
  );

  const savingsTypes = useMemo<SavingsTypeOption[]>(() => {
    const fromSimpanan = extractSavingsTypes(jenisSimpananItems);
    if (fromSimpanan.length > 0) return fromSimpanan;
    const fromRef = extractSavingsTypes(savingsTypesRaw);
    if (fromRef.length > 0) return fromRef;
    return [
      { id: "1", code: "POKOK", name: "Simpanan Pokok", standardAmount: 100_000 },
      { id: "2", code: "WAJIB", name: "Simpanan Wajib", standardAmount: 50_000 },
      { id: "3", code: "SUKARELA", name: "Simpanan Sukarela", standardAmount: 0 },
    ];
  }, [jenisSimpananItems, savingsTypesRaw]);

  const activeCashAccounts = useMemo(
    () =>
      (Array.isArray(akunKasBankList) ? akunKasBankList : []).filter(
        (a: any) => a?.aktif !== false && a?.status_aktif !== false && a?.status !== "non-aktif",
      ),
    [akunKasBankList],
  );

  /**
   * Hak akses pencatatan & verifikasi simpanan.
   */
  const roleStr = String(currentPengguna.role || "").toLowerCase();
  const canMutate =
    hasPermission(
      currentPengguna.role,
      "savings.create",
    ) ||
    roleStr === "ketua" ||
    roleStr === "bendahara" ||
    roleStr === "admin";

  const canVerify =
    hasPermission(
      currentPengguna.role,
      "savings.update",
    ) ||
    roleStr === "ketua" ||
    roleStr === "bendahara" ||
    roleStr === "admin";

  /**
   * Hanya transaksi yang sudah diterima
   * yang dihitung sebagai simpanan terkumpul (Setor - Tarik).
   */
  const verifiedMutasi = mutasiSimpanan.filter(
    (transaction) =>
      isVerifiedTransaction(transaction.status),
  );

  const netNominal = (t: SavingsMutationApiItem) => {
    const val = Number(t.nominal) || 0;
    return String(t.jenis_transaksi || "setor").toLowerCase() === "tarik"
      ? -val
      : val;
  };

  /**
   * Total seluruh simpanan terverifikasi.
   */
  const totalSimpanan = verifiedMutasi.reduce(
    (sum, transaction) => sum + netNominal(transaction),
    0,
  );

  /**
   * Ringkasan nominal setiap jenis simpanan dari MasterState.
   */
  const savingsTypeSummaries = savingsTypes.map(
    (type) => {
      const transactions = verifiedMutasi.filter(
        (transaction) =>
          getSavingsTypeId(transaction) === type.id ||
          String(transaction.simpanan?.jenis_simpanan?.kode || "").toUpperCase() ===
            type.code.toUpperCase(),
      );

      const totalAmount = transactions.reduce(
        (sum, transaction) => sum + netNominal(transaction),
        0,
      );

      return {
        ...type,
        totalAmount,
        transactionCount: transactions.length,
      };
    },
  );

  /**
   * Verifikasi Terima / Tolak langsung dari tabel mutasi.
   */
  const handleApproveRow = async (row: SavingsMutationRow) => {
    if (
      !window.confirm(
        `Terima ${row.transactionKind === "tarik" ? "penarikan" : "setoran"} ${row.typeName} sebesar Rp${formatCurrency(row.amount)} dari ${row.memberName}?`,
      )
    ) {
      return;
    }
    try {
      await dispatch(
        verifySavingsDeposit({
          savingsId: String(row.id),
          isApproved: true,
        }),
      ).unwrap();
      void dispatch(fetchSimpanan());
      void dispatch(fetchAnggota());
      void dispatch(fetchAkunKasBank());
      void dispatch(fetchCashTransaksi());
      void dispatch(fetchKeuanganOverview());
      notify(`Transaksi #${row.id} berhasil diterima & dibukukan.`);
    } catch (error: unknown) {
      notify(
        error instanceof Error ? error.message : "Gagal menerima transaksi.",
        "error",
      );
    }
  };

  const handleRejectRow = async (row: SavingsMutationRow) => {
    const reason = window.prompt(
      `Masukkan alasan penolakan untuk transaksi #${row.id} (${row.memberName}):`,
      "Bukti pembayaran tidak sesuai",
    );
    if (reason === null) return;
    try {
      await dispatch(
        verifySavingsDeposit({
          savingsId: String(row.id),
          isApproved: false,
          rejectionReason: reason,
        }),
      ).unwrap();
      void dispatch(fetchSimpanan());
      void dispatch(fetchAnggota());
      notify(`Transaksi #${row.id} telah ditolak.`);
    } catch (error: unknown) {
      notify(
        error instanceof Error ? error.message : "Gagal menolak transaksi.",
        "error",
      );
    }
  };

  if (simpananLoading && mutasiSimpanan.length === 0) {
    return <SavingsManagementSkeleton />;
  }

  return (
    <div className="space-y-6">
      {notice}

      {/* Error */}
      {simpananError && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {simpananError}
        </p>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-[#17211C] tracking-tight">
            Pengelolaan Simpanan Koperasi
          </h1>

          <p className="text-xs sm:text-sm text-[#526158] mt-0.5">
            Buku besar mutasi seluruh jenis simpanan
            anggota koperasi.
          </p>
        </div>

        {canMutate && (
          <Button
            variant="primary"
            size="sm"
            onClick={() =>
              setIsDepositModalOpen(true)
            }
            className="flex items-center gap-1.5"
          >
            <IconPlus size={16} />
            Catat Transaksi Simpanan Manual
          </Button>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        <StatCard
          label="Total Simpanan Terkumpul"
          value={`Rp${formatCurrency(totalSimpanan)}`}
          subValue="Akumulasi seluruh transaksi diterima"
          variant="highlight"
          icon={<IconSimpanan size={22} />}
        />

        {savingsTypeSummaries.map((type) => (
          <StatCard
            key={type.id}
            label={`Total ${type.name}`}
            value={`Rp${formatCurrency(type.totalAmount)}`}
            subValue={`${type.transactionCount} transaksi diterima`}
            icon={<IconSimpanan size={22} />}
          />
        ))}
      </div>

      {/* Tabel Mutasi Simpanan */}
      <SimpananMutationTable
        transactions={mutasiSimpanan}
        savingsTypes={savingsTypes}
        loading={simpananLoading}
        canVerify={canVerify}
        onApprove={(row) => void handleApproveRow(row)}
        onReject={(row) => void handleRejectRow(row)}
      />

      {/* Modal Terpisah: Catat Transaksi Simpanan Manual (Semua Jenis Simpanan) */}
      {isDepositModalOpen && (
        <AdminDepositModal
          isOpen={isDepositModalOpen}
          onClose={() => setIsDepositModalOpen(false)}
          anggotaList={anggota}
          savingsTypes={savingsTypes}
          activeCashAccounts={activeCashAccounts}
          onSuccess={(msg) => notify(msg)}
          onError={(err) => notify(err, "error")}
        />
      )}
    </div>
  );
}