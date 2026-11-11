
import { useEffect, useState } from "react";
import { Briefcase, Edit3, Plus, Trash2, X } from "lucide-react";
import { useAppDispatch } from "@/store/hooks";
import {
  tambahLayananCms,
  ubahLayananCms,
  hapusLayananCms,
} from "@/store/slices/cmsSlice";
import { useNotice } from "@/hooks/useNotice";
import { useCmsAdminContent } from "@/hooks/useCmsAdminContent";
import CmsSectionLayout from "@/components/cms/CmsSectionLayout";
import { CmsInput, CmsTextarea } from "@/components/cms/CmsFormField";
import type { CmsServicePayload } from "@/services/api/cmsApi";

const DEFAULT_SERVICE: CmsServicePayload = {
  code: "01",
  tag: "Layanan Utama",
  title: "",
  description: "",
  points: [],
  footer_note: "Tersedia bagi Anggota Aktif Koperasi",
  order_index: 1,
  is_active: true,
};

export default function AdminCmsServicesPage() {
  const dispatch = useAppDispatch();

  const { kontenAdmin, memuatKontenAdmin, refreshCms } =
    useCmsAdminContent();

  const [notice, notify] = useNotice();
  const [serviceForm, setServiceForm] =
    useState<CmsServicePayload>(DEFAULT_SERVICE);

  const [editingServiceId, setEditingServiceId] =
    useState<string | null>(null);

  const [newPoint, setNewPoint] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  const services = kontenAdmin?.services ?? [];

  useEffect(() => {
    const maxCode = services.reduce((max, service) => {
      const value = Number.parseInt(service.code || "0", 10);
      return Number.isFinite(value) ? Math.max(max, value) : max;
    }, 0);

    if (!editingServiceId) {
      setServiceForm((previous) => ({
        ...previous,
        code: String(maxCode + 1).padStart(2, "0"),
        order_index: services.length + 1,
      }));
    }
  }, [services.length, editingServiceId]);

  const handleOpenEdit = (service: CmsServicePayload) => {
    setEditingServiceId(String(service.id ?? service.code));
    setServiceForm({
      ...service,
      points: [...(service.points ?? [])],
    });
    setNewPoint("");
  };

  const handleResetForm = () => {
    setEditingServiceId(null);
    setServiceForm({
      ...DEFAULT_SERVICE,
      order_index: services.length + 1,
    });
    setNewPoint("");
  };

  const handleAddPoint = () => {
    if (!newPoint.trim()) return;

    setServiceForm((previous) => ({
      ...previous,
      points: [...(previous.points ?? []), newPoint.trim()],
    }));

    setNewPoint("");
  };

  const handleRemovePoint = (index: number) => {
    setServiceForm((previous) => ({
      ...previous,
      points: (previous.points ?? []).filter(
        (_, itemIndex) => itemIndex !== index,
      ),
    }));
  };

  const handleSave = async () => {
    if (
      !serviceForm.code.trim() ||
      !serviceForm.title.trim() ||
      !serviceForm.description.trim()
    ) {
      notify("Kode, judul, dan deskripsi layanan wajib diisi.", "error");
      return;
    }

    if (isSaving) return;

    setIsSaving(true);

    try {
      const { id, ...payload } = serviceForm;

      if (editingServiceId) {
        await dispatch(
          ubahLayananCms({
            id: editingServiceId,
            data: payload as CmsServicePayload,
          }),
        ).unwrap();

        notify("Layanan berhasil diperbarui.");
      } else {
        await dispatch(tambahLayananCms(payload)).unwrap();
        notify("Layanan berhasil ditambahkan.");
      }

      handleResetForm();
      await refreshCms();
    } catch (error: unknown) {
      notify(
        error instanceof Error ? error.message : "Gagal menyimpan layanan.",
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
      await dispatch(hapusLayananCms({ id })).unwrap();
      await refreshCms();

      if (editingServiceId === id) {
        handleResetForm();
      }

      notify("Layanan berhasil dihapus.");
    } catch (error: unknown) {
      notify(
        error instanceof Error ? error.message : "Gagal menghapus layanan.",
        "error",
      );
    } finally {
      setIsDeleting(null);
    }
  };

  const sortedServices = [...services].sort(
    (a, b) =>
      (a.order_index ?? 0) - (b.order_index ?? 0),
  );

  return (
    <CmsSectionLayout
      title="Layanan & Unit Usaha Koperasi"
      description="Kelola katalog layanan, deskripsi, poin keunggulan, dan urutan tampilan."
      notice={notice}
      isLoading={memuatKontenAdmin && !kontenAdmin}
      isSaving={isSaving}
      onSave={handleSave}
    >
      <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-5">
        <div>
          <h2 className="text-base font-bold text-[#17211C] flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-purple-700" />
            {editingServiceId ? "Edit Layanan" : "Tambah Layanan"}
          </h2>
          <p className="text-xs text-[#526158] mt-0.5">
            Setiap layanan disimpan sebagai satu item di JSON array services.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <CmsInput
            label="Kode Layanan"
            value={serviceForm.code}
            onChange={(event) =>
              setServiceForm((previous) => ({
                ...previous,
                code: event.target.value,
              }))
            }
          />

          <div className="sm:col-span-2">
            <CmsInput
              label="Tag Kategori"
              value={serviceForm.tag}
              onChange={(event) =>
                setServiceForm((previous) => ({
                  ...previous,
                  tag: event.target.value,
                }))
              }
            />
          </div>
        </div>

        <CmsInput
          label="Judul Layanan"
          value={serviceForm.title}
          onChange={(event) =>
            setServiceForm((previous) => ({
              ...previous,
              title: event.target.value,
            }))
          }
        />

        <CmsTextarea
          label="Deskripsi Layanan"
          rows={3}
          value={serviceForm.description}
          onChange={(event) =>
            setServiceForm((previous) => ({
              ...previous,
              description: event.target.value,
            }))
          }
        />

        <div className="space-y-2">
          <label className="block text-xs font-bold text-[#17211C]">
            Poin Keunggulan
          </label>

          {(serviceForm.points ?? []).map((point, index) => (
            <div
              key={index}
              className="flex items-center gap-2 p-2 rounded-lg bg-stone-50 border border-stone-200"
            >
              <span className="text-emerald-700 font-bold">✓</span>
              <span className="flex-1 text-xs text-stone-700">
                {point}
              </span>
              <button
                type="button"
                onClick={() => handleRemovePoint(index)}
                className="p-1 text-rose-500 hover:bg-rose-50 rounded"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}

          <div className="flex gap-2">
            <input
              value={newPoint}
              onChange={(event) => setNewPoint(event.target.value)}
              placeholder="Tambahkan poin keunggulan..."
              className="flex-1 p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs"
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  handleAddPoint();
                }
              }}
            />

            <button
              type="button"
              onClick={handleAddPoint}
              className="px-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold"
            >
              + Tambah
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <CmsInput
            label="Catatan Footer"
            value={serviceForm.footer_note}
            onChange={(event) =>
              setServiceForm((previous) => ({
                ...previous,
                footer_note: event.target.value,
              }))
            }
          />

          <CmsInput
            label="Urutan Tampilan"
            type="number"
            value={String(serviceForm.order_index ?? 0)}
            onChange={(event) =>
              setServiceForm((previous) => ({
                ...previous,
                order_index: Number(event.target.value),
              }))
            }
          />
        </div>

        <label className="flex items-center gap-2 text-xs text-stone-700">
          <input
            type="checkbox"
            checked={serviceForm.is_active ?? true}
            onChange={(event) =>
              setServiceForm((previous) => ({
                ...previous,
                is_active: event.target.checked,
              }))
            }
            className="w-4 h-4 accent-emerald-700"
          />
          Tampilkan layanan di website publik
        </label>

        <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
          {editingServiceId && (
            <button
              type="button"
              onClick={handleResetForm}
              className="px-4 py-2 rounded-xl border border-stone-300 text-xs font-bold"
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
              : editingServiceId
                ? "Perbarui Layanan"
                : "Tambah Layanan"}
          </button>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-4">
        <h2 className="text-base font-bold text-[#17211C]">
          Daftar Layanan ({services.length})
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sortedServices.map((service) => (
            <div
              key={service.id ?? service.code}
              className="p-4 rounded-2xl bg-stone-50 border border-stone-200 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-mono text-xs font-bold bg-white px-2 py-1 rounded border border-stone-300">
                    {service.code}
                  </span>
                  <span className="text-[10px] font-bold uppercase px-2 py-1 rounded-full bg-emerald-100 text-emerald-800">
                    {service.tag}
                  </span>
                </div>

                <h3 className="font-extrabold text-sm text-stone-900">
                  {service.title}
                </h3>

                <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                  {service.description}
                </p>

                <div className="space-y-1 mt-3 pt-2 border-t border-stone-200">
                  {(service.points ?? []).map((point, index) => (
                    <p
                      key={index}
                      className="text-[11px] text-stone-500 flex gap-2"
                    >
                      <span className="text-emerald-700">✓</span>
                      {point}
                    </p>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 mt-3 border-t border-stone-200">
                <span className="text-[10px] text-stone-400">
                  Urutan: {service.order_index}
                </span>

                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(service)}
                    className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-100"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    disabled={isDeleting === String(service.id ?? service.code)}
                    onClick={() =>
                      handleDelete(String(service.id ?? service.code))
                    }
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-100 disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {services.length === 0 && (
          <p className="text-center py-6 text-xs text-stone-500">
            Belum ada layanan.
          </p>
        )}
      </div>
    </CmsSectionLayout>
  );
}
