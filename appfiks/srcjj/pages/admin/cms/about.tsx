
import { useEffect, useState } from "react";
import { Building, Edit3, Plus, Trash2 } from "lucide-react";
import { useAppDispatch } from "@/store/hooks";
import {
  ubahAboutCms,
  tambahMisiCms,
  ubahMisiCms,
  hapusMisiCms,
} from "@/store/slices/cmsSlice";
import { useNotice } from "@/hooks/useNotice";
import { useCmsAdminContent } from "@/hooks/useCmsAdminContent";
import CmsSectionLayout from "@/components/cms/CmsSectionLayout";
import CmsImageUploader from "@/components/cms/CmsImageUploader";
import { CmsInput, CmsTextarea } from "@/components/cms/CmsFormField";
import type {
  CmsAboutPayload,
  CmsMissionPayload,
} from "@/services/api/cmsApi";

const DEFAULT_ABOUT: CmsAboutPayload = {
  badge: "",
  headline: "",
  description: "",
  image_url: "",
  image_caption: "",
  legal_number: "",
  legal_date: "",
  jurisdiction: "",
  foundation_principle: "",
  vision: "",
  is_active: true,
  missions: [],
};

const DEFAULT_MISSION: CmsMissionPayload = {
  num_label: "01",
  title: "",
  description: "",
  tag: "",
  mission_order: 1,
  is_active: true,
};

