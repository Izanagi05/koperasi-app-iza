
import { useEffect, useState } from "react";
import { Edit3, Plus, Trash2, Users } from "lucide-react";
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

type RolePengurus = CmsOfficerPayload["role"];

const DEFAULT_OFFICER: Omit<CmsOfficerPayload, "id"> = {
  fullName: "",
  positionTitle: "",
  role: "pengurus",
  roleTag: "Pengurus Operasional",
  avatarUrl: "",
  duty: "",
  skNumber: "",
  termStartYear: 2023,
  termEndYear: 2028,
  badgeColor: "bg-emerald-50 text-emerald-800 border-emerald-300",
  displayOrder: 1,
};

export default function AdminCmsOfficersPage() {
  const dispatch = useAppDispatch();

  const { kontenAdmin, memuatKontenAdmin, refreshCms } =
    useCmsAdminContent();

  const [notice, notify] = useNotice();
  const [draft, setDraft] =
    useState<Omit<CmsOfficerPayload, "id">>(DEFAULT_OFFICER);

  const [editingOfficerId, setEditingOfficerId] =
    useState<string | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  const officers = kontenAdmin?.officers ?? [];

  useEffect(() => {
    setDraft((previous) => ({
      ...previous,
      displayOrder: officers.length + 1,
    }));
  }, [officers.length]);

  const handleRoleChange = (role: RolePengurus) => {
    const roleConfig: Record<
      RolePengurus,
      { tag: string; color: string }
    > = {
      ketua: {
        tag: "Pimpinan Eksekutif Tertinggi",
        color: "bg-emerald-50 text-emerald-800 border-emerald-300",
      },
      sekretaris: {
        tag: "Administrasi & Keanggotaan",
        color: "bg-blue-50 text-blue-800 border-blue-300",
      },
      bendahara: {
        tag: "Pengelola Arus Kas & Bank",
        color: "bg-amber-50 text-amber-800 border-amber-300",
      },
      pengawas: {
        tag: "Pengawas Independen",
        color: "bg-purple-50 text-purple-800 border-purple-300",
      },
      pengurus: {
        tag: "Pengurus Operasional",
        color: "bg-stone-50 text-stone-800 border-stone-300",
      },
    };

    setDraft((previous) => ({
      ...previous,
      role,
      roleTag: roleConfig[role].tag,
      badgeColor: roleConfig[role].color,
    }));
  };

  const handleEdit = (officer: CmsOfficerPayload) => {
    const { id, ...data } = officer;

    setEditingOfficerId(String(id));
    setDraft({
      ...DEFAULT_OFFICER,
      ...data,
    });
  };

  const handleResetForm = () => {
    setEditingOfficerId(null);
    setDraft({
      ...DEFAULT_OFFICER,
      displayOrder: officers.length + 1,
    });
  };

  const handleSave = async () => {
    if (!draft.fullName.trim() || !draft.positionTitle.trim()) {
      notify("Nama lengkap dan jabatan pengurus wajib diisi.", "error");
      return;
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
        await dispatch(tambahPengurusCms(draft)).unwrap();
        notify("Pengurus berhasil ditambahkan.");
      }

      handleResetForm();
      await refreshCms();
    } catch (error: unknown) {
      notify(
        error instanceof Error ? error.message : "Gagal menyimpan pengurus.",
        "error",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (isDeleting) return;

    setIsDeleting(id);

    try {
      await dispatch(hapusPengurusCms({ id })).unwrap();
      await refreshCms();

      if (editingOfficerId === id) {
        handleResetForm();
      }

      notify("Pengurus berhasil dihapus dari struktur organisasi.");
    } catch (error: unknown) {
      notify(
        error instanceof Error ? error.message : "Gagal menghapus pengurus.",
        "error",
      );
    } finally {
      setIsDeleting(null);
    }
  };

  return (
    <CmsSectionLayout
      title="Struktur Pengurus & Dewan Pengawas"
      description="Kelola nama, jabatan, foto, nomor SK, masa jabatan, dan tugas pengurus."
      notice={notice}
      isLoading={memuatKontenAdmin && !kontenAdmin}
      isSaving={isSaving}
      onSave={handleSave}
    >
      <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-5">
        <div>
          <h2 className="text-base font-bold text-[#17211C] flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-700" />
            {editingOfficerId ? "Edit Data Pengurus" : "Tambah Pengurus"}
          </h2>
          <p className="text-xs text-[#526158] mt-0.5">
            Data disimpan pada tabel officers dan users.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <CmsInput
            label="Nama Lengkap"
            value={draft.fullName}
            onChange={(event) =>
              setDraft((previous) => ({
                ...previous,
                fullName: event.target.value,
              }))
            }
          />

          <CmsInput
            label="Jabatan Organisasi"
            value={draft.positionTitle}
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
              Role Pengurus
            </label>
            <select
              value={draft.role}
              onChange={(event) =>
                handleRoleChange(event.target.value as RolePengurus)
              }
              className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium"
            >
              <option value="ketua">Ketua</option>
              <option value="sekretaris">Sekretaris</option>
              <option value="bendahara">Bendahara</option>
              <option value="pengawas">Pengawas</option>
              <option value="pengurus">Pengurus</option>
            </select>
          </div>

          <CmsInput
            label="Role Tag"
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

        <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
          {editingOfficerId && (
            <button
              type="button"
              onClick={handleResetForm}
              className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-bold text-stone-600"
            >
              Batal Edit
            </button>
          )}

          <button
            type="button"
            disabled={isSaving}
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            {isSaving
              ? "Menyimpan..."
              : editingOfficerId
                ? "Perbarui Pengurus"
                : "Tambah Pengurus"}
          </button>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-4">
        <div>
          <h2 className="text-base font-bold text-[#17211C]">
            Daftar Pengurus ({officers.length})
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {officers.map((officer) => (
            <div
              key={officer.id}
              className="p-4 rounded-2xl bg-stone-50 border border-stone-200 flex flex-col justify-between"
            >
              <div className="flex items-start gap-3">
                <img
                  src={officer.avatarUrl || "/assets/default-avatar.png"}
                  alt={officer.fullName}
                  className="w-16 h-16 rounded-xl object-cover border border-stone-300 shrink-0"
                />

                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-bold uppercase px-2 py-1 rounded-full bg-emerald-100 text-emerald-800">
                    {officer.roleTag}
                  </span>

                  <h3 className="font-extrabold text-sm text-stone-900 mt-2">
                    {officer.fullName}
                  </h3>

                  <p className="text-xs font-bold text-emerald-800">
                    {officer.positionTitle}
                  </p>

                  <p className="text-[11px] text-stone-600 mt-1">
                    {officer.duty}
                  </p>

                  <p className="text-[10px] text-stone-400 mt-1">
                    SK: {officer.skNumber}
                  </p>
                  <p className="text-[10px] text-stone-400">
                    {officer.termStartYear} – {officer.termEndYear}
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 mt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => handleEdit(officer)}
                  className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-100"
                >
                  <Edit3 className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  disabled={isDeleting === String(officer.id)}
                  onClick={() => handleDelete(String(officer.id))}
                  className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-100 disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {officers.length === 0 && (
          <div className="text-center py-8 text-xs text-stone-500">
            Belum ada data pengurus.
          </div>
        )}
      </div>
    </CmsSectionLayout>
  );
}
