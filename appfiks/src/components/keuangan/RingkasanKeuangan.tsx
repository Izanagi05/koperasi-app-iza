import { useEffect, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { useNotice } from "@/hooks/useNotice";
import { useLoading } from "@/context/LoadingContext";
import { CashManagementSkeleton } from "@/components/ui/Skeleton";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchKeuanganOverview,
  fetchCashBankAccounts,
  fetchKeuanganCategories,
  fetchCashTransaksi,
  createKeuanganTransaksi,
  verifyKeuanganTransaksi,
  postKeuanganTransaksi,
  cancelKeuanganTransaksi,
  saveCashBankAccount,
  saveKeuanganCategory,
} from "@/store/slices/keuanganSlice";
import { RingkasanKpiCards } from "./RingkasanKpiCards";
import { AkunKasBankTable } from "./AkunKasBankTable";
import { TransaksiKeuanganTable } from "./TransaksiKeuanganTable";
import { PendapatanBebanSummaryTable } from "./PendapatanBebanSummaryTable";
import { KategoriKeuanganTable } from "./KategoriKeuanganTable";
import {
  CreateTransaksiKeuanganModal,
  type CreateTransaksiKeuanganForm,
} from "./CreateTransaksiKeuanganModal";
import DetailTransaksiKeuanganModal from "./DetailTransaksiKeuanganModal";
import ModalAkunKasBank, { type FormulirAkunKasBank } from "./ModalAkunKasBank";
import ModalKategoriTransaksiKeuangan, {
  type FormulirKategoriKeuangan,
} from "./ModalKategoriTransaksiKeuangan";
import type { KeuanganTransaksi } from "@/types/cooperative-modules";

type ActiveTab = "TRANSAKSI" | "AKUN" | "PHU" | "KATEGORI";

