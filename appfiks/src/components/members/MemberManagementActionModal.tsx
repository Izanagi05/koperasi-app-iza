import { useEffect, useMemo, useRef, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  createAnggota,
  tambahAnggotaLama,
} from "@/store/slices/anggotaSlice";
import { fetchSimpananTypes } from "@/store/slices/referensiSlice";
import type { SimpananTypeMaster } from "@/types/cooperative-extra";
import {
  type CreateAnggotaDto,
  type TambahAnggotaLamaDto,
} from "@/services/api/anggotaApi";
import type {
  AccountForm,
  MemberForm,
} from "./MemberProfileFields";
import NewMemberForm, {
  type NewMemberFormValues,
} from "./NewMemberForm";
import LegacyMemberForm, {
  EMPTY_SAVINGS_INPUT,
  type LegacyMemberFormValues,
  type SavingsInput,
  type SavingsTypeOption,
} from "./LegacyMemberForm";
import MemberCsvImportTab, {
  type ParsedMemberRow,
} from "./MemberCsvImportTab";
import {
  AlertCircle,
  FileSpreadsheet,
  UserCheck,
  UserPlus,
} from "lucide-react";

type MemberActionTab = "baru" | "manual" | "csv";

interface MemberManagementActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingNik?: string[];
  onImportLegacyMembers?: (
    rows: ParsedMemberRow[],
    options: {
      syncToCashBalance: boolean;
      defaultCashSource: "BANK" | "KAS_TUNAI";
    },
  ) => Promise<boolean | void>;
}

const getToday = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const EMPTY_FORM: MemberForm = {
  nama_lengkap: "",
  nik: "",
  tempat_lahir: "",
  tanggal_lahir: "",
  jenis_kelamin: "",
  alamat: "",
  nomor_telepon: "",
  email: "",
  pekerjaan: "",
  nama_perusahaan: "",
  jabatan: "",
  alamat_pekerjaan: "",
};

const EMPTY_NEW_FORM: NewMemberFormValues = {
  ...EMPTY_FORM,
  nomor_anggota: "",
};

const EMPTY_LEGACY_FORM: LegacyMemberFormValues = {
  ...EMPTY_FORM,
  nomor_anggota: "",
  tanggal_bergabung: getToday(),
};

const EMPTY_ACCOUNT: AccountForm = {
  nama: "",
  email: "",
  password: "",
};

const getSavingsTypeName = (type: SimpananTypeMaster) => {
  const item = type as SimpananTypeMaster &
    Record<string, unknown>;

  return String(
    item.nama_jenis_simpanan ??
      item.nama_jenis ??
      item.nama_simpanan ??
      item.nama ??
      item.name ??
      `Jenis Simpanan ${type.id}`,
  );
};

