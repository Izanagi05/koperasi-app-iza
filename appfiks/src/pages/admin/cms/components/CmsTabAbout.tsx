import React, { useState } from "react";
import { Building, Edit3, Plus, Trash2 } from "lucide-react";
import type { CmsAboutPayload, CmsMissionPayload } from "@/services/api/cmsApi";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { CmsImageUploader } from "./CmsImageUploader";

type AboutState = CmsAboutPayload & { missions: CmsMissionPayload[] };

interface CmsTabAboutProps {
  about: AboutState;
  onChange: (updated: AboutState) => void;
  showToast: (msg: string, type?: "success" | "error" | "info") => void;
}

export const CmsTabAbout: React.FC<CmsTabAboutProps> = ({
  about,
  onChange,
  showToast,
}) => {
  const [isMissionModalOpen, setIsMissionModalOpen] = useState(false);
  const [editingMissionIdx, setEditingMissionIdx] = useState<number | null>(
    null
  );
  const [missionForm, setMissionForm] = useState<CmsMissionPayload>({
    num_label: "01",
    title: "",
    description: "",
    tag: "Komitmen Koperasi",
  });

  const handleOpenAddMission = () => {
    setEditingMissionIdx(null);
    setMissionForm({
      num_label: String((about.missions?.length || 0) + 1).padStart(2, "0"),
      title: "",
      description: "",
      tag: "Komitmen Koperasi",
    });
    setIsMissionModalOpen(true);
  };

  const handleOpenEditMission = (m: CmsMissionPayload, idx: number) => {
    setEditingMissionIdx(idx);
    setMissionForm({ ...m });
    setIsMissionModalOpen(true);
  };

  const handleSaveMissionModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!missionForm.title.trim() || !missionForm.description.trim()) {
      showToast("Judul dan narasi misi wajib diisi", "error");
      return;
    }

    const current = about.missions || [];
    const updated =
      editingMissionIdx !== null
        ? current.map((item, i) =>
            i === editingMissionIdx ? { ...missionForm } : item
          )
        : [...current, { ...missionForm }];

    onChange({ ...about, missions: updated });
    setIsMissionModalOpen(false);
    showToast("Butir misi berhasil diperbarui di draft", "success");
  };

  const handleDeleteMission = (idx: number) => {
    if (!window.confirm("Hapus butir misi ini?")) return;
    const updated = (about.missions || []).filter((_, i) => i !== idx);
    onChange({ ...about, missions: updated });
    showToast("Butir misi dihapus dari draft", "info");
  };

  return (
    <>
      <div className="bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-6">
        <div>
          <h2 className="text-base font-bold text-[#17211C] flex items-center gap-2">
            <Building className="w-5 h-5 text-blue-700" />
            <span>Section Tentang: Narasi Profil, Legalitas & Misi</span>
          </h2>
          <p className="text-xs text-[#526158] mt-0.5">
            Kelola sejarah pendirian, nomor akta legalitas, teks visi, dan butir misi koperasi.
          </p>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#17211C] mb-1">
                Badge Kapsul
              </label>
              <input
                type="text"
                value={about.badge || ""}
                onChange={(e) => onChange({ ...about, badge: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#17211C] mb-1">
                Headline Judul Tentang
              </label>
              <input
                type="text"
                value={about.headline || ""}
                onChange={(e) =>
                  onChange({ ...about, headline: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-emerald-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#17211C] mb-1">
              Paragraf Narasi Sejarah & Profil Lengkap
            </label>
            <textarea
              rows={4}
              value={about.description || ""}
              onChange={(e) =>
                onChange({ ...about, description: e.target.value })
              }
              className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-emerald-600 resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#17211C] mb-1">
                Nomor & Tanggal Akta Legalitas Pendirian
              </label>
              <input
                type="text"
                value={about.legal_number || ""}
                onChange={(e) =>
                  onChange({ ...about, legal_number: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#17211C] mb-1">
                Lembaga Penerbit Izin / Kementerian
              </label>
              <input
                type="text"
                value={about.jurisdiction || ""}
                onChange={(e) =>
                  onChange({ ...about, jurisdiction: e.target.value })
                }
                className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-emerald-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#17211C] mb-1">
              Pernyataan Visi Koperasi
            </label>
            <textarea
              rows={2}
              value={about.vision || ""}
              onChange={(e) => onChange({ ...about, vision: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-[#DCE3DE] bg-[#F7F8F5] text-xs font-medium text-[#17211C] focus:outline-none focus:border-emerald-600 resize-none"
            />
          </div>

          <CmsImageUploader
            label="Foto Tim / Dokumentasi Musyawarah Pendirian *"
            value={about.image_url || ""}
            onChange={(val) => onChange({ ...about, image_url: val })}
            recommendation="Rekomendasi: Format lanskap 16:9 untuk preview profil koperasi yang profesional."
            previewAspect="wide"
          />

          {/* Daftar Butir Misi */}
          <div className="pt-4 border-t border-stone-200">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-stone-700">
                  Daftar Butir Misi Koperasi ({about.missions?.length || 0})
                </h3>
                <p className="text-[11px] text-stone-500">
                  Komitmen operasional dan tujuan nyata koperasi bagi anggota.
                </p>
              </div>
              <button
                type="button"
                onClick={handleOpenAddMission}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold hover:bg-emerald-100 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Misi</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(about.missions || []).map((m, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl border border-stone-200 bg-stone-50 flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-xs font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                        {m.num_label}
                      </span>
                      <span className="text-xs font-bold text-stone-900 line-clamp-1">
                        {m.title}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-600 line-clamp-2 leading-relaxed">
                      {m.description}
                    </p>
                    <span className="mt-2 inline-block text-[10px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                      {m.tag}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleOpenEditMission(m, idx)}
                      className="p-1 text-stone-500 hover:text-emerald-700 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteMission(idx)}
                      className="p-1 text-stone-500 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {isMissionModalOpen && (
        <Modal
          isOpen={isMissionModalOpen}
          onClose={() => setIsMissionModalOpen(false)}
          title={
            editingMissionIdx !== null ? "Edit Butir Misi" : "Tambah Misi Baru"
          }
        >
          <form onSubmit={handleSaveMissionModal} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Nomor Urut *
                </label>
                <input
                  type="text"
                  required
                  value={missionForm.num_label}
                  onChange={(e) =>
                    setMissionForm({ ...missionForm, num_label: e.target.value })
                  }
                  placeholder="01"
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Tag Misi
                </label>
                <input
                  type="text"
                  value={missionForm.tag}
                  onChange={(e) =>
                    setMissionForm({ ...missionForm, tag: e.target.value })
                  }
                  placeholder="Inklusi Finansial"
                  className="w-full h-10 px-3 rounded-xl border border-stone-300 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Judul Komitmen Misi *
              </label>
              <input
                type="text"
                required
                value={missionForm.title}
                onChange={(e) =>
                  setMissionForm({ ...missionForm, title: e.target.value })
                }
                placeholder="Perlindungan & Edukasi Finansial..."
                className="w-full h-10 px-3 rounded-xl border border-stone-300 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Narasi Penjelasan Misi *
              </label>
              <textarea
                rows={3}
                required
                value={missionForm.description}
                onChange={(e) =>
                  setMissionForm({
                    ...missionForm,
                    description: e.target.value,
                  })
                }
                placeholder="Deskripsi komitmen operasional koperasi..."
                className="w-full p-2.5 rounded-xl border border-stone-300 text-xs resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
              <Button
                variant="outline"
                type="button"
                onClick={() => setIsMissionModalOpen(false)}
              >
                Batal
              </Button>
              <Button variant="primary" type="submit">
                Simpan Misi
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
};
