
import { useMemo, useState } from "react";
import {
  Edit3,
  Plus,
  Trash2,
  Users,
  X,
  Loader2,
  CheckCircle2,
  Image,
} from "lucide-react";

import { useAppDispatch } from "@/store/hooks";
import {
  tambahPengurusCms,
  ubahPengurusCms,
  hapusPengurusCms,
} from "@/store/slices/cmsSlice";

import { useNotice } from "@/hooks/useNotice";
import { useCmsAdminContent } from "@/hooks/useCmsAdminContent";

import CmsSectionLayout from "@/components/cms/CmsSectionLayout";
import CmsImageUploader from "@/components/cms/CmsImageUploader";
import { CmsInput, CmsTextarea } from "@/components/cms/CmsFormField";

import type { CmsOfficerPayload } from "@/services/api/cmsApi";

/* =========================================================
   CONSTANTS
========================================================= */

const ROLE_OPTIONS = [
  { value: "ketua", label: "Ketua Pengurus" },
  { value: "pengawas", label: "Badan Pengawas" },
  { value: "sekretaris", label: "Sekretaris" },
  { value: "bendahara", label: "Bendahara" },
  { value: "pengurus", label: "Pengurus Operasional" },
] as const;

const ROLE_CONFIG: Record<
  CmsOfficerPayload["role"],
  { tag: string; color: string }
> = {
  ketua: {
    tag: "Pimpinan Eksekutif Tertinggi",
    color: "emerald",
  },
  pengawas: {
    tag: "Pengawas Independen",
    color: "purple",
  },
  sekretaris: {
    tag: "Administrasi & Keanggotaan",
    color: "blue",
  },
  bendahara: {
    tag: "Pengelola Arus Kas & Bank",
    color: "amber",
  },
  pengurus: {
    tag: "Pengurus Operasional",
    color: "emerald",
  },
};

/* =========================================================
   TYPES
========================================================= */

type DraftOfficer = Omit<CmsOfficerPayload, "id">;

interface DeleteTarget {
  id: string;
  title: string;
  subtitle: string;
}

/* =========================================================
   DEFAULT DATA
========================================================= */

const DEFAULT_OFFICER: DraftOfficer = {
  userId: null,
  fullName: "",
  positionTitle: "",
  role: "pengurus",
  roleTag: "Pengurus Operasional",
  avatarUrl: "",
  duty: "",
  skNumber: "",
  termStartYear: 2023,
  termEndYear: 2028,
  badgeColor: "emerald",
  displayOrder: 1,
  isPublicDisplayed: true,
  status: "ACTIVE",
};

/* =========================================================
   HELPERS
========================================================= */

function getRoleLabel(role: string): string {
  return (
    ROLE_OPTIONS.find((item) => item.value === role)?.label ??
    "Pengurus"
  );
}

function getBadgeClass(color?: string): string {
  const colors: Record<string, string> = {
    emerald: "bg-emerald-100 text-emerald-800 border-emerald-200",
    purple: "bg-purple-100 text-purple-800 border-purple-200",
    blue: "bg-blue-100 text-blue-800 border-blue-200",
    amber: "bg-amber-100 text-amber-800 border-amber-200",
  };

  return colors[color ?? "emerald"] ?? colors.emerald;
}

/* =========================================================
   PAGE
========================================================= */

