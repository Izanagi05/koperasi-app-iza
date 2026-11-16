import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

import {
  Field,
  FormError,
  TextArea,
  TextInput,
} from "@/components/common/Field";

import type { JenisSimpanan } from "@/services/api/simpananApi";

export interface JenisSimpananFormValues {
  kode: string;
  nama: string;
  deskripsi: string;
  nominal_standar: string;
  minimal_setoran: string;
  wajib_dibayar: boolean;
  bisa_ditarik: boolean;
  status_aktif: boolean;
}

interface JenisSimpananFormModalProps {
  isOpen: boolean;
  isEdit: boolean;
  form: JenisSimpananFormValues | null;
  processing: boolean;
  error: string;
  onChange: (
    field: keyof JenisSimpananFormValues,
    value: string | boolean,
  ) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function JenisSimpananFormModal({
  isOpen,
  isEdit,
  form,
  processing,
  error,
  onChange,
  onSubmit,
  onClose,
}: JenisSimpananFormModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        isEdit
          ? "Ubah Jenis Simpanan"
          : "Tambah Jenis Simpanan"
      }
      maxWidth="md"
    >
      {form && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Kode Simpanan">
              <TextInput
                value={form.kode}
                onChange={(event) =>
                  onChange("kode", event.target.value)
                }
                placeholder="Contoh: SIMP001"
              />
            </Field>

            <Field label="Nama Jenis Simpanan">
              <TextInput
                value={form.nama}
                onChange={(event) =>
                  onChange("nama", event.target.value)
                }
                placeholder="Contoh: Simpanan Pokok"
              />
            </Field>
          </div>

          <Field label="Deskripsi">
            <TextArea
              value={form.deskripsi}
              onChange={(event) =>
                onChange("deskripsi", event.target.value)
              }
              placeholder="Keterangan jenis simpanan..."
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Nominal Standar (Rp)">
              <input
                type="number"
                min="0"
                step="500"
                value={form.nominal_standar}
                onChange={(event) =>
                  onChange(
                    "nominal_standar",
                    event.target.value,
                  )
                }
                placeholder="Misal 50.000 (0 jika fleksibel)"
                className="w-full rounded-xl border border-[#DCE3DE] bg-white px-3 py-2 text-xs text-[#17211C] focus:outline-none focus:border-[#09A46E]"
              />
              <p className="text-[11px] text-[#7A857F] mt-1">
                Patokan nominal default (kelipatan 500 perak).
              </p>
            </Field>

            <Field label="Minimal Setoran (Rp)">
              <input
                type="number"
                min="0"
                step="500"
                value={form.minimal_setoran}
                onChange={(event) =>
                  onChange(
                    "minimal_setoran",
                    event.target.value,
                  )
                }
                placeholder="Minimal setoran (Rp)"
                className="w-full rounded-xl border border-[#DCE3DE] bg-white px-3 py-2 text-xs text-[#17211C] focus:outline-none focus:border-[#09A46E]"
              />
              <p className="text-[11px] text-[#7A857F] mt-1">
                Batas nominal minimum setiap kali melakukan setoran.
              </p>
            </Field>
          </div>

          <div className="space-y-3 rounded-xl border border-[#DCE3DE] p-3">
            <label className="flex items-start gap-2 font-medium text-[#17211C] cursor-pointer">
              <input
                type="checkbox"
                checked={form.wajib_dibayar}
                onChange={(event) =>
                  onChange(
                    "wajib_dibayar",
                    event.target.checked,
                  )
                }
                className="mt-0.5 accent-[#09A46E]"
              />

              <span>
                Wajib Dibayar

                <span className="block text-[11px] text-[#7A857F] font-normal mt-0.5">
                  Simpanan ini merupakan kewajiban pembayaran rutin anggota.
                </span>
              </span>
            </label>

            <label className="flex items-start gap-2 font-medium text-[#17211C] cursor-pointer">
              <input
                type="checkbox"
                checked={form.bisa_ditarik}
                onChange={(event) =>
                  onChange(
                    "bisa_ditarik",
                    event.target.checked,
                  )
                }
                className="mt-0.5 accent-[#09A46E]"
              />

              <span>
                Boleh Ditarik oleh Anggota

                <span className="block text-[11px] text-[#7A857F] font-normal mt-0.5">
                  Jika dicentang, anggota berhak mengajukan penarikan dari saldo simpanan ini (misal: Sukarela/THR).
                </span>
              </span>
            </label>

            <label className="flex items-start gap-2 font-medium text-[#17211C] cursor-pointer">
              <input
                type="checkbox"
                checked={form.status_aktif}
                onChange={(event) =>
                  onChange(
                    "status_aktif",
                    event.target.checked,
                  )
                }
                className="mt-0.5 accent-[#09A46E]"
              />

              <span>
                Aktif

                <span className="block text-[11px] text-[#7A857F] font-normal mt-0.5">
                  Jenis simpanan dapat digunakan dalam transaksi.
                </span>
              </span>
            </label>
          </div>

          <FormError message={error} />

          <div className="flex justify-end gap-2 pt-2 border-t border-[#F0F3EF]">
            <Button
              variant="secondary"
              size="sm"
              onClick={onClose}
              disabled={processing}
            >
              Batal
            </Button>

            <Button
              size="sm"
              onClick={onSubmit}
              disabled={processing}
              loading={processing}
              loadingText="Menyimpan..."
            >
              {isEdit ? "Simpan Perubahan" : "Tambah Jenis Simpanan"}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

// ============================================================
// DELETE MODAL
// ============================================================

interface DeleteJenisSimpananModalProps {
  isOpen: boolean;
  item: JenisSimpanan | null;
  processing: boolean;
  error: string;
  onConfirm: () => void;
  onClose: () => void;
}

export function DeleteJenisSimpananModal({
  isOpen,
  item,
  processing,
  error,
  onConfirm,
  onClose,
}: DeleteJenisSimpananModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Hapus Jenis Simpanan"
      maxWidth="md"
    >
      {item && (
        <div className="space-y-4">
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
            <p className="text-sm font-semibold text-rose-800">
              Apakah kamu yakin ingin menghapus jenis simpanan ini?
            </p>

            <div className="mt-3 space-y-1 text-xs text-rose-700">
              <p>
                Kode: <strong>{item.kode}</strong>
              </p>

              <p>
                Nama: <strong>{item.nama}</strong>
              </p>

              <p>
                Ketentuan:{" "}
                <strong>
                  {item.wajib_dibayar
                    ? "Wajib Dibayar"
                    : "Sukarela"}
                </strong>
              </p>
            </div>

            <p className="text-xs text-rose-700 mt-3">
              Data yang sudah digunakan dalam transaksi simpanan
              mungkin tidak dapat dihapus oleh server.
            </p>
          </div>

          <FormError message={error} />

          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={onClose}
              disabled={processing}
            >
              Batal
            </Button>

            <Button
              size="sm"
              variant="danger"
              onClick={onConfirm}
              disabled={processing}
              loading={processing}
              loadingText="Menghapus..."
            >
              Ya, Hapus
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}