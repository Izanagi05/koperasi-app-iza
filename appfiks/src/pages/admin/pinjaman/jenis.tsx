import { useEffect, useState } from "react";

import { useModules } from "@/context/ModulesContext";

import { Button } from "@/components/ui/Button";
import { IconPlus } from "@/components/ui/Icons";

import { useNotice } from "@/hooks/useNotice";

import { useAppDispatch, useAppSelector } from "@/store/hooks";

import {
  fetchJenisPinjaman,
  createJenisPinjaman,
  updateJenisPinjaman,
  deleteJenisPinjaman,
} from "@/store/slices/pinjamanSlice";

import type {
  JenisPinjaman,
  SaveJenisPinjamanDto,
} from "@/services/api/pinjamanApi";

import {
  JenisPinjamanTable,
} from "@/components/loans/JenisPinjamanTable";

import {
  JenisPinjamanFormModal,
  DeleteJenisPinjamanModal,
  type JenisPinjamanFormValues,
} from "@/components/loans/JenisPinjamanModal";

const initialForm: JenisPinjamanFormValues = {
  nama: "",
  minimal_pinjaman: "",
  maksimal_pinjaman: "",
  biaya_administrasi: "0",
  periode_biaya_bulan: "1",
  minimal_tenor: "1",
  maksimal_tenor: "12",
  persentase_jasa: "1.00",
  denda_keterlambatan: "0",
  status: "aktif",
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : typeof error === "string"
      ? error
      : "Terjadi kesalahan saat memproses jenis pinjaman.";
}

