import { useEffect, useState } from "react";

import { useModules } from "@/context/ModulesContext";

import { Button } from "@/components/ui/Button";
import { IconPlus } from "@/components/ui/Icons";

import { useNotice } from "@/hooks/useNotice";

import { useAppDispatch, useAppSelector } from "@/store/hooks";

import {
  fetchJenisSimpanan,
  createJenisSimpanan,
  updateJenisSimpanan,
  deleteJenisSimpanan,
} from "@/store/slices/simpananSlice";

import type {
  JenisSimpanan,
  SaveJenisSimpananDto,
} from "@/services/api/simpananApi";

import {
  JenisSimpananTable,
} from "@/components/savings/JenisSimpananTable";

import {
  JenisSimpananFormModal,
  DeleteJenisSimpananModal,
  type JenisSimpananFormValues,
} from "@/components/savings/JenisSimpananModal";

// ============================================================
// INITIAL FORM
// ============================================================

const initialForm: JenisSimpananFormValues = {
  kode: "",
  nama: "",
  deskripsi: "",
  nominal_standar: "",
  minimal_setoran: "5000",
  wajib_dibayar: false,
  bisa_ditarik: false,
  status_aktif: true,
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : typeof error === "string"
      ? error
      : "Terjadi kesalahan saat memproses jenis simpanan.";
}

// ============================================================
// PAGE
// ============================================================

