import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import {
  Field,
  FormError,
  TextInput,
} from "@/components/common/Field";

import type { JenisPinjaman } from "@/services/api/pinjamanApi";

export interface JenisPinjamanFormValues {
  nama: string;
  minimal_pinjaman: string;
  maksimal_pinjaman: string;
  biaya_administrasi: string;
  periode_biaya_bulan: string;
  minimal_tenor: string;
  maksimal_tenor: string;
  persentase_jasa: string;
  denda_keterlambatan: string;
  status: string;
}

interface JenisPinjamanFormModalProps {
  isOpen: boolean;
  isEdit: boolean;
  form: JenisPinjamanFormValues | null;
  processing: boolean;
  error: string;
  onChange: (
    field: keyof JenisPinjamanFormValues,
    value: string,
  ) => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function JenisPinjamanFormModal({
  isOpen,
  isEdit,
  form,
  processing,
  error,
  onChange,
  onSubmit,
  onClose,
}: JenisPinjamanFormModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        isEdit
          ? "Ubah Jenis Pinjaman"
          : "Tambah Jenis Pinjaman"
      }
      maxWidth="md"
    >
      {form && (
        <div className="space-y-4 text-xs">
          <Field label="Nama Jenis Pinjaman">
            <TextInput
              value={form.nama}
              onChange={(event) =>
                onChange("nama", event.target.value)
              }
              placeholder="Contoh: Pinjaman Reguler"
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Minimal Pinjaman">
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.minimal_pinjaman}
                onChange={(event) =>
                  onChange(
                    "minimal_pinjaman",
                    event.target.value,
                  )
                }
                placeholder="1000000"
                className="w-full rounded-xl border border-[#DCE3DE] bg-white px-3 py-2 text-xs text-[#17211C] focus:outline-none focus:border-[#09A46E]"
              />
            </Field>

            <Field label="Maksimal Pinjaman">
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.maksimal_pinjaman}
                onChange={(event) =>
                  onChange(
                    "maksimal_pinjaman",
                    event.target.value,
                  )
                }
                placeholder="10000000"
                className="w-full rounded-xl border border-[#DCE3DE] bg-white px-3 py-2 text-xs text-[#17211C] focus:outline-none focus:border-[#09A46E]"
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Biaya Administrasi">
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.biaya_administrasi}
                onChange={(event) =>
                  onChange(
                    "biaya_administrasi",
                    event.target.value,
                  )
                }
                placeholder="30000"
                className="w-full rounded-xl border border-[#DCE3DE] bg-white px-3 py-2 text-xs text-[#17211C] focus:outline-none focus:border-[#09A46E]"
              />
            </Field>

            <Field label="Periode Biaya (Bulan)">
              <input
                type="number"
                min="1"
                max="65535"
                step="1"
                value={form.periode_biaya_bulan}
                onChange={(event) =>
                  onChange(
                    "periode_biaya_bulan",
                    event.target.value,
                  )
                }
                placeholder="1"
                className="w-full rounded-xl border border-[#DCE3DE] bg-white px-3 py-2 text-xs text-[#17211C] focus:outline-none focus:border-[#09A46E]"
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Minimal Tenor (Bulan)">
              <input
                type="number"
                min="1"
                max="360"
                step="1"
                value={form.minimal_tenor}
                onChange={(event) =>
                  onChange(
                    "minimal_tenor",
                    event.target.value,
                  )
                }
                placeholder="1"
                className="w-full rounded-xl border border-[#DCE3DE] bg-white px-3 py-2 text-xs text-[#17211C] focus:outline-none focus:border-[#09A46E]"
              />
            </Field>

            <Field label="Maksimal Tenor (Bulan)">
              <input
                type="number"
                min="1"
                max="360"
                step="1"
                value={form.maksimal_tenor}
                onChange={(event) =>
                  onChange(
                    "maksimal_tenor",
                    event.target.value,
                  )
                }
                placeholder="12"
                className="w-full rounded-xl border border-[#DCE3DE] bg-white px-3 py-2 text-xs text-[#17211C] focus:outline-none focus:border-[#09A46E]"
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Jasa Pinjaman (% per Bulan)">
              <input
                type="number"
                min="0"
                max="100"
                step="0.05"
                value={form.persentase_jasa}
                onChange={(event) =>
                  onChange(
                    "persentase_jasa",
                    event.target.value,
                  )
                }
                placeholder="1.00"
                className="w-full rounded-xl border border-[#DCE3DE] bg-white px-3 py-2 text-xs text-[#17211C] focus:outline-none focus:border-[#09A46E]"
              />
            </Field>

            <Field label="Denda Keterlambatan (Rp)">
              <input
                type="number"
                min="0"
                step="500"
                value={form.denda_keterlambatan}
                onChange={(event) =>
                  onChange(
                    "denda_keterlambatan",
                    event.target.value,
                  )
                }
                placeholder="0"
                className="w-full rounded-xl border border-[#DCE3DE] bg-white px-3 py-2 text-xs text-[#17211C] focus:outline-none focus:border-[#09A46E]"
              />
            </Field>
          </div>

          <Field label="Status Jenis Pinjaman">
            <select
              value={form.status}
              onChange={(event) =>
                onChange("status", event.target.value)
              }
              className="w-full rounded-xl border border-[#DCE3DE] bg-white px-3 py-2 text-xs text-[#17211C] focus:outline-none focus:border-[#09A46E]"
            >
              <option value="aktif">Aktif</option>
              <option value="nonaktif">Nonaktif</option>
            </select>
          </Field>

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
            >
              {processing
                ? "Menyimpan..."
                : isEdit
                  ? "Simpan Perubahan"
                  : "Tambah Jenis Pinjaman"}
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

interface DeleteJenisPinjamanModalProps {
  isOpen: boolean;
  item: JenisPinjaman | null;
  processing: boolean;
  error: string;
  onConfirm: () => void;
  onClose: () => void;
}

export function DeleteJenisPinjamanModal({
  isOpen,
  item,
  processing,
  error,
  onConfirm,
  onClose,
}: DeleteJenisPinjamanModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Hapus Jenis Pinjaman"
      maxWidth="md"
    >
      {item && (
        <div className="space-y-4">
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
            <p className="text-sm font-semibold text-rose-800">
              Apakah kamu yakin ingin menghapus jenis pinjaman ini?
            </p>

            <p className="text-xs text-rose-700 mt-2">
              Jenis pinjaman:
              <strong className="block mt-1">
                {item.nama}
              </strong>
            </p>

            <p className="text-xs text-rose-700 mt-2">
              Tindakan ini tidak dapat dibatalkan.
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
              onClick={onConfirm}
              disabled={processing}
              className="bg-rose-600 hover:bg-rose-700 text-white"
            >
              {processing ? "Menghapus..." : "Ya, Hapus"}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}