export default function RingkasanKeuangan() {
  const dispatch = useAppDispatch();
  const {
    overview,
    categories,
    cashBankAccounts,
    transactions,
    loadingOverview,
  } = useAppSelector((state) => state.keuangan);
  const currentUser = useAppSelector((state) => state.autentikasi.currentUser);
  const { withActionLoading } = useLoading();

  const [activeTab, setActiveTab] = useState<ActiveTab>("TRANSAKSI");
  const [directionFilter, setDirectionFilter] = useState<
    "ALL" | "INCOME" | "EXPENSE" | "TRANSFER"
  >("ALL");
  const [statusTab, setStatusTab] = useState<"ALL" | KeuanganTransaksi["status"]>(
    "ALL",
  );

  // Modal States
  const [isCreateTxModalOpen, setIsCreateTxModalOpen] = useState(false);
  const [isSubmittingTx, setIsSubmittingTx] = useState(false);
  const [selectedTxDetail, setSelectedTxDetail] = useState<KeuanganTransaksi | null>(
    null,
  );
  const [accountForm, setAccountForm] = useState<FormulirAkunKasBank | null>(null);
  const [accountFormError, setAccountFormError] = useState("");
  const [categoryForm, setCategoryForm] = useState<FormulirKategoriKeuangan | null>(
    null,
  );
  const [categoryFormError, setCategoryFormError] = useState("");

  const [notice, notify] = useNotice();

  const handleSyncOverview = () => {
    dispatch(fetchKeuanganOverview());
    dispatch(fetchCashBankAccounts());
    dispatch(fetchKeuanganCategories());
    dispatch(fetchCashTransaksi());
  };

  useEffect(() => {
    handleSyncOverview();
  }, [dispatch]);

  // Transaksi Handlers
  const handleCreateTransaction = async (data: CreateTransaksiKeuanganForm) => {
    setIsSubmittingTx(true);
    try {
      const res = await dispatch(
        createKeuanganTransaksi({
          date: data.date,
          direction: data.direction,
          categoryId: data.categoryId,
          cashBankAccountId: data.cashBankAccountId,
          paymentMethod: data.paymentMethod,
          amount: data.amount,
          description: data.description,
          recordedBy: String(currentUser?.id || 1),
        }),
      ).unwrap();
      notify(`Transaksi ${res.referenceNumber} berhasil dibukukan.`);
      handleSyncOverview();
    } finally {
      setIsSubmittingTx(false);
    }
  };

  const handleVerifyTx = async (txId: string) => {
    try {
      await withActionLoading(
        async () => {
          await dispatch(
            verifyKeuanganTransaksi({
              id: txId,
              verifiedBy: String(currentUser?.id || 1),
            }),
          ).unwrap();
          setSelectedTxDetail(null);
          handleSyncOverview();
          return true;
        },
        {
          title: "Memverifikasi Transaksi Kas",
          description: "Mencatat verifikasi arus kas dan memvalidasi rekening kas/bank...",
          icon: "verify",
          successMessage: "Transaksi kas berhasil diverifikasi!",
        }
      );
      notify("Transaksi berhasil diverifikasi.");
    } catch (err: any) {
      notify(err.message || "Gagal memverifikasi transaksi.", "error");
    }
  };

  const handlePostTx = async (txId: string) => {
    try {
      await withActionLoading(
        async () => {
          await dispatch(postKeuanganTransaksi(txId)).unwrap();
          setSelectedTxDetail(null);
          handleSyncOverview();
          return true;
        },
        {
          title: "Membukukan Transaksi Kas",
          description: "Membukukan mutasi kas ke jurnal dan saldo buku besar...",
          icon: "cash",
          successMessage: "Status transaksi berhasil diposting / dibukukan!",
        }
      );
      notify("Status transaksi berhasil diposting / dibukukan.");
    } catch (err: any) {
      notify(err.message || "Gagal membukukan transaksi.", "error");
    }
  };

  const handleCancelTx = async (txId: string) => {
    try {
      await withActionLoading(
        async () => {
          await dispatch(cancelKeuanganTransaksi(txId)).unwrap();
          setSelectedTxDetail(null);
          handleSyncOverview();
          return true;
        },
        {
          title: "Membatalkan Transaksi Kas",
          description: "Membatalkan status transaksi kas dan memulihkan saldo...",
          icon: "trash",
          successMessage: "Transaksi berhasil dibatalkan.",
        }
      );
      notify("Transaksi berhasil dibatalkan.");
    } catch (err: any) {
      notify(err.message || "Gagal membatalkan transaksi.", "error");
    }
  };

  // Akun Kas & Bank Handlers
  const handleSaveAccount = async () => {
    if (!accountForm) return;
    setAccountFormError("");
    try {
      const res = await dispatch(saveCashBankAccount(accountForm)).unwrap();
      notify(`Akun ${res.name} berhasil disimpan.`);
      setAccountForm(null);
      handleSyncOverview();
    } catch (err: any) {
      setAccountFormError(err.message || "Gagal menyimpan akun kas/bank.");
    }
  };

  // Kategori Keuangan Handlers
  const handleSaveCategory = async () => {
    if (!categoryForm) return;
    setCategoryFormError("");
    try {
      const res = await dispatch(saveKeuanganCategory(categoryForm)).unwrap();
      notify(`Kategori ${res.name} berhasil disimpan.`);
      setCategoryForm(null);
      handleSyncOverview();
    } catch (err: any) {
      setCategoryFormError(err.message || "Gagal menyimpan kategori.");
    }
  };

  if (loadingOverview && (!transactions || transactions.length === 0)) {
    return <CashManagementSkeleton />;
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header */}
      <PageHeader
        title="Ringkasan & Jurnal Keuangan"
        description="Pusat pengendalian arus kas, likuiditas bank, inventaris, dan neraca pembukuan koperasi."
      />

      {notice}

      {/* KPI Cards Terintegrasi */}
      <RingkasanKpiCards
        overview={overview}
        isLoading={loadingOverview}
        onRefresh={handleSyncOverview}
      />

      {/* Tab Navigasi Modul Keuangan */}
      <div className="bg-white p-2 rounded-2xl border border-[#DCE3DE] shadow-xs flex flex-wrap gap-2">
        {[
          { key: "TRANSAKSI", label: "Jurnal Transaksi Kas/Bank" },
          { key: "AKUN", label: "Rekening Kas & Bank" },
          { key: "PHU", label: "Pendapatan & Beban (PHU)" },
          { key: "KATEGORI", label: "Kategori Akuntansi" },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key as ActiveTab)}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer ${
              activeTab === t.key
                ? "bg-[#09A46E] text-white shadow-xs"
                : "text-[#526158] hover:bg-[#F2F6F3]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Konten Berdasarkan Tab yang Aktif */}
      {activeTab === "TRANSAKSI" && (
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#DCE3DE] shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#17211C]">
                Jurnal Mutasi Kas & Bank
              </h3>
              <p className="text-xs text-[#526158]">
                Seluruh arus dana masuk, keluar, dan mutasi antar rekening yang tercatat di sistem.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsCreateTxModalOpen(true)}
              className="px-4 py-2 bg-[#09A46E] hover:bg-[#095740] text-white font-semibold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              + Catat Transaksi Baru
            </button>
          </div>

          <TransaksiKeuanganTable
            transactions={transactions}
            categories={categories}
            cashBankAccounts={cashBankAccounts}
            directionFilter={directionFilter}
            statusTab={statusTab}
            onDirectionFilterChange={setDirectionFilter}
            onStatusTabChange={setStatusTab}
            onRowClick={(tx) => setSelectedTxDetail(tx)}
          />
        </div>
      )}

      {activeTab === "AKUN" && (
        <AkunKasBankTable
          accounts={cashBankAccounts}
          transactions={transactions}
          canEdit={true}
          onAddAccount={() =>
            setAccountForm({
              code: "",
              name: "",
              type: "CASH",
              openingBalance: 0,
              openingBalanceDate: new Date().toISOString().slice(0, 10),
              isActive: true,
            })
          }
          onEditAccount={(acc) => setAccountForm({ ...acc })}
        />
      )}

      {activeTab === "PHU" && (
        <PendapatanBebanSummaryTable
          transactions={transactions}
          categories={categories}
        />
      )}

      {activeTab === "KATEGORI" && (
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#DCE3DE] shadow-xs">
          <KategoriKeuanganTable
            categories={categories}
            canEdit={true}
            onAddCategory={() =>
              setCategoryForm({
                code: "",
                name: "",
                direction: "INCOME",
                reportGroup: "PENDAPATAN",
                requiresVerification: false,
                isActive: true,
              })
            }
            onEditCategory={(c) => setCategoryForm({ ...c })}
          />
        </div>
      )}

      {/* Modal Tambah Transaksi Keuangan */}
      <CreateTransaksiKeuanganModal
        isOpen={isCreateTxModalOpen}
        categories={categories}
        cashBankAccounts={cashBankAccounts}
        transactions={transactions}
        isSubmitting={isSubmittingTx}
        onClose={() => setIsCreateTxModalOpen(false)}
        onSubmit={handleCreateTransaction}
      />

      {/* Modal Detail Transaksi */}
      {selectedTxDetail && (
        <DetailTransaksiKeuanganModal
          transaction={selectedTxDetail}
          categoryName={(id) => categories.find((c) => c.id === id)?.name ?? id}
          accountDescription={(tx) =>
            tx.direction === "TRANSFER"
              ? `${cashBankAccounts.find((a) => a.id === tx.sourceCashBankAccountId)?.name ?? "Kas"} → ${cashBankAccounts.find((a) => a.id === tx.targetCashBankAccountId)?.name ?? "Bank"}`
              : cashBankAccounts.find((a) => a.id === tx.cashBankAccountId)?.name ?? "-"
          }
          currentUserId={String(currentUser?.id || 1)}
          canWrite={true}
          onClose={() => setSelectedTxDetail(null)}
          onVerify={() => handleVerifyTx(selectedTxDetail.id)}
          onPost={() => handlePostTx(selectedTxDetail.id)}
          onCancel={() => handleCancelTx(selectedTxDetail.id)}
        />
      )}

      {/* Modal Akun Kas & Bank */}
      <ModalAkunKasBank
        value={accountForm}
        error={accountFormError}
        onChange={(val) => setAccountForm(val)}
        onClose={() => setAccountForm(null)}
        onSave={handleSaveAccount}
      />

      {/* Modal Kategori Keuangan */}
      <ModalKategoriTransaksiKeuangan
        value={categoryForm}
        error={categoryFormError}
        onChange={(val) => setCategoryForm(val)}
        onClose={() => setCategoryForm(null)}
        onSave={handleSaveCategory}
      />
    </div>
  );
}
