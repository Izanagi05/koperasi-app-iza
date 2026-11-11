import React, { useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { FormError } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import ModalKategoriTransaksiKeuangan, {
  type FormulirKategoriKeuangan,
} from "@/components/keuangan/ModalKategoriTransaksiKeuangan";
import KategoriKeuanganTable from "@/components/keuangan/KategoriKeuanganTable";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { saveKeuanganCategory, fetchKeuanganCategories } from "@/store/slices/keuanganSlice";

const blank = (): FormulirKategoriKeuangan => ({
  code: "",
  name: "",
  direction: "INCOME",
  reportGroup: "PENDAPATAN",
  requiresVerification: false,
  isActive: true,
});

export default function AdminKeuanganKategoriPage() {
  const dispatch = useAppDispatch();
  const { categories, error } = useAppSelector((state) => state.keuangan);

  const [notice, notify] = useNotice();
  const [form, setForm] = useState<FormulirKategoriKeuangan | null>(null);
  const [formError, setFormError] = useState("");

  const save = async () => {
    if (!form) return;
    setFormError("");
    try {
      const category = await dispatch(saveKeuanganCategory(form)).unwrap();
      notify(`Kategori ${category.name} berhasil disimpan.`);
      setForm(null);
      dispatch(fetchKeuanganCategories());
    } catch (err: any) {
      setFormError(err.message || "Gagal menyimpan kategori.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kategori Transaksi Keuangan"
        description="Kelola arah transaksi dan pemetaan pengelompokan laporan keuangan (Neraca & PHU)."
      />

      {notice}
      <FormError message={error ?? ""} />

      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#DCE3DE] shadow-xs">
        <KategoriKeuanganTable
          categories={categories}
          canEdit={true}
          onAddCategory={() => {
            setFormError("");
            setForm(blank());
          }}
          onEditCategory={(c) => {
            setFormError("");
            setForm({ ...c });
          }}
        />
      </div>

      <ModalKategoriTransaksiKeuangan
        value={form}
        error={formError}
        onChange={setForm}
        onClose={() => setForm(null)}
        onSave={() => void save()}
      />
    </div>
  );
}
