import { useState } from "react";

import { useAppDispatch, useAppSelector } from "@/store/hooks";

import {
  approvePinjamanApplication,
  disbursePinjaman as disbursePinjamanThunk,
  extendPinjamanTerm,
  reviewPinjamanApplication,
} from "@/store/slices/pinjamanSlice";

import {
  fetchCashTransaksi,
  fetchKeuanganOverview,
} from "@/store/slices/keuanganSlice";

import { Button } from "@/components/ui/Button";
import { IconShield } from "@/components/ui/Icons";

import { hasPermission } from "@/services/rbac";
import { useNotice } from "@/hooks/useNotice";

import type { Pinjaman } from "@/types";

import {
  PinjamanTable,
  type PinjamanTableRow,
} from "@/components/loans/PinjamanTable";

import { PinjamanDetailModal } from "@/components/loans/PinjamanDetailModal";

export default function AdminPinjamanIndexPage() {
  const dispatch = useAppDispatch();

  const currentPengguna = useAppSelector(
    (state) => state.autentikasi.currentUser,
  );

  /**
   * Data pinjaman dari Redux.
   * Backend menggunakan struktur snake_case.
   */
  const pinjamanRaw = useAppSelector(
    (state) => state.pinjaman.allItems,
  );

  const pinjaman =
    pinjamanRaw as unknown as PinjamanTableRow[];

  const pinjamanLoading = useAppSelector(
    (state) => state.pinjaman.loadingAll,
  );

  const pinjamanError = useAppSelector(
    (state) => state.pinjaman.error,
  );

  const processing = useAppSelector(
    (state) => state.pinjaman.loadingMutation,
  );

  /**
   * Modal menerima objek lengkap dari baris tabel.
   */
  const [selectedPinjaman, setSelectedPinjaman] =
    useState<PinjamanTableRow | null>(null);

  const [isDetailOpen, setIsDetailOpen] =
    useState(false);

  const [notice, notify] = useNotice();

  /**
   * Workflow review.
   */
  const reviewPinjaman = (pinjamanId: string) =>
    dispatch(
      reviewPinjamanApplication({
        loanId: pinjamanId,
      }),
    ).unwrap();

  /**
   * Workflow persetujuan.
   */
  const approvePinjaman = (pinjamanId: string) =>
    dispatch(
      approvePinjamanApplication({
        loanId: pinjamanId,
      }),
    ).unwrap();

  /**
   * Workflow pencairan.
   */
  const disbursePinjaman = async (pinjamanId: string) => {
    const result = await dispatch(
      disbursePinjamanThunk({
        loanId: pinjamanId,
        date: new Date().toISOString().slice(0, 10),
      }),
    ).unwrap();

    void dispatch(fetchCashTransaksi());
    void dispatch(fetchKeuanganOverview());

    return result;
  };

  /**
   * Workflow perpanjangan.
   */
  const extendPinjaman = async (pinjamanId: string) => {
    const result = await dispatch(
      extendPinjamanTerm({
        loanId: pinjamanId,
      }),
    ).unwrap();

    void dispatch(fetchCashTransaksi());
    void dispatch(fetchKeuanganOverview());

    return result;
  };

  /**
   * Handler umum aksi pinjaman.
   */
  const runPinjamanAction = async (
    action: (pinjamanId: string) => Promise<Pinjaman>,
    pinjamanId: string,
    successMessage: string,
  ) => {
    try {
      const result = await action(pinjamanId);

      /**
       * Perbarui objek modal menggunakan hasil mutasi.
       * Tidak melakukan GET detail lagi.
       */
      setSelectedPinjaman((current) =>
        current && String(current.id_pinjaman) === pinjamanId
          ? {
              ...current,
              ...(result as unknown as Partial<PinjamanTableRow>),
            }
          : current,
      );

      notify(successMessage);
    } catch (error: unknown) {
      notify(
        typeof error === "string"
          ? error
          : error instanceof Error
            ? error.message
            : "Aksi pinjaman gagal diproses.",
        "error",
      );
    }
  };

  /**
   * Permission.
   */
  const canReview =
    hasPermission(currentPengguna.role, "loans.review") ||
    currentPengguna.role === "ketua";

  const canApprove =
    hasPermission(currentPengguna.role, "loans.approve") ||
    currentPengguna.role === "ketua";

  const canDisburse =
    hasPermission(currentPengguna.role, "loans.disburse") ||
    currentPengguna.role === "ketua";

  const canExtend =
    hasPermission(currentPengguna.role, "loans.extend") ||
    currentPengguna.role === "ketua";

  /**
   * Menerima seluruh objek pinjaman dari tabel.
   * Tidak memanggil API detail berdasarkan ID.
   */
  const handleOpenDetail = (loan: PinjamanTableRow) => {
    setSelectedPinjaman(loan);
    setIsDetailOpen(true);
  };

  const handleCloseDetail = () => {
    setIsDetailOpen(false);
    setSelectedPinjaman(null);
  };

  const selectedPinjamanId = selectedPinjaman
    ? String(selectedPinjaman.id_pinjaman)
    : "";

  return (
    <div className="space-y-6">
      {notice}

      {/* Error */}
      {pinjamanError && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {pinjamanError}
        </p>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-[#17211C] tracking-tight">
            Manajemen Pinjaman Koperasi
          </h1>

          <p className="text-xs sm:text-sm text-[#526158] mt-0.5">
            Persetujuan, pencairan dana, pemantauan jadwal
            angsuran, dan perpanjangan periode tanpa denda.
          </p>
        </div>
      </div>

      {/* Aturan Kebijakan */}
      <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2.5">
        <IconShield
          size={18}
          className="text-emerald-700 shrink-0"
        />

        <span>
          <strong>Aturan Kebijakan Pinjaman:</strong>{" "}
          Tidak ada denda atau bunga majemuk. Pinjaman
          menggunakan siklus periode 3 bulanan dan biaya
          administrasi sesuai ketentuan koperasi.
        </span>
      </div>

      {/* Tabel Pinjaman */}
      <PinjamanTable
        data={pinjaman}
        loading={pinjamanLoading}
        canReview={canReview}
        canApprove={canApprove}
        canDisburse={canDisburse}
        canExtend={canExtend}
        onReview={(loan) =>
          void runPinjamanAction(
            reviewPinjaman,
            String(loan.id_pinjaman),
            "Pengajuan pinjaman berhasil ditinjau.",
          )
        }
        onApprove={(loan) =>
          void runPinjamanAction(
            approvePinjaman,
            String(loan.id_pinjaman),
            "Pinjaman berhasil disetujui.",
          )
        }
        onDisburse={(loan) =>
          void runPinjamanAction(
            disbursePinjaman,
            String(loan.id_pinjaman),
            "Pinjaman berhasil dicairkan.",
          )
        }
        onExtend={(loan) =>
          void runPinjamanAction(
            extendPinjaman,
            String(loan.id_pinjaman),
            "Pinjaman berhasil diperpanjang.",
          )
        }
        onDetail={handleOpenDetail}
      />

      {/* Modal Detail */}
      <PinjamanDetailModal
        isOpen={isDetailOpen}
        pinjaman={selectedPinjaman}
        onClose={handleCloseDetail}
        canReview={canReview}
        canApprove={canApprove}
        canDisburse={canDisburse}
        canExtend={canExtend}
        processing={processing}
        onReview={() =>
          void runPinjamanAction(
            reviewPinjaman,
            selectedPinjamanId,
            "Pengajuan pinjaman berhasil ditinjau.",
          )
        }
        onApprove={() =>
          void runPinjamanAction(
            approvePinjaman,
            selectedPinjamanId,
            "Pinjaman berhasil disetujui.",
          )
        }
        onDisburse={() =>
          void runPinjamanAction(
            disbursePinjaman,
            selectedPinjamanId,
            "Pinjaman berhasil dicairkan.",
          )
        }
        onExtend={() =>
          void runPinjamanAction(
            extendPinjaman,
            selectedPinjamanId,
            "Pinjaman berhasil diperpanjang.",
          )
        }
      />
    </div>
  );
}