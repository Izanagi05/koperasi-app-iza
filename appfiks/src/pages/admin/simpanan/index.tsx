import { useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

import { createSimpananTransaksi } from "@/store/slices/simpananSlice";
import {
  fetchCashTransaksi,
  fetchKeuanganOverview,
} from "@/store/slices/keuanganSlice";

import { StatCard } from "@/components/ui/StatCard";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

import {
  IconSimpanan,
  IconPlus,
} from "@/components/ui/Icons";

import { COOPERATIVE_RULES } from "@/config/constants/rules";
import { hasPermission } from "@/services/rbac";
import { useNotice } from "@/hooks/useNotice";

import {
  SimpananMutationTable,
  type SavingsMutationRow,
  type SavingsTypeOption,
} from "@/components/savings/SimpananMutationTable";

/**
 * Struktur transaksi simpanan dari backend.
 */
interface BackendSavingsTransaction {
  id_transaksi_simpanan: number;
  id_simpanan: number;
  id_anggota: number;
  nominal: string | number;
  tanggal_pembayaran: string;
  metode_pembayaran: string;
  periode: string | null;
  status: string;
  id_transaksi_keuangan: number | null;
  dicatat_oleh: number | null;
  catatan: string | null;
}

/**
 * Struktur rekening simpanan dari backend.
 */
interface BackendSavingsAccount {
  id_simpanan: number;
  id_anggota: number;
  id_jenis_simpanan: number;
  nomor_rekening_simpanan: string;
  target_simpanan: string | number | null;
  tanggal_dibuka: string;
  status: string;

  anggota?: {
    id_anggota: number;
    nomor_anggota: string;
    nama_lengkap: string;
    status_keanggotaan?: string;
  };

  jenis_simpanan?: {
    id_jenis_simpanan: number;
    kode: string;
    nama: string;
    nominal_standar: string | number;
  };

  transaksi?: BackendSavingsTransaction[];
}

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
 * Normalisasi rekening simpanan.
 */
function extractSavingsAccounts(
  value: unknown,
): BackendSavingsAccount[] {
  return extractArray(value) as BackendSavingsAccount[];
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
        standardAmount:
          Number(standardAmount) || 0,
      };
    })
    .filter(
      (item): item is SavingsTypeOption =>
        item !== null,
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
   * Data rekening simpanan beserta transaksinya.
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

  const creatingDeposit = useAppSelector(
    (state) => state.simpanan.loadingCreate,
  );

  /**
   * Data jenis simpanan dari MasterState.
   */
  const savingsTypesRaw = useAppSelector(
    (state) => state.referensi.savingsTypes,
  );

  /**
   * State modal dan form.
   */
  const [isDepositModalOpen, setIsDepositModalOpen] =
    useState(false);

  const [notice, notify] = useNotice();

  const [selectedAnggotaId, setSelectedAnggotaId] =
    useState("");

  const [depositMonths, setDepositMonths] =
    useState(1);

  /**
   * Normalisasi data Redux.
   */
  const anggota = extractMembers(anggotaRaw);

  const simpanan =
    extractSavingsAccounts(simpananRaw);

  const savingsTypes =
    extractSavingsTypes(savingsTypesRaw);

  /**
   * Hak akses pencatatan simpanan.
   */
  const canMutate =
    hasPermission(
      currentPengguna.role,
      "savings.create",
    ) ||
    currentPengguna.role === "ketua";

  /**
   * Mengambil anggota aktif.
   */
  const activeAnggota = anggota.filter((member) => {
    const status =
      member.status ??
      member.status_keanggotaan;

    return (
      status === "ACTIVE" ||
      status?.toLowerCase() === "aktif"
    );
  });

  /**
   * Anggota terpilih pada modal.
   */
  const depositAnggotaId =
    selectedAnggotaId ||
    String(
      activeAnggota[0]?.id ??
        activeAnggota[0]?.id_anggota ??
        "",
    );

  /**
   * Flatten rekening simpanan menjadi transaksi.
   *
   * Satu rekening simpanan dapat mempunyai
   * banyak transaksi.
   *
   * Setiap transaksi menjadi satu baris mutasi.
   */
  const mutasiSimpanan: SavingsMutationRow[] =
    simpanan.flatMap((account) => {
      const transactions =
        account.transaksi ?? [];

      const masterType = savingsTypes.find(
        (type) =>
          type.id ===
          String(account.id_jenis_simpanan),
      );

      return transactions.map((transaction) => {
        const accountType =
          account.jenis_simpanan;

        const typeId = String(
          account.id_jenis_simpanan ??
            accountType?.id_jenis_simpanan ??
            "",
        );

        const typeCode =
          masterType?.code ??
          accountType?.kode?.toUpperCase() ??
          "LAINNYA";

        const typeName =
          masterType?.name ??
          accountType?.nama ??
          "Jenis Simpanan Tidak Diketahui";

        return {
          id: transaction.id_transaksi_simpanan,

          savingsAccountId: account.id_simpanan,

          memberId:
            account.anggota?.id_anggota ??
            account.id_anggota,

          memberName:
            account.anggota?.nama_lengkap ??
            `Anggota #${account.id_anggota}`,

          memberNumber:
            account.anggota?.nomor_anggota ??
            "-",

          savingsAccountNumber:
            account.nomor_rekening_simpanan ??
            "-",

          typeId,
          typeCode,
          typeName,

          amount:
            Number(transaction.nominal) || 0,

          transactionDate:
            transaction.tanggal_pembayaran ?? "",

          period:
            transaction.periode ?? "",

          paymentMethod:
            transaction.metode_pembayaran ?? "",

          status:
            transaction.status ?? "",

          recordedBy:
            transaction.dicatat_oleh ?? null,

          notes:
            transaction.catatan ?? "",
        };
      });
    });

  /**
   * Hanya transaksi terverifikasi yang dihitung
   * sebagai simpanan yang sudah diterima.
   */
  const verifiedMutasi = mutasiSimpanan.filter(
    (transaction) =>
      transaction.status.toLowerCase() ===
      "terverifikasi",
  );

  /**
   * Total seluruh simpanan terverifikasi.
   */
  const totalSimpanan = verifiedMutasi.reduce(
    (sum, transaction) =>
      sum + transaction.amount,
    0,
  );

  /**
   * Ringkasan nominal setiap jenis simpanan.
   *
   * Semua kategori berasal dari MasterState.
   * Tidak ada kategori POKOK/WAJIB yang di-hardcode
   * untuk ringkasan ini.
   */
  const savingsTypeSummaries = savingsTypes.map(
    (type) => {
      const transactions = verifiedMutasi.filter(
        (transaction) =>
          transaction.typeId === type.id,
      );

      const totalAmount = transactions.reduce(
        (sum, transaction) =>
          sum + transaction.amount,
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
   * Nominal Simpanan Wajib untuk modal pencatatan.
   *
   * Mengambil nominal standar dari MasterState.
   * Tetap menggunakan COOPERATIVE_RULES sebagai fallback.
   *
   * Modal yang tersedia saat ini memang khusus
   * untuk pencatatan Simpanan Wajib.
   */
  const monthlySavingsAmount =
    savingsTypes.find(
      (type) => type.code === "WAJIB",
    )?.standardAmount ||
    COOPERATIVE_RULES.MONTHLY_SAVINGS;

  /**
   * Mencatat setoran Simpanan Wajib.
   */
  const handleDeposit = async () => {
    if (!depositAnggotaId) return;

    if (
      !Number.isInteger(depositMonths) ||
      depositMonths < 1 ||
      depositMonths > 24
    ) {
      notify(
        "Jumlah bulan setoran harus antara 1 dan 24.",
        "error",
      );

      return;
    }

    try {
      await dispatch(
        createSimpananTransaksi({
          memberId: depositAnggotaId,
          type: "WAJIB",
          amount:
            depositMonths * monthlySavingsAmount,
          transactionDate: new Date()
            .toISOString()
            .slice(0, 10),
          method: "TUNAI",
        }),
      ).unwrap();

      void dispatch(fetchCashTransaksi());

      void dispatch(fetchKeuanganOverview());

      setIsDepositModalOpen(false);

      notify(
        "Setoran simpanan berhasil dicatat.",
      );
    } catch (error: unknown) {
      notify(
        error instanceof Error
          ? error.message
          : "Setoran simpanan gagal dicatat.",
        "error",
      );
    }
  };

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
            Catat Setoran Simpanan Wajib
          </Button>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {/* Total seluruh simpanan */}
        <StatCard
          label="Total Simpanan Terkumpul"
          value={`Rp${formatCurrency(totalSimpanan)}`}
          subValue="Akumulasi seluruh transaksi terverifikasi"
          variant="highlight"
          icon={<IconSimpanan size={22} />}
        />

        {/* Ringkasan setiap jenis simpanan dari master */}
        {savingsTypeSummaries.map((type) => (
          <StatCard
            key={type.id}
            label={`Total ${type.name}`}
            value={`Rp${formatCurrency(type.totalAmount)}`}
            subValue={`${type.transactionCount} transaksi terverifikasi`}
            icon={<IconSimpanan size={22} />}
          />
        ))}
      </div>

      {/* Tabel Mutasi Simpanan */}
      <SimpananMutationTable
        transactions={mutasiSimpanan}
        savingsTypes={savingsTypes}
        loading={simpananLoading}
      />

      {/* Modal Catat Setoran Simpanan Wajib */}
      <Modal
        isOpen={isDepositModalOpen}
        onClose={() =>
          setIsDepositModalOpen(false)
        }
        title="Catat Setoran Simpanan Wajib"
        subtitle="Oleh Bendahara / Kasir Koperasi"
      >
        <div className="space-y-4 text-xs">
          {/* Pilih Anggota */}
          <div>
            <label className="block font-semibold text-[#17211C] mb-1">
              Pilih Anggota:
            </label>

            <select
              value={depositAnggotaId}
              onChange={(event) =>
                setSelectedAnggotaId(
                  event.target.value,
                )
              }
              className="w-full px-3 py-2 rounded-xl border border-[#DCE3DE] text-sm font-medium focus:outline-none focus:border-[#0B6B4F] bg-[#F8FAF7]"
            >
              {activeAnggota.length === 0 && (
                <option value="">
                  Tidak ada anggota aktif
                </option>
              )}

              {activeAnggota.map((member) => {
                const memberId = String(
                  member.id ??
                    member.id_anggota ??
                    "",
                );

                const memberName =
                  member.fullName ??
                  member.nama_lengkap ??
                  `Anggota #${memberId}`;

                const memberNumber =
                  member.memberNumber ??
                  member.nomor_anggota ??
                  "";

                return (
                  <option
                    key={memberId}
                    value={memberId}
                  >
                    {memberName}
                    {memberNumber
                      ? ` (${memberNumber})`
                      : ""}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Jumlah Bulan */}
          <div>
            <label className="block font-semibold text-[#17211C] mb-1">
              Jumlah Bulan Setoran:
            </label>

            <div className="grid grid-cols-4 gap-2">
              {[1, 3, 6, 12].map((month) => (
                <button
                  key={month}
                  type="button"
                  onClick={() =>
                    setDepositMonths(month)
                  }
                  className={`py-2 px-3 rounded-xl font-medium border cursor-pointer transition-all ${
                    depositMonths === month
                      ? "border-[#0B6B4F] bg-emerald-50 text-[#0B6B4F] font-bold shadow-xs"
                      : "border-[#DCE3DE] text-[#526158] hover:bg-stone-50"
                  }`}
                >
                  {month} Bulan
                </button>
              ))}
            </div>
          </div>

          {/* Perhitungan Nominal */}
          <div className="p-3 rounded-xl bg-[#F8FAF7] border border-[#DCE3DE] space-y-1">
            <div className="flex justify-between">
              <span>Nominal per bulan:</span>

              <span className="tabular-nums">
                Rp
                {formatCurrency(
                  monthlySavingsAmount,
                )}
              </span>
            </div>

            <div className="border-t border-[#DCE3DE] pt-1.5 flex justify-between font-bold text-sm text-[#17211C]">
              <span>Total Setoran Diterima:</span>

              <span className="text-[#0B6B4F] tabular-nums">
                Rp
                {formatCurrency(
                  depositMonths *
                    monthlySavingsAmount,
                )}
              </span>
            </div>
          </div>

          {/* Tombol Aksi */}
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                setIsDepositModalOpen(false)
              }
            >
              Batal
            </Button>

            <Button
              variant="primary"
              size="sm"
              disabled={
                !depositAnggotaId ||
                creatingDeposit
              }
              onClick={() =>
                void handleDeposit()
              }
            >
              {creatingDeposit
                ? "Menyimpan..."
                : "Simpan & Cetak Bukti"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}