export default function AdminCmsOfficersPage() {
  const dispatch = useAppDispatch();

  /* =======================================================
     REDUX
  ======================================================= */

  const {
    kontenAdmin,
    kontenAdminSudahDimuat,
    memuatKontenAdmin,
    refreshCms,
  } = useCmsAdminContent();

  const officers = useMemo(
    () => kontenAdmin?.officers ?? [],
    [kontenAdmin?.officers],
  );

  /* =======================================================
     LOCAL STATE
  ======================================================= */

  const [notice, notify] = useNotice();

  const [draft, setDraft] =
    useState<DraftOfficer>(DEFAULT_OFFICER);

  const [editingOfficerId, setEditingOfficerId] =
    useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] =
    useState<DeleteTarget | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  /* =======================================================
     OFFICER SUMMARY
  ======================================================= */

  const totalOfficers = officers.length;

  const activeOfficers = useMemo(
    () =>
      officers.filter(
        (item) =>
          item.status === "ACTIVE" &&
          item.isPublicDisplayed !== false,
      ).length,
    [officers],
  );

  /* =======================================================
     FORM
  ======================================================= */

  const handleOpenAdd = () => {
    const maxOrder = officers.reduce(
      (max, officer) =>
        Math.max(max, Number(officer.displayOrder ?? 0)),
      0,
    );

    setEditingOfficerId(null);

    setDraft({
      ...DEFAULT_OFFICER,
      displayOrder: maxOrder + 1,
    });
  };

  const handleOpenEdit = (officer: CmsOfficerPayload) => {
    const { id, ...data } = officer;

    setEditingOfficerId(String(id));

    setDraft({
      ...DEFAULT_OFFICER,
      ...data,
    });
  };

  const handleResetForm = () => {
    handleOpenAdd();
  };

  /* =======================================================
     ROLE
  ======================================================= */

  const handleRoleChange = (
    role: CmsOfficerPayload["role"],
  ) => {
    const config = ROLE_CONFIG[role];

    setDraft((previous) => ({
      ...previous,
      role,
      roleTag: config.tag,
      badgeColor: config.color,
    }));
  };

  /* =======================================================
     SAVE OFFICER
  ======================================================= */

  const handleSave = async () => {
    if (!draft.fullName.trim()) {
      notify("Nama lengkap pengurus wajib diisi.", "error");
      return;
    }

    if (!draft.positionTitle.trim()) {
      notify("Jabatan organisasi wajib diisi.", "error");
      return;
    }

    if (draft.termStartYear && draft.termEndYear) {
      if (draft.termEndYear < draft.termStartYear) {
        notify(
          "Tahun akhir periode tidak boleh lebih kecil dari tahun awal.",
          "error",
        );
        return;
      }
    }

    if (isSaving) return;

    setIsSaving(true);

    try {
      if (editingOfficerId) {
        await dispatch(
          ubahPengurusCms({
            id: editingOfficerId,
            data: draft,
          }),
        ).unwrap();

        notify("Data pengurus berhasil diperbarui.");
      } else {
        await dispatch(
          tambahPengurusCms(draft),
        ).unwrap();

        notify("Pengurus berhasil ditambahkan.");
      }

      handleResetForm();

      await refreshCms();
    } catch (error: unknown) {
      notify(
        error instanceof Error
          ? error.message
          : "Gagal menyimpan data pengurus.",
        "error",
      );
    } finally {
      setIsSaving(false);
    }
  };

  /* =======================================================
     DELETE OFFICER
  ======================================================= */

  const handleOpenDelete = (officer: CmsOfficerPayload) => {
    if (!officer.id) return;

    setDeleteTarget({
      id: String(officer.id),
      title: officer.fullName,
      subtitle: officer.positionTitle,
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;

    setIsDeleting(true);

    try {
      await dispatch(
        hapusPengurusCms({
          id: deleteTarget.id,
        }),
      ).unwrap();

      if (editingOfficerId === deleteTarget.id) {
        handleResetForm();
      }

      await refreshCms();

      notify("Pengurus berhasil dihapus dari struktur organisasi.");
      setDeleteTarget(null);
    } catch (error: unknown) {
      notify(
        error instanceof Error
          ? error.message
          : "Gagal menghapus pengurus.",
        "error",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  /* =======================================================
     ORDERING
  ======================================================= */

  const sortedOfficers = useMemo(
    () =>
      [...officers].sort(
        (a, b) =>
          Number(a.displayOrder ?? 0) -
          Number(b.displayOrder ?? 0),
      ),
    [officers],
  );

  /* =======================================================
     RENDER
  ======================================================= */

  return (
    <CmsSectionLayout
      title="Struktur Pengurus & Dewan Pengawas"
      description="Kelola profil, jabatan, foto, nomor SK, masa jabatan, dan tugas pengurus koperasi."
      notice={notice}
      isLoading={memuatKontenAdmin && !kontenAdminSudahDimuat}
      isSaving={false}
      showSave={false}
    >
      {/* SUMMARY */}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-[#DCE3DE] shadow-xs">
          <div className="text-xs text-stone-500 font-medium">
            Total Pengurus
          </div>
          <div className="text-2xl font-extrabold text-[#17211C] mt-1">
            {totalOfficers}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#DCE3DE] shadow-xs">
          <div className="text-xs text-stone-500 font-medium">
            Pengurus Ditampilkan
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1">
            {activeOfficers}
          </div>
        </div>
      </div>

      {/* FORM */}

      <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-100 pb-4">
          <div>
            <h2 className="text-base font-bold text-[#17211C] flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-700" />
              {editingOfficerId
                ? "Edit Data Pengurus"
                : "Tambah Pengurus Baru"}
            </h2>
            <p className="text-xs text-[#526158] mt-0.5">
              Data profil disimpan pada section JSON officers.
            </p>
          </div>

          {!editingOfficerId && (
            <button
              type="button"
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold hover:bg-emerald-100"
            >
              <Plus className="w-4 h-4" />
              Form Baru
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <CmsInput
            label="Nama Lengkap & Gelar *"
            value={draft.fullName}
            placeholder="Nama lengkap pengurus"
            onChange={(event) =>
              setDraft((previous) => ({
                ...previous,
                fullName: event.target.value,
              }))
            }
          />

          <CmsInput
            label="Jabatan Organisasi *"
            value={draft.positionTitle}
            placeholder="Contoh: Ketua Pengurus"
            onChange={(event) =>
              setDraft((previous) => ({
                ...previous,
                positionTitle: event.target.value,
              }))
            }
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-[#17211C] mb-1">
              Role Organisasi
            </label>

            <select
              value={draft.role}
              onChange={(event) =>
                handleRoleChange(
                  event.target.value as CmsOfficerPayload["role"],
                )
              }
              className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-semibold text-[#17211C] focus:outline-none focus:border-[#075D20]"
            >
              {ROLE_OPTIONS.map((role) => (
                <option key={role.value} value={role.value}>
                  {role.label}
                </option>
              ))}
            </select>
          </div>

          <CmsInput
            label="Tag Jabatan"
            value={draft.roleTag ?? ""}
            onChange={(event) =>
              setDraft((previous) => ({
                ...previous,
                roleTag: event.target.value,
              }))
            }
          />
        </div>

        <CmsImageUploader
          label="Foto Profil Pengurus"
          description="Unggah foto formal pengurus atau gunakan URL gambar."
          folder="officers"
          maxWidth={600}
          previewAspect="square"
          value={draft.avatarUrl ?? ""}
          onChange={(avatarUrl) =>
            setDraft((previous) => ({
              ...previous,
              avatarUrl,
            }))
          }
        />

        <CmsTextarea
          label="Tugas Pokok & Tanggung Jawab"
          rows={3}
          value={draft.duty ?? ""}
          onChange={(event) =>
            setDraft((previous) => ({
              ...previous,
              duty: event.target.value,
            }))
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <CmsInput
            label="Nomor SK"
            value={draft.skNumber ?? ""}
            placeholder="SK-01/KOP-PMI/V/2023"
            onChange={(event) =>
              setDraft((previous) => ({
                ...previous,
                skNumber: event.target.value,
              }))
            }
          />

          <CmsInput
            label="Awal Periode"
            type="number"
            value={String(draft.termStartYear ?? "")}
            onChange={(event) =>
              setDraft((previous) => ({
                ...previous,
                termStartYear: Number(event.target.value),
              }))
            }
          />

          <CmsInput
            label="Akhir Periode"
            type="number"
            value={String(draft.termEndYear ?? "")}
            onChange={(event) =>
              setDraft((previous) => ({
                ...previous,
                termEndYear: Number(event.target.value),
              }))
            }
          />

          <CmsInput
            label="Urutan Tampilan"
            type="number"
            value={String(draft.displayOrder ?? 1)}
            onChange={(event) =>
              setDraft((previous) => ({
                ...previous,
                displayOrder: Number(event.target.value),
              }))
            }
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-[#17211C] mb-1">
              Status Pengurus
            </label>
            <select
              value={draft.status ?? "ACTIVE"}
              onChange={(event) =>
                setDraft((previous) => ({
                  ...previous,
                  status: event.target.value as "ACTIVE" | "INACTIVE",
                }))
              }
              className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium"
            >
              <option value="ACTIVE">Aktif</option>
              <option value="INACTIVE">Tidak Aktif</option>
            </select>
          </div>

          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 text-xs font-medium text-stone-700">
              <input
                type="checkbox"
                checked={draft.isPublicDisplayed ?? true}
                onChange={(event) =>
                  setDraft((previous) => ({
                    ...previous,
                    isPublicDisplayed: event.target.checked,
                  }))
                }
                className="w-4 h-4 accent-emerald-700"
              />
              Tampilkan pada website publik
            </label>
          </div>
        </div>

        {draft.userId && (
          <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900">
            <div className="flex items-center gap-2 font-bold">
              <CheckCircle2 className="w-4 h-4" />
              Terhubung dengan akun pengguna
            </div>
            <p className="mt-1">
              Referensi User ID: {draft.userId}
            </p>
            <p className="text-[11px] mt-1 text-blue-700">
              Perubahan profil CMS tidak mengubah nama atau role akun pengguna.
            </p>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
          {editingOfficerId && (
            <button
              type="button"
              disabled={isSaving}
              onClick={handleResetForm}
              className="px-4 py-2 rounded-xl border border-stone-300 text-stone-600 text-xs font-bold hover:bg-stone-50 disabled:opacity-50"
            >
              Batal Edit
            </button>
          )}

          <button
            type="button"
            disabled={isSaving}
            onClick={handleSave}
            className="inline-flex items-center justify-center gap-2 min-w-[170px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold disabled:opacity-60"
          >
            {isSaving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}

            {isSaving
              ? "Menyimpan..."
              : editingOfficerId
                ? "Perbarui Pengurus"
                : "Tambah Pengurus"}
          </button>
        </div>
      </div>

      {/* OFFICER LIST */}

      <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-5">
        <div>
          <h2 className="text-base font-bold text-[#17211C]">
            Daftar Struktur Pengurus ({totalOfficers})
          </h2>
          <p className="text-xs text-[#526158] mt-0.5">
            Daftar profil yang tersimpan pada section officers.
          </p>
        </div>

        {sortedOfficers.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sortedOfficers.map((officer) => (
              <div
                key={officer.id}
                className="p-4 rounded-2xl bg-stone-50 border border-stone-200 flex flex-col justify-between"
              >
                <div className="flex items-start gap-3">
                  <div className="w-16 h-16 rounded-xl bg-white border border-stone-300 shrink-0 overflow-hidden flex items-center justify-center">
                    {officer.avatarUrl ? (
                      <img
                        src={officer.avatarUrl}
                        alt={officer.fullName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Image className="w-6 h-6 text-stone-300" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span
                        className={`text-[10px] font-extrabold uppercase px-2 py-1 rounded-full border ${getBadgeClass(
                          officer.badgeColor,
                        )}`}
                      >
                        {officer.roleTag}
                      </span>

                      <span
                        className={`text-[10px] font-bold px-2 py-1 rounded-full ${
                          officer.status === "ACTIVE"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-stone-200 text-stone-600"
                        }`}
                      >
                        {officer.status === "ACTIVE" ? "Aktif" : "Tidak Aktif"}
                      </span>
                    </div>

                    <h3 className="font-extrabold text-sm text-stone-900">
                      {officer.fullName}
                    </h3>

                    <p className="text-xs text-emerald-800 font-bold mt-0.5">
                      {officer.positionTitle}
                    </p>

                    <p className="text-[11px] text-stone-500 mt-1">
                      {getRoleLabel(officer.role)}
                    </p>

                    <p className="text-[11px] text-stone-600 mt-2 leading-relaxed line-clamp-3">
                      {officer.duty}
                    </p>

                    <p className="text-[10px] text-stone-400 font-mono mt-2">
                      {officer.skNumber}
                    </p>

                    <p className="text-[10px] text-stone-400">
                      Periode {officer.termStartYear} – {officer.termEndYear}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 mt-3 border-t border-stone-200">
                  <span
                    className={`text-[10px] font-bold ${
                      officer.isPublicDisplayed !== false
                        ? "text-emerald-700"
                        : "text-stone-400"
                    }`}
                  >
                    {officer.isPublicDisplayed !== false
                      ? "Ditampilkan di website"
                      : "Disembunyikan dari website"}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(officer)}
                      className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-100 transition-colors"
                      title="Edit Pengurus"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenDelete(officer)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-100 transition-colors"
                      title="Hapus Pengurus"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-10 text-xs text-stone-500">
            Belum ada data struktur pengurus.
          </div>
        )}
      </div>

      {/* DELETE CONFIRMATION */}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-stone-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-stone-200 shadow-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-stone-900">
                Konfirmasi Hapus Pengurus
              </h2>

              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="p-1 rounded-lg text-stone-400 hover:bg-stone-100 disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200">
              <div className="flex items-start gap-2.5">
                <Trash2 className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-rose-950">
                    Hapus profil pengurus ini?
                  </p>
                  <p className="text-[11px] text-rose-800 mt-1">
                    Profil akan dihapus dari daftar struktur organisasi website.
                    Akun User yang direferensikan tidak ikut dihapus.
                  </p>
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-stone-50 border border-stone-200">
              <p className="text-xs font-bold text-stone-900">
                {deleteTarget.title}
              </p>
              <p className="text-[11px] text-stone-500 mt-1">
                {deleteTarget.subtitle}
              </p>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-stone-300 text-stone-600 text-xs font-bold disabled:opacity-50"
              >
                Batal
              </button>

              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-60"
              >
                {isDeleting && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                {isDeleting ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}
    </CmsSectionLayout>
  );
}