export default function AdminSimpananJenisPage() {
  const dispatch = useAppDispatch();

  const { can } = useModules();

  // ==========================================================
  // REDUX STATE
  // ==========================================================

  const jenisSimpanan = useAppSelector(
    (state) => state.simpanan.jenisSimpananItems,
  );

  const loaded = useAppSelector(
    (state) => state.simpanan.jenisSimpananLoaded,
  );

  const loading = useAppSelector(
    (state) => state.simpanan.loadingJenisSimpanan,
  );

  const processing = useAppSelector(
    (state) => state.simpanan.loadingJenisSimpananMutation,
  );

  const apiError = useAppSelector(
    (state) => state.simpanan.jenisSimpananError,
  );

  // ==========================================================
  // PERMISSION
  // ==========================================================

  const canEdit = can("settings.manage");

  // ==========================================================
  // LOCAL STATE
  // ==========================================================

  const [notice, notify] = useNotice();

  // Form tambah / ubah.
  const [form, setForm] =
    useState<JenisSimpananFormValues | null>(null);

  const [editingId, setEditingId] =
    useState<number | null>(null);

  const [formError, setFormError] = useState("");

  // Delete.
  const [selectedDelete, setSelectedDelete] =
    useState<JenisSimpanan | null>(null);

  const [deleteError, setDeleteError] = useState("");

  // ==========================================================
  // FETCH DATA
  // ==========================================================

  useEffect(() => {
    if (!loaded) {
      void dispatch(fetchJenisSimpanan());
    }
  }, [dispatch, loaded]);

  // ==========================================================
  // FORM HANDLER
  // ==========================================================

  const updateForm = (
    field: keyof JenisSimpananFormValues,
    value: string | boolean,
  ) => {
    setForm((current) =>
      current
        ? {
            ...current,
            [field]: value,
          } as JenisSimpananFormValues
        : current,
    );
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm({ ...initialForm });
    setFormError("");
  };

  const openEditModal = (item: JenisSimpanan) => {
    setEditingId(item.id_jenis_simpanan);

    setForm({
      kode: item.kode,
      nama: item.nama,
      deskripsi: item.deskripsi ?? "",
      nominal_standar:
        item.nominal_standar === null
          ? ""
          : String(item.nominal_standar),
      minimal_setoran:
        item.minimal_setoran === null || item.minimal_setoran === undefined
          ? "1000"
          : String(item.minimal_setoran),
      wajib_dibayar: item.wajib_dibayar,
      bisa_ditarik: Boolean(item.bisa_ditarik),
      status_aktif: item.status_aktif,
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

    const kode = form.kode.trim();
    const nama = form.nama.trim();

    const deskripsi = form.deskripsi.trim();

    const nominalInput = form.nominal_standar.trim();

    let nominal =
      nominalInput === ""
        ? null
        : Number(nominalInput);

    // Validasi kode.
    if (!kode) {
      setFormError("Kode jenis simpanan wajib diisi.");
      return;
    }

    // Validasi nama.
    if (!nama) {
      setFormError("Nama jenis simpanan wajib diisi.");
      return;
    }

    // Validasi nominal standar.
    if (nominal !== null) {
      if (!Number.isFinite(nominal) || nominal < 0) {
        setFormError(
          "Nominal standar harus berupa angka nol atau lebih.",
        );
        return;
      }
      if (nominal > 0) {
        const isPokok = kode.toUpperCase() === "POKOK" || nama.toUpperCase().includes("POKOK");
        if (isPokok && nominal < 5000) {
          setFormError("Nominal Simpanan Pokok minimal adalah Rp 5.000 dengan kelipatan Rp 500.");
          return;
        }
        if (nominal < 500) {
          setFormError("Nominal standar minimal adalah Rp 500 (kelipatan 500 perak).");
          return;
        }
        // Pembulatan ke kelipatan 500 perak terdekat
        nominal = Math.round(nominal / 500) * 500;
      }
    }

    const minSetorInput = form.minimal_setoran.trim();
    let minimalSetoran = minSetorInput === "" ? null : Number(minSetorInput);
    if (minimalSetoran !== null) {
      if (!Number.isFinite(minimalSetoran) || minimalSetoran < 0) {
        setFormError("Minimal setoran harus berupa angka non-negatif.");
        return;
      }
      if (minimalSetoran > 0) {
        minimalSetoran = Math.round(minimalSetoran / 500) * 500;
      }
    }

    const payload: SaveJenisSimpananDto = {
      kode,
      nama,
      deskripsi: deskripsi || null,
      nominal_standar: nominal,
      minimal_setoran: minimalSetoran,
      wajib_dibayar: form.wajib_dibayar,
      bisa_ditarik: form.bisa_ditarik,
      status_aktif: form.status_aktif,
    };

    try {
      if (editingId !== null) {
        // UPDATE.
        await dispatch(
          updateJenisSimpanan({
            id_jenis_simpanan: editingId,
            data: payload,
          }),
        ).unwrap();

        notify("Jenis simpanan berhasil diperbarui.");
      } else {
        // CREATE.
        await dispatch(
          createJenisSimpanan(payload),
        ).unwrap();

        notify("Jenis simpanan berhasil ditambahkan.");
      }

      closeFormModal();
    } catch (error: unknown) {
      setFormError(getErrorMessage(error));
    }
  };

  // ==========================================================
  // DELETE
  // ==========================================================

  const openDeleteModal = (item: JenisSimpanan) => {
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
        deleteJenisSimpanan(
          selectedDelete.id_jenis_simpanan,
        ),
      ).unwrap();

      notify("Jenis simpanan berhasil dihapus.");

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
            Jenis Simpanan
          </h1>

          <p className="text-xs sm:text-sm text-[#526158] mt-1">
            Mengelola jenis simpanan, kode, nominal standar,
            kewajiban pembayaran, dan status simpanan koperasi.
          </p>
        </div>

        {canEdit && (
          <Button
            size="sm"
            onClick={openCreateModal}
            className="flex items-center justify-center gap-1.5 border-[#075D20] bg-[#075D20] text-white hover:bg-[#064A1B] h-9 px-3.5 font-bold text-xs shadow-2xs"
          >
            <IconPlus size={16} />
            Tambah Jenis Simpanan
          </Button>
        )}
      </div>

      {/* FETCH ERROR */}
      {apiError && !form && !selectedDelete && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          {apiError}
        </p>
      )}

      {/* TABLE */}
      <JenisSimpananTable
        data={jenisSimpanan}
        loading={loading}
        canEdit={canEdit}
        onEdit={openEditModal}
        onDelete={openDeleteModal}
        onRefresh={async () => {
          await dispatch(fetchJenisSimpanan());
        }}
      />

      {/* CREATE / UPDATE MODAL */}
      <JenisSimpananFormModal
        isOpen={!!form}
        isEdit={editingId !== null}
        form={form}
        processing={processing}
        error={formError}
        onChange={updateForm}
        onSubmit={handleSave}
        onClose={closeFormModal}
      />

      {/* DELETE MODAL */}
      <DeleteJenisSimpananModal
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