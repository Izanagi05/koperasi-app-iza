
import { useEffect, useState } from "react";
import { Edit3, HelpCircle, Plus, Trash2 } from "lucide-react";
import { useAppDispatch } from "@/store/hooks";
import {
  tambahFaqCms,
  ubahFaqCms,
  hapusFaqCms,
} from "@/store/slices/cmsSlice";
import { useNotice } from "@/hooks/useNotice";
import { useCmsAdminContent } from "@/hooks/useCmsAdminContent";
import CmsSectionLayout from "@/components/cms/CmsSectionLayout";
import { CmsInput, CmsTextarea } from "@/components/cms/CmsFormField";
import type { CmsFaqPayload } from "@/services/api/cmsApi";

const DEFAULT_FAQ: CmsFaqPayload = {
  question: "",
  answer: "",
  order_index: 1,
  is_active: true,
};

export default function AdminCmsFaqsPage() {
  const dispatch = useAppDispatch();

  const { kontenAdmin, memuatKontenAdmin, refreshCms } =
    useCmsAdminContent();

  const [notice, notify] = useNotice();
  const [faqForm, setFaqForm] = useState<CmsFaqPayload>(DEFAULT_FAQ);

  const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  const faqs = kontenAdmin?.faqs ?? [];

  useEffect(() => {
    if (!editingFaqId) {
      setFaqForm((previous) => ({
        ...previous,
        order_index: faqs.length + 1,
      }));
    }
  }, [faqs.length, editingFaqId]);

  const handleOpenAdd = () => {
    setEditingFaqId(null);
    setFaqForm({
      ...DEFAULT_FAQ,
      order_index: faqs.length + 1,
    });
  };

  const handleOpenEdit = (faq: CmsFaqPayload) => {
    setEditingFaqId(String(faq.id));
    setFaqForm({ ...faq });
  };

  const handleSave = async () => {
    if (!faqForm.question.trim() || !faqForm.answer.trim()) {
      notify("Pertanyaan dan jawaban wajib diisi.", "error");
      return;
    }

    if (isSaving) return;

    setIsSaving(true);

    try {
      const { id, ...payload } = faqForm;

      if (editingFaqId) {
        await dispatch(
          ubahFaqCms({
            id: editingFaqId,
            data: payload,
          }),
        ).unwrap();

        notify("FAQ berhasil diperbarui.");
      } else {
        await dispatch(tambahFaqCms(payload)).unwrap();
        notify("FAQ berhasil ditambahkan.");
      }

      handleOpenAdd();
      await refreshCms();
    } catch (error: unknown) {
      notify(
        error instanceof Error ? error.message : "Gagal menyimpan FAQ.",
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
      await dispatch(hapusFaqCms({ id })).unwrap();
      await refreshCms();

      if (editingFaqId === id) {
        handleOpenAdd();
      }

      notify("FAQ berhasil dihapus.");
    } catch (error: unknown) {
      notify(
        error instanceof Error ? error.message : "Gagal menghapus FAQ.",
        "error",
      );
    } finally {
      setIsDeleting(null);
    }
  };

  const sortedFaqs = [...faqs].sort(
    (a, b) => (a.order_index ?? 0) - (b.order_index ?? 0),
  );

  return (
    <CmsSectionLayout
      title="Pertanyaan yang Sering Diajukan"
      description="Kelola daftar pertanyaan dan jawaban yang ditampilkan pada halaman publik."
      notice={notice}
      isLoading={memuatKontenAdmin && !kontenAdmin}
      isSaving={false}
      showSave={false}
      onSave={handleSave}
    >
      <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-5">
        <div>
          <h2 className="text-base font-bold text-[#17211C] flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-stone-600" />
            {editingFaqId ? "Edit Pertanyaan" : "Tambah Pertanyaan"}
          </h2>
          <p className="text-xs text-[#526158] mt-0.5">
            FAQ disimpan sebagai JSON array pada section faqs.
          </p>
        </div>

        <CmsInput
          label="Pertanyaan"
          value={faqForm.question}
          onChange={(event) =>
            setFaqForm((previous) => ({
              ...previous,
              question: event.target.value,
            }))
          }
        />

        <CmsTextarea
          label="Jawaban"
          rows={4}
          value={faqForm.answer}
          onChange={(event) =>
            setFaqForm((previous) => ({
              ...previous,
              answer: event.target.value,
            }))
          }
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <CmsInput
            label="Urutan Tampilan"
            type="number"
            value={String(faqForm.order_index ?? 0)}
            onChange={(event) =>
              setFaqForm((previous) => ({
                ...previous,
                order_index: Number(event.target.value),
              }))
            }
          />

          <label className="flex items-center gap-2 pt-6 text-xs text-stone-700">
            <input
              type="checkbox"
              checked={faqForm.is_active ?? true}
              onChange={(event) =>
                setFaqForm((previous) => ({
                  ...previous,
                  is_active: event.target.checked,
                }))
              }
              className="w-4 h-4 accent-emerald-700"
            />
            Tampilkan di website publik
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
          {editingFaqId && (
            <button
              type="button"
              onClick={handleOpenAdd}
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
              : editingFaqId
                ? "Perbarui FAQ"
                : "Tambah FAQ"}
          </button>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-4">
        <h2 className="text-base font-bold text-[#17211C]">
          Daftar FAQ ({faqs.length})
        </h2>

        <div className="space-y-3">
          {sortedFaqs.map((faq, index) => (
            <div
              key={faq.id ?? index}
              className="p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-2"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-bold text-stone-800">
                  Pertanyaan #{index + 1}
                </span>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(faq)}
                    className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-100"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    disabled={isDeleting === String(faq.id)}
                    onClick={() => handleDelete(String(faq.id))}
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-100 disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <h3 className="text-xs font-bold text-stone-900">
                {faq.question}
              </h3>

              <p className="text-xs text-stone-600 leading-relaxed">
                {faq.answer}
              </p>

              <div className="flex items-center justify-between pt-2 border-t border-stone-200">
                <span className="text-[10px] text-stone-400">
                  Urutan: {faq.order_index}
                </span>

                <span
                  className={`text-[10px] font-bold px-2 py-1 rounded-full ${
                    faq.is_active
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-stone-200 text-stone-600"
                  }`}
                >
                  {faq.is_active ? "Aktif" : "Nonaktif"}
                </span>
              </div>
            </div>
          ))}
        </div>

        {faqs.length === 0 && (
          <p className="text-center py-6 text-xs text-stone-500">
            Belum ada pertanyaan.
          </p>
        )}
      </div>
    </CmsSectionLayout>
  );
}
