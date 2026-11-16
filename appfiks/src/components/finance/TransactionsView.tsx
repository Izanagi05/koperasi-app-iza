import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PageHeader from "@/components/common/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { Button } from "@/components/ui/Button";
import { IconPlus } from "@/components/ui/Icons";
import { useNotice } from "@/hooks/useNotice";
import { rp } from "@/utils/format";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  createKeuanganTransaksi,
  verifyKeuanganTransaksi,
  postKeuanganTransaksi,
  cancelKeuanganTransaksi,
  fetchCashTransaksi,
  fetchKeuanganOverview,
  fetchKeuanganCategories,
  fetchCashBankAccounts,
} from "@/store/slices/keuanganSlice";
import TransaksiKeuanganTable from "@/components/keuangan/TransaksiKeuanganTable";
import CreateTransaksiKeuanganModal, {
  type CreateTransaksiKeuanganForm,
} from "@/components/keuangan/CreateTransaksiKeuanganModal";
import DetailTransaksiKeuanganModal from "@/components/keuangan/DetailTransaksiKeuanganModal";
import type { KeuanganTransaksi } from "@/types/cooperative-modules";

type Props = {
  direction?: "INCOME" | "EXPENSE";
  title?: string;
  description?: string;
  autoOpenCreate?: boolean;
  openDetailId?: string;
  returnTo?: string;
};

export default function TransactionsView({
  direction,
  title = "Transaksi Kas & Bank",
  description = "Daftar dan pencatatan transaksi kas/bank dari buku keuangan koperasi.",
  autoOpenCreate,
  openDetailId,
  returnTo,
}: Props) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { categories, cashBankAccounts, transactions } = useAppSelector(
    (state) => state.keuangan,
  );
  const currentUser = useAppSelector((state) => state.autentikasi.currentUser);

  const [notice, notify] = useNotice();
  const [createOpen, setCreateOpen] = useState(!!autoOpenCreate);
  const [selectedDetailId, setSelectedDetailId] = useState<string | null>(null);
  const [directionFilter, setDirectionFilter] = useState<
    "ALL" | "INCOME" | "EXPENSE" | "TRANSFER"
  >(direction ?? "ALL");
  const [statusTab, setStatusTab] = useState<"ALL" | KeuanganTransaksi["status"]>(
    "ALL",
  );

  const detailId = openDetailId ?? selectedDetailId;
  const detail = detailId
    ? transactions.find((t) => String(t.id) === String(detailId))
    : undefined;

  const leave = () => {
    if (returnTo) navigate(returnTo, { replace: true });
  };
  const closeCreate = () => {
    setCreateOpen(false);
    leave();
  };
  const closeDetail = () => {
    setSelectedDetailId(null);
    leave();
  };

  // Metrics
  const filteredTx = transactions.filter(
    (t) => !direction || t.direction === direction,
  );
  const posted = filteredTx.filter((t) => t.status === "POSTED");
  const totalIn = posted
    .filter((t) => t.direction === "INCOME")
    .reduce((s, t) => s + t.amount, 0);
  const totalOut = posted
    .filter((t) => t.direction === "EXPENSE")
    .reduce((s, t) => s + t.amount, 0);
  const pendingCount = filteredTx.filter((t) =>
    ["PENDING_VERIFICATION", "VERIFIED"].includes(t.status),
  ).length;

  const handleCreate = async (data: CreateTransaksiKeuanganForm) => {
    const res = await dispatch(
      createKeuanganTransaksi({
        date: data.date,
        direction: direction ?? data.direction,
        categoryId: data.categoryId,
        cashBankAccountId: data.cashBankAccountId,
        paymentMethod: data.paymentMethod,
        amount: data.amount,
        description: data.description,
        recordedBy: String(currentUser?.id || 1),
      }),
    ).unwrap();
    notify(`Transaksi ${res.referenceNumber} berhasil dicatat.`);
    closeCreate();
  };

  const handleVerify = async (id: string) => {
    await dispatch(
      verifyKeuanganTransaksi({
        id,
        verifiedBy: String(currentUser?.id || 1),
      }),
    ).unwrap();
    notify("Transaksi berhasil diverifikasi.");
    closeDetail();
  };

  const handlePost = async (id: string) => {
    await dispatch(postKeuanganTransaksi(id)).unwrap();
    notify("Status transaksi berhasil diposting / dibukukan.");
    closeDetail();
  };

  const handleCancel = async (id: string) => {
    await dispatch(cancelKeuanganTransaksi(id)).unwrap();
    notify("Transaksi berhasil dibatalkan.");
    closeDetail();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        actions={
          <Button
            size="sm"
            onClick={() => setCreateOpen(true)}
            className="flex items-center gap-1.5"
          >
            <IconPlus size={16} />
            Catat Transaksi
          </Button>
        }
      />

      {notice}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {direction !== "EXPENSE" && (
          <StatCard label="Total Masuk (Dibukukan)" value={rp(totalIn)} />
        )}
        {direction !== "INCOME" && (
          <StatCard label="Total Keluar (Dibukukan)" value={rp(totalOut)} />
        )}
        <StatCard
          label="Menunggu Verifikasi"
          value={pendingCount}
          subValue="Perlu ditinjau / dibukukan"
        />
      </div>

      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-[#DCE3DE] shadow-xs">
        <TransaksiKeuanganTable
          transactions={filteredTx}
          categories={categories}
          cashBankAccounts={cashBankAccounts}
          directionFilter={directionFilter}
          statusTab={statusTab}
          onDirectionFilterChange={setDirectionFilter}
          onStatusTabChange={setStatusTab}
          onRowClick={(tx) => setSelectedDetailId(tx.id)}
          onRefresh={async () => {
            await Promise.all([
              dispatch(fetchCashTransaksi()),
              dispatch(fetchKeuanganOverview()),
              dispatch(fetchKeuanganCategories()),
              dispatch(fetchCashBankAccounts()),
            ]);
          }}
        />
      </div>

      <CreateTransaksiKeuanganModal
        isOpen={createOpen}
        fixedDirection={direction}
        categories={categories}
        cashBankAccounts={cashBankAccounts}
        transactions={transactions}
        onClose={closeCreate}
        onSubmit={handleCreate}
      />

      {detail && (
        <DetailTransaksiKeuanganModal
          transaction={detail}
          categoryName={(id) => categories.find((c) => c.id === id)?.name ?? id}
          accountDescription={(tx) =>
            tx.direction === "TRANSFER"
              ? `${cashBankAccounts.find((a) => a.id === tx.sourceCashBankAccountId)?.name ?? "Kas"} → ${cashBankAccounts.find((a) => a.id === tx.targetCashBankAccountId)?.name ?? "Bank"}`
              : cashBankAccounts.find((a) => a.id === tx.cashBankAccountId)?.name ?? "-"
          }
          currentUserId={String(currentUser?.id || 1)}
          canWrite={true}
          onClose={closeDetail}
          onVerify={() => handleVerify(detail.id)}
          onPost={() => handlePost(detail.id)}
          onCancel={() => handleCancel(detail.id)}
        />
      )}
    </div>
  );
}
