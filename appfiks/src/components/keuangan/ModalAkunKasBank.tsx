import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Field, FormError, SelectInput, TextInput } from "@/components/common/Field";
import type { CashBankAccount } from "@/types/cooperative-modules";

export type FormulirAkunKasBank = Omit<CashBankAccount, "id"> & {
  id?: string;
};

export default function ModalAkunKasBank({
  value,
  error,
  saving = false,
  onChange,
  onClose,
  onSave,
}: {
  value: FormulirAkunKasBank | null;
  error: string;
  saving?: boolean;
  onChange: (value: FormulirAkunKasBank) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  return (
    <Modal
      isOpen={!!value}
      onClose={onClose}
      title={value?.id ? "Ubah Akun Kas/Bank" : "Tambah Akun Kas/Bank"}
      maxWidth="md"
    >
      {value && (
        <div className="space-y-3 text-xs">
          <Field label="Nama">
            <TextInput
              value={value.name}
              onChange={(event) => onChange({ ...value, name: event.target.value })}
            />
          </Field>
          <Field label="Kode">
            <TextInput
              value={value.code}
              onChange={(event) => onChange({ ...value, code: event.target.value })}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Jenis">
              <SelectInput
                value={value.type}
                onChange={(event) =>
                  onChange({
                    ...value,
                    type: event.target.value as "CASH" | "BANK",
                    accountNumber:
                      event.target.value === "BANK"
                        ? value.accountNumber
                        : undefined,
                  })
                }
              >
                <option value="CASH">Kas Tunai</option>
                <option value="BANK">Bank</option>
              </SelectInput>
            </Field>
            <Field label="Saldo Awal">
              <TextInput
                type="number"
                min="0"
                value={value.openingBalance}
                onChange={(event) =>
                  onChange({ ...value, openingBalance: Number(event.target.value) })
                }
              />
            </Field>
          </div>
          <Field label="Tanggal Saldo Awal">
            <TextInput
              type="date"
              value={value.openingBalanceDate ?? ""}
              onChange={(event) =>
                onChange({
                  ...value,
                  openingBalanceDate: event.target.value || undefined,
                })
              }
            />
          </Field>
          {value.type === "BANK" && (
            <Field label="No. Rekening">
              <TextInput
                value={value.accountNumber ?? ""}
                onChange={(event) =>
                  onChange({ ...value, accountNumber: event.target.value })
                }
              />
            </Field>
          )}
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
            <Button variant="secondary" size="sm" onClick={onClose} disabled={saving}>
              Batal
            </Button>
            <Button size="sm" onClick={onSave} loading={saving} loadingText="Menyimpan...">
              Simpan
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
