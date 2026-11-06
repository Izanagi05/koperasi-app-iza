import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Field, FormError, SelectInput, TextInput } from "@/components/common/Field";
import type { KeuanganCategory } from "@/types/cooperative-extra";

export type FormulirKategoriKeuangan = Omit<KeuanganCategory, "id"> & {
  id?: string;
};

export default function ModalKategoriTransaksiKeuangan({
  value,
  error,
  onChange,
  onClose,
  onSave,
}: {
  value: FormulirKategoriKeuangan | null;
  error: string;
  onChange: (value: FormulirKategoriKeuangan) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  return (
    <Modal
      isOpen={!!value}
      onClose={onClose}
      title={value?.id ? "Ubah Kategori" : "Tambah Kategori"}
      maxWidth="sm"
    >
      {value && (
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Kode">
              <TextInput
                value={value.code}
                onChange={(event) => onChange({ ...value, code: event.target.value })}
              />
            </Field>
            <Field label="Arah">
              <SelectInput
                value={value.direction}
                onChange={(event) =>
                  onChange({
                    ...value,
                    direction: event.target.value as KeuanganCategory["direction"],
                  })
                }
              >
                <option value="INCOME">Pemasukan</option>
                <option value="EXPENSE">Pengeluaran</option>
                <option value="TRANSFER">Mutasi</option>
              </SelectInput>
            </Field>
          </div>
          <Field label="Nama">
            <TextInput
              value={value.name}
              onChange={(event) => onChange({ ...value, name: event.target.value })}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Kelompok Laporan">
              <SelectInput
                value={value.reportGroup}
                onChange={(event) =>
                  onChange({ ...value, reportGroup: event.target.value })
                }
              >
                <option value="NERACA">Neraca</option>
                <option value="PENDAPATAN">Pendapatan</option>
                <option value="BEBAN">Beban</option>
              </SelectInput>
            </Field>
            <Field label="Pos Laporan">
              <TextInput
                value={value.reportPosition ?? ""}
                onChange={(event) =>
                  onChange({
                    ...value,
                    reportPosition: event.target.value || undefined,
                  })
                }
              />
            </Field>
          </div>
          <Field label="Deskripsi">
            <TextInput
              value={value.description ?? ""}
              onChange={(event) =>
                onChange({ ...value, description: event.target.value || undefined })
              }
            />
          </Field>
          <label className="flex items-center gap-2 font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={value.requiresVerification}
              onChange={(event) =>
                onChange({ ...value, requiresVerification: event.target.checked })
              }
            />
            Memerlukan verifikasi
          </label>
          <label className="flex items-center gap-2 font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={value.isActive}
              onChange={(event) =>
                onChange({ ...value, isActive: event.target.checked })
              }
            />
            Aktif
          </label>
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Batal
            </Button>
            <Button size="sm" onClick={onSave}>
              Simpan
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
