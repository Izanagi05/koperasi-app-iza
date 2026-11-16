
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

import { useAppDispatch, useAppSelector } from "@/store/hooks";

import {
  fetchAnggota,
} from "@/store/slices/anggotaSlice";

import {
  approvePinjamanApplication,
  cancelPinjamanApplication,
  createPinjamanDariPengurus,
  disbursePinjaman as disbursePinjamanThunk,
  extendPinjamanTerm,
  fetchPinjaman,
  fetchPinjamanProducts,
  rejectPinjamanApplication,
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
import { useLoading } from "@/context/LoadingContext";
import { LoanManagementSkeleton } from "@/components/ui/Skeleton";

import type { Pinjaman } from "@/types";

import {
  PinjamanTable,
  type PinjamanTableRow,
} from "@/components/loans/PinjamanTable";

import { PinjamanDetailModal } from "@/components/loans/PinjamanDetailModal";

import {
  PinjamanInputModal,
  type PinjamanFormState,
  type PinjamanAnggotaOption,
  type PinjamanJenisPinjamanOption,
} from "@/components/loans/PinjamanInputModal";

const initialForm: PinjamanFormState = {
  id_anggota: "",
  id_jenis_pinjaman: "",
  skema_pembayaran: "tetap",
  jumlah_pokok_pengajuan: "",
  tenor_bulan_diajukan: "",
  tujuan: "",
};

export default function AdminPinjamanIndexPage() {
  const dispatch = useAppDispatch();
  const { withActionLoading } = useLoading();

  const currentPengguna = useAppSelector(
    (state) => state.autentikasi.currentUser,
  );

  const pinjamanRaw = useAppSelector(
    (state) => state.pinjaman.allItems,
  );

  const anggotaRaw = useAppSelector(
    (state) => state.anggota.allItems,
  );

  const anggotaLoading = useAppSelector(
    (state) => state.anggota.loadingAll,
  );

  const anggotaError = useAppSelector(
    (state) => state.anggota.error,
  );

  const productsRaw = useAppSelector(
    (state) => state.pinjaman.products,
  );

  const pinjaman = pinjamanRaw as unknown as PinjamanTableRow[];

  const pinjamanLoading = useAppSelector(
    (state) => state.pinjaman.loadingAll,
  );

  const pinjamanError = useAppSelector(
    (state) => state.pinjaman.error,
  );

  // Loading untuk aksi pinjaman selain pembuatan pengajuan.
  const processing = useAppSelector(
    (state) => state.pinjaman.loadingMutation,
  );

  // Loading khusus input pengajuan pinjaman.
  const processingCreate = useAppSelector(
    (state) => state.pinjaman.loadingCreate,
  );

  const [selectedPinjaman, setSelectedPinjaman] =
    useState<PinjamanTableRow | null>(null);

  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isInputOpen, setIsInputOpen] = useState(false);
  const [isActionRunning, setIsActionRunning] = useState(false);

  const [form, setForm] =
    useState<PinjamanFormState>(initialForm);

  const [formError, setFormError] = useState("");

  const [notice, notify] = useNotice();

  const role = String(
    currentPengguna?.role ?? "",
  ).toLowerCase();

  const userRole = currentPengguna?.role;

  const isPetugas = [
    "admin",
    "ketua",
    "bendahara",
    "sekretaris",
  ].includes(role);

  const canCreate =
    hasPermission(userRole, "loans.create") || isPetugas;

  const canReview =
    role === "admin" || role === "bendahara";

  const canApprove =
    role === "admin" || role === "ketua";

  const canReject =
    role === "admin" || role === "ketua";

  const canCancel = isPetugas;

  const canDisburse =
    hasPermission(userRole, "loans.disburse") ||
    ["admin", "ketua", "bendahara"].includes(role);

  const canExtend =
    hasPermission(userRole, "loans.extend") ||
    ["admin", "ketua", "bendahara"].includes(role);

  // Data anggota menggunakan kolom asli dari tabel anggota.
  // Hanya anggota dengan status_keanggotaan "aktif" yang ditampilkan.
  const anggotaOptions = useMemo<PinjamanAnggotaOption[]>(
    () => {
      if (!Array.isArray(anggotaRaw)) return [];

      return (
        anggotaRaw as unknown as PinjamanAnggotaOption[]
      ).filter(
        (anggota) =>
          anggota.status_keanggotaan === "aktif",
      );
    },
    [anggotaRaw],
  );

  const jenisPinjamanOptions =
    useMemo<PinjamanJenisPinjamanOption[]>(
      () =>
        productsRaw
          .map((product) => {
            const item = product as unknown as Record<
              string,
              unknown
            >;

            return {
              id: String(
                item.id_jenis_pinjaman ?? item.id ?? "",
              ),
              nama: String(
                item.nama ?? item.name ?? "",
              ),
              minimal: Number(
                item.minimal_pinjaman ??
                  item.minimumAmount ??
                  item.minAmount ??
                  0,
              ),
              maksimal: Number(
                item.maksimal_pinjaman ??
                  item.maximumAmount ??
                  item.maxAmount ??
                  0,
              ),
              biayaAdministrasi: Number(
                item.biaya_administrasi ??
                  item.administrationFee ??
                  0,
              ),
              periodeBiaya: Number(
                item.periode_biaya_bulan ??
                  item.feePeriodMonths ??
                  1,
              ),
              minimalTenor: Number(item.minimal_tenor ?? 1),
              maksimalTenor: Number(item.maksimal_tenor ?? 12),
              persentaseJasa: Number(item.persentase_jasa ?? 0),
              dendaKeterlambatan: Number(item.denda_keterlambatan ?? 0),
              status: String(item.status ?? ""),
            };
          })
          .filter(
            (product) =>
              product.id &&
              product.nama &&
              (!product.status ||
                ["aktif", "active"].includes(
                  product.status.toLowerCase(),
                )),
          ),
      [productsRaw],
    );

  useEffect(() => {
    void dispatch(fetchPinjaman());
  }, [dispatch]);

  useEffect(() => {
    if (!isInputOpen) return;

    if (anggotaRaw.length === 0) {
      void dispatch(
        fetchAnggota({
          per_page: 100,
        } as Parameters<typeof fetchAnggota>[0]),
      );
    }

    if (productsRaw.length === 0) {
      void dispatch(fetchPinjamanProducts(true));
    }
  }, [
    isInputOpen,
    anggotaRaw.length,
    productsRaw.length,
    dispatch,
  ]);

  const updateForm = (
    field: keyof PinjamanFormState,
    value: string,
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const resetForm = () => {
    setForm(initialForm);
    setFormError("");
    setIsInputOpen(false);
  };

  const handleCreatePinjaman = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    setFormError("");

    if (!form.id_anggota) {
      setFormError("Silakan pilih anggota terlebih dahulu.");
      return;
    }

    if (!form.id_jenis_pinjaman) {
      setFormError("Silakan pilih jenis pinjaman.");
      return;
    }

    const matchedType = jenisPinjamanOptions.find(
      (opt) => String(opt.id) === String(form.id_jenis_pinjaman)
    );

    const nominalPengajuan = Number(form.jumlah_pokok_pengajuan);
    if (!form.jumlah_pokok_pengajuan || !Number.isFinite(nominalPengajuan) || nominalPengajuan <= 0) {
      setFormError("Jumlah pokok pengajuan harus lebih dari nol.");
      return;
    }

    if (matchedType) {
      if (nominalPengajuan < matchedType.minimal) {
        setFormError(`Jumlah pokok pengajuan minimal Rp${matchedType.minimal.toLocaleString("id-ID")}.`);
        return;
      }
      if (nominalPengajuan > matchedType.maksimal) {
        setFormError(`Jumlah pokok pengajuan melebihi plafon maksimal Rp${matchedType.maksimal.toLocaleString("id-ID")}.`);
        return;
      }
    }

    const tenorPengajuan = Number(form.tenor_bulan_diajukan);
    if (!form.tenor_bulan_diajukan || !Number.isInteger(tenorPengajuan) || tenorPengajuan < 1) {
      setFormError("Tenor pengajuan harus berupa bilangan bulat positif.");
      return;
    }

    if (matchedType) {
      const minTenor = matchedType.minimalTenor ?? 1;
      const maxTenor = matchedType.maksimalTenor ?? 60;
      if (tenorPengajuan < minTenor || tenorPengajuan > maxTenor) {
        setFormError(`Tenor pengajuan untuk ${matchedType.nama} harus antara ${minTenor} hingga ${maxTenor} bulan.`);
        return;
      }
    }

    try {
      await withActionLoading(
        async () => {
          await dispatch(
            createPinjamanDariPengurus({
              id_anggota: Number(form.id_anggota),
              id_jenis_pinjaman: Number(
                form.id_jenis_pinjaman,
              ),
              skema_pembayaran: form.skema_pembayaran,
              jumlah_pokok_pengajuan: Number(
                form.jumlah_pokok_pengajuan,
              ),
              tenor_bulan_diajukan: Number(
                form.tenor_bulan_diajukan,
              ),
              tujuan: form.tujuan.trim() || null,
            }),
          ).unwrap();

          await dispatch(fetchPinjaman({ force: true })).unwrap();

          resetForm();
          return true;
        },
        {
          title: "Mencatat Pengajuan Pinjaman",
          description: "Membukukan pengajuan pinjaman baru oleh pengurus...",
          icon: "cash",
          successMessage: "Pengajuan pinjaman berhasil ditambahkan!",
        }
      );

      notify("Pengajuan pinjaman berhasil ditambahkan.");
    } catch (error: unknown) {
      setFormError(
        typeof error === "string"
          ? error
          : error instanceof Error
            ? error.message
            : "Gagal membuat pengajuan pinjaman.",
      );
    }
  };

  const reviewPinjaman = (pinjamanId: string) =>
    dispatch(
      reviewPinjamanApplication({
        loanId: pinjamanId,
      }),
    ).unwrap();

  const approvePinjaman = (pinjamanId: string) => {
    const loan = pinjaman.find(
      (item) =>
        String(item.id_pinjaman) === pinjamanId,
    );

    return dispatch(
      approvePinjamanApplication({
        loanId: pinjamanId,
        jumlah_pokok_disetujui: loan
          ? Number(loan.jumlah_pokok_pengajuan)
          : undefined,
        tenor_bulan_disetujui: loan
          ? Number(loan.tenor_bulan_diajukan)
          : undefined,
      }),
    ).unwrap();
  };

  const rejectPinjaman = (pinjamanId: string) =>
    dispatch(
      rejectPinjamanApplication({
        loanId: pinjamanId,
      }),
    ).unwrap();

  const cancelPinjaman = (pinjamanId: string) =>
    dispatch(
      cancelPinjamanApplication({
        loanId: pinjamanId,
      }),
    ).unwrap();

 const disbursePinjaman = async (pinjamanId: string) => {
  const loan = pinjaman.find(
    (item) =>
      String(item.id_pinjaman) === pinjamanId,
  );

  if (!loan) {
    notify("Data pinjaman tidak ditemukan.", "error");
    return;
  }

  const nominal = Number(loan.jumlah_pokok_disetujui);

  if (!Number.isFinite(nominal) || nominal <= 0) {
    notify(
      "Nominal pinjaman yang disetujui tidak valid.",
      "error",
    );
    return;
  }

  try {
    await withActionLoading(
      async () => {
        await dispatch(
          disbursePinjamanThunk({
            loanId: pinjamanId,
            nominal,
            tanggal_pencairan: new Date().toLocaleDateString("en-CA"),
            metode_pembayaran: "tunai",
            nomor_referensi: null,
            catatan: null,
          }),
        ).unwrap();

        setIsDetailOpen(false);
        setSelectedPinjaman(null);
        return true;
      },
      {
        title: "Mencairkan Dana Pinjaman",
        description: "Membukukan pengeluaran kas dan mengaktifkan status pinjaman anggota...",
        icon: "cash",
        successMessage: "Pinjaman berhasil dicairkan!",
      }
    );

    notify("Pinjaman berhasil dicairkan.");
  } catch (error: unknown) {
    notify(
      typeof error === "string"
        ? error
        : error instanceof Error
          ? error.message
          : "Gagal mencairkan pinjaman.",
      "error",
    );
  }
};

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

  const runPinjamanAction = async (
    action: (pinjamanId: string) => Promise<Pinjaman>,
    pinjamanId: string,
    successMessage: string,
  ) => {
    if (isActionRunning) return;
    setIsActionRunning(true);
    try {
      const result = await action(pinjamanId);

      setSelectedPinjaman((current) => {
        if (!current || String(current.id_pinjaman) !== pinjamanId) return current;
        const res = result as unknown as Partial<PinjamanTableRow>;
        return {
          ...current,
          ...res,
          anggota: res.anggota ?? current.anggota,
          jenis_pinjaman: res.jenis_pinjaman ?? current.jenis_pinjaman,
        };
      });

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
    } finally {
      setIsActionRunning(false);
    }
  };

  const handleOpenDetail = (
    loan: PinjamanTableRow,
  ) => {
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

  if (pinjamanLoading && (!pinjaman || pinjaman.length === 0)) {
    return <LoanManagementSkeleton />;
  }

  return (
    <div className="space-y-6">
      {notice}

      {pinjamanError && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {pinjamanError}
        </p>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 bg-white p-6 sm:p-7 rounded-3xl border border-[#DCE3DE] shadow-xs">
        <div>
          <h1 className="text-2xl font-black text-[#17211C] tracking-tight">
            Manajemen Pinjaman
          </h1>

          <p className="text-xs sm:text-sm text-[#526158] mt-1">
            Pengajuan pinjaman, persetujuan, pencairan dana,
            pemantauan angsuran, dan perpanjangan periode.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {canCreate && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setFormError("");
                setIsInputOpen(true);
              }}
              className="flex items-center gap-1.5 border-[#075D20] text-[#075D20] hover:bg-[#F0F7F4] h-9 px-3.5 font-bold text-xs shadow-2xs"
            >
              <span className="text-base leading-none">+</span>
              <span>Input Pinjaman</span>
            </Button>
          )}
        </div>
      </div>

      <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2.5">
        <IconShield
          size={18}
          className="text-emerald-700 shrink-0"
        />

        <span>
          <strong>Aturan Kebijakan Pinjaman:</strong>{" "}
          Tidak ada denda keterlambatan. Pinjaman menggunakan
          skema pembayaran tetap atau bebas, dengan biaya
          administrasi sesuai jenis dan periode pinjaman.
        </span>
      </div>

      <PinjamanTable
        data={pinjaman}
        loading={pinjamanLoading || isActionRunning}
        onRefresh={async () => {
          await Promise.all([
            dispatch(fetchPinjaman()),
            dispatch(fetchPinjamanProducts()),
            dispatch(fetchAnggota()),
          ]);
        }}
        canReview={canReview}
        canApprove={canApprove}
        canReject={canReject}
        canCancel={canCancel}
        canDisburse={canDisburse}
        canExtend={canExtend}
        onReview={(loan) =>
          void runPinjamanAction(
            reviewPinjaman,
            String(loan.id_pinjaman),
            "Persetujuan pertama berhasil dicatat.",
          )
        }
        onApprove={(loan) =>
          void runPinjamanAction(
            approvePinjaman,
            String(loan.id_pinjaman),
            "Pinjaman berhasil disetujui.",
          )
        }
        onReject={(loan) =>
          void runPinjamanAction(
            rejectPinjaman,
            String(loan.id_pinjaman),
            "Pengajuan pinjaman berhasil ditolak.",
          )
        }
        onCancel={(loan) =>
          void runPinjamanAction(
            cancelPinjaman,
            String(loan.id_pinjaman),
            "Pengajuan pinjaman berhasil dibatalkan.",
          )
        }
       onDisburse={(loan) =>
  void disbursePinjaman(String(loan.id_pinjaman))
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
            "Persetujuan pertama berhasil dicatat.",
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
  void disbursePinjaman(selectedPinjamanId)
}
        onExtend={() =>
          void runPinjamanAction(
            extendPinjaman,
            selectedPinjamanId,
            "Pinjaman berhasil diperpanjang.",
          )
        }
      />

      <PinjamanInputModal
        isOpen={isInputOpen}
        processing={processingCreate}
        anggotaOptions={anggotaOptions}
        anggotaLoading={anggotaLoading}
        anggotaError={anggotaError ?? null}
        jenisPinjamanOptions={jenisPinjamanOptions}
        productsCount={productsRaw.length}
        form={form}
        formError={formError}
        onChange={updateForm}
        onSubmit={handleCreatePinjaman}
        onClose={resetForm}
      />
    </div>
  );
}