export default function MemberManagementActionModal({
  isOpen,
  onClose,
  existingNik = [],
  onImportLegacyMembers,
}: MemberManagementActionModalProps) {
  const dispatch = useAppDispatch();

  const savingsTypes = useAppSelector(
    (state) => state.referensi.savingsTypes,
  );

  const loadingCreate = useAppSelector(
    (state) => state.anggota.loadingCreate,
  );

  const loadingCreateLegacy = useAppSelector(
    (state) => state.anggota.loadingCreateLegacy,
  );

  const hasFetchedSavingsTypes = useRef(false);

  const [activeTab, setActiveTab] =
    useState<MemberActionTab>("baru");

  const [newForm, setNewForm] =
    useState<NewMemberFormValues>({
      ...EMPTY_NEW_FORM,
    });

  const [legacyForm, setLegacyForm] =
    useState<LegacyMemberFormValues>({
      ...EMPTY_LEGACY_FORM,
    });

  const [newAccount, setNewAccount] =
    useState<AccountForm>({
      ...EMPTY_ACCOUNT,
    });

  const [legacyAccount, setLegacyAccount] =
    useState<AccountForm>({
      ...EMPTY_ACCOUNT,
    });

  const [createLegacyAccount, setCreateLegacyAccount] =
    useState(false);

  const [savingsInputs, setSavingsInputs] = useState<
    Record<string, SavingsInput>
  >({});

  const [submitError, setSubmitError] = useState("");

  const savingsTypeRows = useMemo<SavingsTypeOption[]>(
    () =>
      savingsTypes.map((type, index) => {
        const item = type as SimpananTypeMaster &
          Record<string, unknown>;

        const id =
          item.id_jenis_simpanan ?? type.id;

        return {
          key: String(id),
          id: Number(id),
          name:
            getSavingsTypeName(type) ||
            `Jenis Simpanan ${index + 1}`,
        };
      }),
    [savingsTypes],
  );

  useEffect(() => {
    if (!isOpen) {
      hasFetchedSavingsTypes.current = false;
      return;
    }

    if (
      savingsTypes.length === 0 &&
      !hasFetchedSavingsTypes.current
    ) {
      hasFetchedSavingsTypes.current = true;
      void dispatch(fetchSimpananTypes());
    }
  }, [isOpen, savingsTypes.length, dispatch]);

  useEffect(() => {
    if (savingsTypeRows.length === 0) return;

    setSavingsInputs((previous) => {
      const next = { ...previous };

      savingsTypeRows.forEach((type) => {
        if (!next[type.key]) {
          next[type.key] = {
            ...EMPTY_SAVINGS_INPUT,
          };
        }
      });

      return next;
    });
  }, [savingsTypeRows]);

  const handleNewFormChange = (
    key: keyof NewMemberFormValues,
    value: string,
  ) => {
    setNewForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const handleLegacyFormChange = (
    key: keyof LegacyMemberFormValues,
    value: string,
  ) => {
    setLegacyForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const handleNewAccountChange = (
    key: keyof AccountForm,
    value: string,
  ) => {
    setNewAccount((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const handleLegacyAccountChange = (
    key: keyof AccountForm,
    value: string,
  ) => {
    setLegacyAccount((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const handleSavingsChange = (
    typeId: string,
    key: keyof SavingsInput,
    value: string,
  ) => {
    setSavingsInputs((previous) => ({
      ...previous,
      [typeId]: {
        ...(previous[typeId] ?? {
          ...EMPTY_SAVINGS_INPUT,
        }),
        [key]: value,
      },
    }));
  };

  const resetForms = () => {
    setNewForm({ ...EMPTY_NEW_FORM });
    setLegacyForm({
      ...EMPTY_LEGACY_FORM,
      tanggal_bergabung: getToday(),
    });
    setNewAccount({ ...EMPTY_ACCOUNT });
    setLegacyAccount({ ...EMPTY_ACCOUNT });
    setCreateLegacyAccount(false);
    setSavingsInputs({});
    setSubmitError("");
    setActiveTab("baru");
  };

  const handleClose = () => {
    resetForms();
    onClose();
  };

  const handleSubmitNew = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (!/^\d{16}$/.test(newForm.nik)) {
      setSubmitError("NIK harus terdiri dari 16 digit.");
      return;
    }

    if (newAccount.password.length < 8) {
      setSubmitError("Password minimal 8 karakter.");
      return;
    }

    const payload: CreateAnggotaDto = {
      nomor_anggota: newForm.nomor_anggota.trim() || undefined,
      nama_lengkap: newForm.nama_lengkap,
      nik: newForm.nik,
      tempat_lahir: newForm.tempat_lahir,
      tanggal_lahir: newForm.tanggal_lahir,
      jenis_kelamin: newForm.jenis_kelamin,
      alamat: newForm.alamat,
      nomor_telepon: newForm.nomor_telepon,
      email: newForm.email || null,
      pekerjaan: newForm.pekerjaan || null,
      nama_perusahaan: newForm.nama_perusahaan || null,
      jabatan: newForm.jabatan || null,
      alamat_pekerjaan: newForm.alamat_pekerjaan || null,

      nama:
        newAccount.nama.trim() ||
        newForm.nama_lengkap,
      email_pengguna: newAccount.email.trim(),
      password: newAccount.password,
    };

    try {
      setSubmitError("");

      await dispatch(createAnggota(payload)).unwrap();

      handleClose();
    } catch (error: unknown) {
      setSubmitError(
        typeof error === "string"
          ? error
          : error instanceof Error
            ? error.message
            : "Gagal menyimpan anggota baru.",
      );
    }
  };

  const handleSubmitLegacy = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    if (!/^\d{16}$/.test(legacyForm.nik)) {
      setSubmitError("NIK harus terdiri dari 16 digit.");
      return;
    }

    if (
      createLegacyAccount &&
      legacyAccount.password.length < 8
    ) {
      setSubmitError("Password akun minimal 8 karakter.");
      return;
    }

    const simpanan: TambahAnggotaLamaDto["simpanan"] = [];

    for (const type of savingsTypeRows) {
      const input = savingsInputs[type.key];

      if (!input || input.nominal.trim() === "") {
        continue;
      }

      const nominal = Number(input.nominal);

      if (!Number.isFinite(nominal) || nominal < 0.01) {
        setSubmitError(
          `Nominal ${type.name} harus lebih dari 0.`,
        );
        return;
      }

      if (!Number.isInteger(type.id) || type.id <= 0) {
        setSubmitError(
          `ID jenis simpanan ${type.name} tidak valid.`,
        );
        return;
      }

      if (!input.tanggal_pembayaran) {
        setSubmitError(
          `Tanggal pembayaran ${type.name} wajib diisi.`,
        );
        return;
      }

      const target =
        input.target_simpanan.trim() === ""
          ? null
          : Number(input.target_simpanan);

      if (
        target !== null &&
        (!Number.isFinite(target) || target < 0)
      ) {
        setSubmitError(
          `Target simpanan ${type.name} tidak valid.`,
        );
        return;
      }

      simpanan.push({
        id_jenis_simpanan: type.id,
        nominal,
        tanggal_pembayaran: input.tanggal_pembayaran,
        metode_pembayaran:
          input.metode_pembayaran || null,
        periode: input.periode || null,
        target_simpanan: target,
        catatan: input.catatan || null,
      });
    }

    if (simpanan.length === 0) {
      setSubmitError(
        "Masukkan nominal pada minimal satu jenis simpanan.",
      );
      return;
    }

    const payload: TambahAnggotaLamaDto = {
      nomor_anggota: legacyForm.nomor_anggota.trim() || undefined,
      nama_lengkap: legacyForm.nama_lengkap,
      nik: legacyForm.nik,
      tempat_lahir: legacyForm.tempat_lahir,
      tanggal_lahir: legacyForm.tanggal_lahir,
      jenis_kelamin: legacyForm.jenis_kelamin,
      alamat: legacyForm.alamat,
      nomor_telepon: legacyForm.nomor_telepon,
      email: legacyForm.email || null,
      pekerjaan: legacyForm.pekerjaan || null,
      nama_perusahaan:
        legacyForm.nama_perusahaan || null,
      jabatan: legacyForm.jabatan || null,
      alamat_pekerjaan:
        legacyForm.alamat_pekerjaan || null,
      diaktifkan_pada:
        legacyForm.tanggal_bergabung || null,
      simpanan,

      ...(createLegacyAccount
        ? {
            akun: {
              nama:
                legacyAccount.nama.trim() ||
                legacyForm.nama_lengkap,
              email: legacyAccount.email.trim(),
              password: legacyAccount.password,
            },
          }
        : {}),
    };

    try {
      setSubmitError("");

      await dispatch(
        tambahAnggotaLama(payload),
      ).unwrap();

      handleClose();
    } catch (error: unknown) {
      setSubmitError(
        typeof error === "string"
          ? error
          : error instanceof Error
            ? error.message
            : "Gagal menyimpan anggota lama.",
      );
    }
  };

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      maxWidth="2xl"
      title="Pencatatan & Migrasi Anggota"
      subtitle="Input anggota baru, migrasi anggota lama dari buku fisik, atau impor data massal melalui CSV."
    >
      <div className="space-y-4 text-xs">
        {/* Navigation Tabs */}
        <div className="bg-stone-50/80 p-1.5 rounded-2xl border border-stone-200/80 grid grid-cols-1 sm:grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => {
              setActiveTab("baru");
              setSubmitError("");
            }}
            className={`flex items-start gap-3 p-3 rounded-xl text-left transition-all cursor-pointer ${
              activeTab === "baru"
                ? "bg-white text-stone-900 shadow-sm border border-emerald-600/30 ring-1 ring-emerald-500/20"
                : "text-stone-600 hover:bg-stone-100/80 hover:text-stone-900"
            }`}
          >
            <div
              className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                activeTab === "baru"
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-stone-100 text-stone-500"
              }`}
            >
              <UserPlus size={16} />
            </div>
            <div>
              <div className="font-semibold text-xs leading-snug">
                Anggota Baru
              </div>
              <div className="text-[10px] text-stone-500 leading-tight mt-0.5">
                Pendaftaran baru sistem
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("manual");
              setSubmitError("");
            }}
            className={`flex items-start gap-3 p-3 rounded-xl text-left transition-all cursor-pointer ${
              activeTab === "manual"
                ? "bg-white text-stone-900 shadow-sm border border-emerald-600/30 ring-1 ring-emerald-500/20"
                : "text-stone-600 hover:bg-stone-100/80 hover:text-stone-900"
            }`}
          >
            <div
              className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                activeTab === "manual"
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-stone-100 text-stone-500"
              }`}
            >
              <UserCheck size={16} />
            </div>
            <div>
              <div className="font-semibold text-xs leading-snug">
                Input Anggota Lama
              </div>
              <div className="text-[10px] text-stone-500 leading-tight mt-0.5">
                Buku fisik & saldo awal
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("csv");
              setSubmitError("");
            }}
            className={`flex items-start gap-3 p-3 rounded-xl text-left transition-all cursor-pointer ${
              activeTab === "csv"
                ? "bg-white text-stone-900 shadow-sm border border-emerald-600/30 ring-1 ring-emerald-500/20"
                : "text-stone-600 hover:bg-stone-100/80 hover:text-stone-900"
            }`}
          >
            <div
              className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                activeTab === "csv"
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-stone-100 text-stone-500"
              }`}
            >
              <FileSpreadsheet size={16} />
            </div>
            <div>
              <div className="font-semibold text-xs leading-snug">
                Impor Massal (CSV)
              </div>
              <div className="text-[10px] text-stone-500 leading-tight mt-0.5">
                Unggah berkas spreadsheet
              </div>
            </div>
          </button>
        </div>

        {submitError && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-2.5 animate-in fade-in duration-200">
            <AlertCircle size={16} className="shrink-0 mt-0.5 text-rose-600" />
            <div className="flex-1">
              <span className="font-semibold text-[11px] block">
                Gagal Menyimpan Data
              </span>
              <span className="text-[11px] text-rose-700 leading-relaxed">
                {submitError}
              </span>
            </div>
          </div>
        )}

        {activeTab === "baru" && (
          <NewMemberForm
            form={newForm}
            account={newAccount}
            onFormChange={handleNewFormChange}
            onAccountChange={handleNewAccountChange}
            onSubmit={handleSubmitNew}
            onCancel={handleClose}
            loading={loadingCreate}
          />
        )}

        {activeTab === "manual" && (
          <LegacyMemberForm
            form={legacyForm}
            account={legacyAccount}
            createAccount={createLegacyAccount}
            savingsInputs={savingsInputs}
            savingsTypes={savingsTypeRows}
            loading={loadingCreateLegacy}
            loadingSavingsTypes={
              savingsTypes.length === 0
            }
            onFormChange={handleLegacyFormChange}
            onAccountChange={handleLegacyAccountChange}
            onCreateAccountChange={setCreateLegacyAccount}
            onSavingsChange={handleSavingsChange}
            onSubmit={handleSubmitLegacy}
            onCancel={handleClose}
          />
        )}

        {activeTab === "csv" && (
          <MemberCsvImportTab
            existingNik={existingNik}
            onImportLegacyMembers={onImportLegacyMembers}
            onDone={handleClose}
          />
        )}
      </div>
    </Modal>
  );
}