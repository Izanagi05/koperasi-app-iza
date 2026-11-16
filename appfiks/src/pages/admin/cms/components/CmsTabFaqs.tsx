import React, { useState } from "react";
import { HelpCircle, Plus, Trash2, X } from "lucide-react";
import type { CmsFaqPayload } from "@/services/api/cmsApi";
import { cmsApi } from "@/services/api/cmsApi";
import { Button } from "@/components/ui/Button";

interface CmsTabFaqsProps {
  faqs: CmsFaqPayload[];
  onChange: (updated: CmsFaqPayload[]) => void;
  onRefresh: () => void;
  showToast: (msg: string, type?: "success" | "error" | "info") => void;
}

export const CmsTabFaqs: React.FC<CmsTabFaqsProps> = ({
  faqs,
  onChange,
  onRefresh,
  showToast,
}) => {
  const [newFaqQ, setNewFaqQ] = useState("");
  const [newFaqA, setNewFaqA] = useState("");
  const [showAddFaq, setShowAddFaq] = useState(false);

  const handleAddFaq = async () => {
    if (!newFaqQ.trim() || !newFaqA.trim()) {
      showToast("Pertanyaan dan jawaban wajib diisi", "error");
      return;
    }

    const newItem: CmsFaqPayload = {
      question: newFaqQ.trim(),
      answer: newFaqA.trim(),
      order_index: faqs.length + 1,
      is_active: true,
    };

    try {
      await cmsApi.tambahFaq(newItem);
      showToast("Pertanyaan baru berhasil ditambahkan!", "success");
      onRefresh();
    } catch (err) {
      console.warn("Add FAQ error:", err);
      onChange([...faqs, newItem]);
      showToast("Tersimpan di draft FAQ", "info");
    }

    setNewFaqQ("");
    setNewFaqA("");
    setShowAddFaq(false);
  };

  const handleDeleteFaq = async (id?: string, idx?: number) => {
    if (!window.confirm("Hapus tanya-jawab ini dari daftar FAQ?")) return;
    try {
      if (id && !id.startsWith("faq-temp-")) {
        await cmsApi.hapusFaq(id);
      }
      onChange(faqs.filter((f, i) => (id ? f.id !== id : i !== idx)));
      showToast("Tanya-jawab berhasil dihapus", "success");
      onRefresh();
    } catch (err) {
      console.warn("Delete FAQ error:", err);
      showToast("Gagal menghapus FAQ dari server", "error");
    }
  };

  return (
    <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DCE3DE] pb-4">
        <div>
          <h2 className="text-base font-bold text-[#17211C] flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-stone-600" />
            <span>Pertanyaan yang Sering Diajukan (FAQ)</span>
          </h2>
          <p className="text-xs text-[#526158] mt-0.5">
            Daftar tanya jawab umum untuk membantu calon anggota memahami koperasi.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddFaq(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold hover:bg-emerald-100 transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Tambah FAQ Baru</span>
        </button>
      </div>

      {showAddFaq && (
        <div className="p-4 rounded-2xl border-2 border-emerald-200 bg-emerald-50/40 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-emerald-700" />
              <span>Tulis Pertanyaan & Jawaban Baru</span>
            </h4>
            <button
              type="button"
              onClick={() => setShowAddFaq(false)}
              className="text-stone-400 hover:text-stone-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Pertanyaan:
            </label>
            <input
              type="text"
              value={newFaqQ}
              onChange={(e) => setNewFaqQ(e.target.value)}
              placeholder="Contoh: Bagaimana cara menjadi anggota koperasi?"
              className="w-full p-2 rounded-xl border border-stone-300 bg-white text-xs text-stone-900 focus:outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Jawaban:
            </label>
            <textarea
              rows={3}
              value={newFaqA}
              onChange={(e) => setNewFaqA(e.target.value)}
              placeholder="Contoh: Silakan mengisi formulir pendaftaran daring dan melakukan setoran simpanan pokok."
              className="w-full p-2 rounded-xl border border-stone-300 bg-white text-xs text-stone-900 focus:outline-none focus:border-emerald-600 resize-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button
              variant="outline"
              type="button"
              onClick={() => setShowAddFaq(false)}
              className="text-xs"
            >
              Batal
            </Button>
            <Button
              variant="primary"
              type="button"
              onClick={handleAddFaq}
              className="text-xs"
            >
              Tambahkan FAQ
            </Button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {faqs.map((faq, idx) => (
          <div
            key={faq.id || idx}
            className="p-4 rounded-xl border border-stone-200 bg-stone-50/50 flex items-start justify-between gap-4"
          >
            <div className="space-y-1.5 flex-1">
              <h4 className="text-xs font-bold text-stone-900 flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-[10px] shrink-0 font-bold mt-0.5">
                  Q
                </span>
                <span>{faq.question}</span>
              </h4>
              <p className="text-xs text-stone-600 pl-7 leading-relaxed">
                {faq.answer}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleDeleteFaq(faq.id, idx)}
              className="p-1.5 text-stone-400 hover:text-rose-600 transition-colors cursor-pointer shrink-0"
              title="Hapus FAQ"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