export default function AdminPinjamanJenisPage() {
  const dispatch = useAppDispatch();

  const { can } = useModules();

  const jenisPinjaman = useAppSelector(
    (state) => state.pinjaman.jenisPinjamanItems,
  );

  const loading = useAppSelector(
    (state) => state.pinjaman.loadingJenisPinjaman,
  );

  const loaded = useAppSelector(
    (state) => state.pinjaman.jenisPinjamanLoaded,
  );

  const processing = useAppSelector(
    (state) => state.pinjaman.loadingJenisPinjamanMutation,
  );

  const apiError = useAppSelector(
    (state) => state.pinjaman.jenisPinjamanError,
  );

  const canEdit = can("settings.manage");

  const [notice, notify] = useNotice();

  // Form tambah dan ubah.
  const [form, setForm] =
    useState<JenisPinjamanFormValues | null>(null);

  const [editingId, setEditingId] = useState<number | null>(
    null,
  );

  const [formError, setFormError] = useState("");

  // Delete.
  const [selectedDelete, setSelectedDelete] =
    useState<JenisPinjaman | null>(null);

  const [deleteError, setDeleteError] = useState("");

  // Mengambil data hanya ketika belum pernah dimuat.
  useEffect(() => {
    if (!loaded && !loading) {
      void dispatch(fetchJenisPinjaman());
    }
  }, [loaded, loading, dispatch]);

  // ==========================================================
  // FORM HANDLER
  // ==========================================================

  const updateForm = (
    field: keyof JenisPinjamanFormValues,
    value: string,
  ) => {
    setForm((current) =>
      current
        ? {
            ...current,
            [field]: value,
          }
        : current,
    );
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm({ ...initialForm });
    setFormError("");
  };

  const openEditModal = (item: JenisPinjaman) => {
    setEditingId(item.id_jenis_pinjaman);

    setForm({
      nama: item.nama,
      minimal_pinjaman: String(item.minimal_pinjaman),
      maksimal_pinjaman: String(item.maksimal_pinjaman),
      biaya_administrasi: String(item.biaya_administrasi),
      periode_biaya_bulan: String(
        item.periode_biaya_bulan,
      ),
      minimal_tenor: String(item.minimal_tenor ?? 1),
      maksimal_tenor: String(item.maksimal_tenor ?? 12),
      persentase_jasa: String(item.persentase_jasa ?? 0),
      denda_keterlambatan: String(item.denda_keterlambatan ?? 0),
      status: item.status,
    });

    setFormError("");
  };

  const closeFormModal = () => {
    setForm(null);
    setEditingId(null);
    setFormError("");
  };

  // ==========================================================
  // CREATE / UPDATE
  // ==========================================================

  const handleSave = async () => {
    if (!form) return;

    setFormError("");

    const nama = form.nama.trim();

    const minimal = Number(form.minimal_pinjaman);
    const maksimal = Number(form.maksimal_pinjaman);
    const administrasi = Number(form.biaya_administrasi);
    const periode = Number(form.periode_biaya_bulan);

    if (!nama) {
      setFormError("Nama jenis pinjaman wajib diisi.");
      return;
    }

    if (
      !form.minimal_pinjaman.trim() ||
      !Number.isFinite(minimal) ||
      minimal <= 0
    ) {
      setFormError(
        "Minimal pinjaman harus lebih dari nol.",
      );
      return;
    }

    if (
      !form.maksimal_pinjaman.trim() ||
      !Number.isFinite(maksimal) ||
      maksimal <= 0
    ) {
      setFormError(
        "Maksimal pinjaman harus lebih dari nol.",
      );
      return;
    }

    if (maksimal < minimal) {
      setFormError(
        "Maksimal pinjaman tidak boleh lebih kecil dari minimal pinjaman.",
      );
      return;
    }

    if (
      form.biaya_administrasi.trim() === "" ||
      !Number.isFinite(administrasi) ||
      administrasi < 0
    ) {
      setFormError(
        "Biaya administrasi tidak boleh kurang dari nol.",
      );
      return;
    }

    if (
      !form.periode_biaya_bulan.trim() ||
      !Number.isInteger(periode) ||
      periode < 1 ||
      periode > 65535
    ) {
      setFormError(
        "Periode biaya harus berupa bilangan bulat antara 1–65535 bulan.",
      );
      return;
    }

    const minTenor = Number(form.minimal_tenor) || 1;
    const maxTenor = Number(form.maksimal_tenor) || 12;
    if (minTenor > maxTenor) {
      setFormError("Minimal tenor tidak boleh lebih besar dari maksimal tenor.");
      return;
    }

    const jasa = Number(form.persentase_jasa) || 0;
    const denda = Number(form.denda_keterlambatan) || 0;

    const payload: SaveJenisPinjamanDto = {
      nama,
      minimal_pinjaman: minimal,
      maksimal_pinjaman: maksimal,
      biaya_administrasi: administrasi,
      periode_biaya_bulan: periode,
      minimal_tenor: minTenor,
      maksimal_tenor: maxTenor,
      persentase_jasa: jasa,
      denda_keterlambatan: denda,
      status: form.status,
    };

    try {
      if (editingId !== null) {
        await dispatch(
          updateJenisPinjaman({
            id_jenis_pinjaman: editingId,
            data: payload,
          }),
        ).unwrap();

        notify("Jenis pinjaman berhasil diperbarui.");
      } else {
        await dispatch(
          createJenisPinjaman(payload),
        ).unwrap();

        notify("Jenis pinjaman berhasil ditambahkan.");
      }

      closeFormModal();
    } catch (error: unknown) {
      setFormError(getErrorMessage(error));
    }
  };

  // ==========================================================
  // DELETE
  // ==========================================================

  const openDeleteModal = (item: JenisPinjaman) => {
    setSelectedDelete(item);
    setDeleteError("");
  };

  const closeDeleteModal = () => {
    setSelectedDelete(null);
    setDeleteError("");
  };

  const handleDelete = async () => {
    if (!selectedDelete) return;

    setDeleteError("");

    try {
      await dispatch(
        deleteJenisPinjaman(
          selectedDelete.id_jenis_pinjaman,
        ),
      ).unwrap();

      notify("Jenis pinjaman berhasil dihapus.");

      closeDeleteModal();
    } catch (error: unknown) {
      setDeleteError(getErrorMessage(error));
    }
  };

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <div className="space-y-6">
      {notice}

      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 bg-white p-6 sm:p-7 rounded-3xl border border-[#DCE3DE] shadow-xs">
        <div>
          <h1 className="text-2xl font-black text-[#17211C] tracking-tight">
            Jenis Pinjaman
          </h1>

          <p className="text-xs sm:text-sm text-[#526158] mt-1">
            Mengelola jenis pinjaman, batas nominal, biaya administrasi,
            dan status produk pinjaman koperasi.
          </p>
        </div>

        {canEdit && (
          <Button
            size="sm"
            onClick={openCreateModal}
            className="flex items-center justify-center gap-1.5 border-[#075D20] bg-[#075D20] text-white hover:bg-[#064A1B] h-9 px-3.5 font-bold text-xs shadow-2xs"
          >
            <IconPlus size={16} />
            Tambah Jenis Pinjaman
          </Button>
        )}
      </div>

      {/* ERROR FETCH */}
      {apiError && !form && !selectedDelete && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {apiError}
        </p>
      )}

      {/* TABLE */}
      <JenisPinjamanTable
        data={jenisPinjaman}
        loading={loading}
        canEdit={canEdit}
        onEdit={openEditModal}
        onDelete={openDeleteModal}
      />

      {/* MODAL CREATE / UPDATE */}
      <JenisPinjamanFormModal
        isOpen={!!form}
        isEdit={editingId !== null}
        form={form}
        processing={processing}
        error={formError}
        onChange={updateForm}
        onSubmit={handleSave}
        onClose={closeFormModal}
      />

      {/* MODAL DELETE */}
      <DeleteJenisPinjamanModal
        isOpen={!!selectedDelete}
        item={selectedDelete}
        processing={processing}
        error={deleteError}
        onConfirm={handleDelete}
        onClose={closeDeleteModal}
      />
    </div>
  );
}