export default function AdminCmsAboutPage() {
  const dispatch = useAppDispatch();

  const { kontenAdmin, memuatKontenAdmin, refreshCms } =
    useCmsAdminContent();

  const [notice, notify] = useNotice();
  const [draft, setDraft] = useState<CmsAboutPayload>(DEFAULT_ABOUT);
  const [missionForm, setMissionForm] =
    useState<CmsMissionPayload>(DEFAULT_MISSION);

  const [editingMissionId, setEditingMissionId] =
    useState<string | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [isSavingMission, setIsSavingMission] = useState(false);

  useEffect(() => {
    if (kontenAdmin?.about) {
      setDraft({
        ...DEFAULT_ABOUT,
        ...kontenAdmin.about,
        missions: kontenAdmin.about.missions ?? [],
      });
    }
  }, [kontenAdmin?.about]);

  const handleSaveAbout = async () => {
    if (isSaving) return;

    setIsSaving(true);

    try {
      const { missions, ...aboutData } = draft;

      await dispatch(ubahAboutCms(aboutData as CmsAboutPayload)).unwrap();
      await refreshCms();

      notify("Profil, legalitas, dan visi berhasil diperbarui.");
    } catch (error: unknown) {
      notify(
        error instanceof Error ? error.message : "Gagal menyimpan About.",
        "error",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenAddMission = () => {
    const missions = draft.missions ?? [];

    setEditingMissionId(null);
    setMissionForm({
      ...DEFAULT_MISSION,
      mission_order: missions.length + 1,
      num_label: String(missions.length + 1).padStart(2, "0"),
    });
  };

  const handleOpenEditMission = (mission: CmsMissionPayload) => {
    setEditingMissionId(String(mission.id));
    setMissionForm({ ...mission });
  };

  const handleSaveMission = async () => {
    if (!missionForm.title.trim() || !missionForm.description.trim()) {
      notify("Judul dan deskripsi misi wajib diisi.", "error");
      return;
    }

    if (isSavingMission) return;

    setIsSavingMission(true);

    try {
      const { id, ...payload } = missionForm;

      if (editingMissionId) {
        await dispatch(
          ubahMisiCms({
            id: editingMissionId,
            data: payload,
          }),
        ).unwrap();

        notify("Butir misi berhasil diperbarui.");
      } else {
        await dispatch(tambahMisiCms(payload)).unwrap();

        notify("Butir misi berhasil ditambahkan.");
      }

      setMissionForm(DEFAULT_MISSION);
      setEditingMissionId(null);
      await refreshCms();
    } catch (error: unknown) {
      notify(
        error instanceof Error ? error.message : "Gagal menyimpan misi.",
        "error",
      );
    } finally {
      setIsSavingMission(false);
    }
  };

  const handleDeleteMission = async (id?: string) => {
    if (!id) return;

    try {
      await dispatch(hapusMisiCms({ id })).unwrap();
      await refreshCms();
      notify("Butir misi berhasil dihapus.");
    } catch (error: unknown) {
      notify(
        error instanceof Error ? error.message : "Gagal menghapus misi.",
        "error",
      );
    }
  };

  return (
    <CmsSectionLayout
      title="Tentang, Legalitas, Visi & Misi"
      description="Kelola profil koperasi, informasi legalitas, visi, dan butir misi."
      notice={notice}
      isLoading={memuatKontenAdmin && !kontenAdmin}
      isSaving={isSaving}
      onSave={handleSaveAbout}
    >
      <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-6">
        <h2 className="text-base font-bold text-[#17211C] flex items-center gap-2">
          <Building className="w-5 h-5 text-blue-700" />
          Profil & Legalitas Koperasi
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <CmsInput
            label="Badge"
            value={draft.badge}
            onChange={(event) =>
              setDraft((previous) => ({
                ...previous,
                badge: event.target.value,
              }))
            }
          />

          <CmsInput
            label="Headline"
            value={draft.headline}
            onChange={(event) =>
              setDraft((previous) => ({
                ...previous,
                headline: event.target.value,
              }))
            }
          />
        </div>

        <CmsTextarea
          label="Deskripsi Profil"
          rows={5}
          value={draft.description}
          onChange={(event) =>
            setDraft((previous) => ({
              ...previous,
              description: event.target.value,
            }))
          }
        />

        <CmsImageUploader
          label="Foto Profil Koperasi"
          folder="about"
          maxWidth={1200}
          previewAspect="wide"
          value={draft.image_url}
          onChange={(image_url) =>
            setDraft((previous) => ({
              ...previous,
              image_url,
            }))
          }
        />

        <CmsInput
          label="Keterangan Foto"
          value={draft.image_caption}
          onChange={(event) =>
            setDraft((previous) => ({
              ...previous,
              image_caption: event.target.value,
            }))
          }
        />

        <div className="pt-4 border-t border-stone-100 space-y-4">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-stone-500">
            Legalitas Hukum
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <CmsInput
              label="Nomor Akta"
              value={draft.legal_number}
              onChange={(event) =>
                setDraft((previous) => ({
                  ...previous,
                  legal_number: event.target.value,
                }))
              }
            />

            <CmsInput
              label="Tanggal Pendirian"
              value={draft.legal_date}
              onChange={(event) =>
                setDraft((previous) => ({
                  ...previous,
                  legal_date: event.target.value,
                }))
              }
            />

            <CmsInput
              label="Kedudukan Hukum"
              value={draft.jurisdiction}
              onChange={(event) =>
                setDraft((previous) => ({
                  ...previous,
                  jurisdiction: event.target.value,
                }))
              }
            />

            <CmsInput
              label="Asas & Landasan"
              value={draft.foundation_principle}
              onChange={(event) =>
                setDraft((previous) => ({
                  ...previous,
                  foundation_principle: event.target.value,
                }))
              }
            />
          </div>
        </div>

        <div className="pt-4 border-t border-stone-100">
          <CmsTextarea
            label="Visi Koperasi"
            rows={3}
            value={draft.vision}
            onChange={(event) =>
              setDraft((previous) => ({
                ...previous,
                vision: event.target.value,
              }))
            }
          />
        </div>

        <label className="flex items-center gap-2 text-xs text-stone-700">
          <input
            type="checkbox"
            checked={draft.is_active ?? true}
            onChange={(event) =>
              setDraft((previous) => ({
                ...previous,
                is_active: event.target.checked,
              }))
            }
            className="w-4 h-4 accent-emerald-700"
          />
          Tampilkan section About di website publik
        </label>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#17211C]">
              Daftar Butir Misi
            </h2>
            <p className="text-xs text-[#526158] mt-0.5">
              Misi tersimpan sebagai array di dalam JSON section About.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenAddMission}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
          >
            <Plus className="w-4 h-4" />
            Tambah Misi
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(draft.missions ?? []).map((mission) => (
            <div
              key={mission.id ?? mission.mission_order}
              className="p-4 rounded-xl bg-stone-50 border border-stone-200"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-black px-2 py-1 rounded bg-white border border-stone-300">
                  {mission.num_label}
                </span>
                <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-1 rounded">
                  {mission.tag}
                </span>
              </div>

              <h3 className="font-bold text-sm text-stone-900 mt-3">
                {mission.title}
              </h3>

              <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                {mission.description}
              </p>

              <div className="flex justify-end gap-2 pt-3 mt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => handleOpenEditMission(mission)}
                  className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-100"
                >
                  <Edit3 className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => handleDeleteMission(mission.id)}
                  className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-100"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-4 border-t border-stone-200 space-y-3">
          <h3 className="text-xs font-bold text-stone-800">
            {editingMissionId ? "Edit Butir Misi" : "Tambah Butir Misi"}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <CmsInput
              label="Nomor"
              value={missionForm.num_label}
              onChange={(event) =>
                setMissionForm((previous) => ({
                  ...previous,
                  num_label: event.target.value,
                }))
              }
            />

            <div className="sm:col-span-2">
              <CmsInput
                label="Tag"
                value={missionForm.tag}
                onChange={(event) =>
                  setMissionForm((previous) => ({
                    ...previous,
                    tag: event.target.value,
                  }))
                }
              />
            </div>
          </div>

          <CmsInput
            label="Judul Misi"
            value={missionForm.title}
            onChange={(event) =>
              setMissionForm((previous) => ({
                ...previous,
                title: event.target.value,
              }))
            }
          />

          <CmsTextarea
            label="Deskripsi Misi"
            rows={3}
            value={missionForm.description}
            onChange={(event) =>
              setMissionForm((previous) => ({
                ...previous,
                description: event.target.value,
              }))
            }
          />

          <div className="flex justify-end gap-2">
            {editingMissionId && (
              <button
                type="button"
                onClick={() => {
                  setEditingMissionId(null);
                  setMissionForm(DEFAULT_MISSION);
                }}
                className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-bold text-stone-600"
              >
                Batal Edit
              </button>
            )}

            <button
              type="button"
              disabled={isSavingMission}
              onClick={handleSaveMission}
              className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold disabled:opacity-60"
            >
              {isSavingMission ? "Menyimpan..." : "Simpan Misi"}
            </button>
          </div>
        </div>
      </div>
    </CmsSectionLayout>
  );
}
