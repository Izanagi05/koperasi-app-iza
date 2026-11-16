import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { ROUTES } from "@/config/routes";
import { useModules } from "@/context/ModulesContext";

import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { StatCard } from "@/components/ui/StatCard";
import { IconPlus } from "@/components/ui/Icons";

import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import DocLinesEditor, {
  emptyLine,
} from "@/components/stock/DocLinesEditor";
import { Field, FormError, TextInput } from "@/components/common/Field";

import { useNotice } from "@/hooks/useNotice";
import { fmtDate, rp, todayStr } from "@/utils/format";

import type {
  MerchandiseItem,
  MerchandisePurchase,
} from "@/types/cooperative-modules";

import type { DocLineDraft } from "@/services/ops/stockOps";

import { useAppDispatch, useAppSelector } from "@/store/hooks";

import {
  createPersediaanPurchase,
  fetchPersediaanItems,
  fetchPersediaanPurchases,
} from "@/store/slices/persediaanSlice";

import {
  normalizeCategory,
  normalizeItem,
  normalizePurchase,
  toArray,
} from "@/services/ops/persediaanOps";

import type { PersediaanDocumentView } from "@/services/ops/persediaanOps";

interface Props {
  autoOpenCreate?: boolean;
  returnTo?: string;
}

interface PurchaseRow extends PersediaanDocumentView {
  invoiceNumber: string;
  lineCount: number | null;
}

export default function PurchasesView({
  autoOpenCreate,
  returnTo,
}: Props) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const { can } = useModules();
  const canWrite = can("stock.manage");

  const persediaan = useAppSelector((state) => state.persediaan);

  const [notice, notify] = useNotice();

  const [open, setOpen] = useState(
    Boolean(autoOpenCreate && canWrite),
  );

  const [error, setError] = useState("");

  const [date, setDate] = useState(todayStr());
  const [supplier, setSupplier] = useState("");
  const [invoice, setInvoice] = useState("");

  const [lines, setLines] = useState<DocLineDraft[]>([
    emptyLine(),
  ]);

  useEffect(() => {
    void dispatch(fetchPersediaanItems());
    void dispatch(fetchPersediaanPurchases());
  }, [dispatch]);

  const categories = useMemo(
    () => toArray(persediaan.categories).map(normalizeCategory),
    [persediaan.categories],
  );

  const items = useMemo(
    () =>
      toArray(persediaan.items).map((item) =>
        normalizeItem(item, categories),
      ),
    [persediaan.items, categories],
  );

  // Menyesuaikan data API dengan properti yang dipakai DocLinesEditor.
  const editorItems = useMemo(
    () =>
      items.map((item) => ({
        id: item.id,
        code: item.code,
        name: item.name,
        categoryId: item.categoryId,
        unit: item.unit,
        averageCost: item.averageCost,
        sellingPrice: item.sellingPrice,
        currentStock: item.currentStock,
        minimumStock: item.minimumStock ?? 0,
        isActive: item.isActive,
      })) as unknown as MerchandiseItem[],
    [items],
  );

  const rows = useMemo<PurchaseRow[]>(
    () =>
      toArray(persediaan.purchases)
        .map((raw) => {
          const record = raw as unknown as Record<string, unknown>;
          const purchase = normalizePurchase(raw);

          const rawLines =
            record.lines ?? record.detail_pembelian;

          return {
            ...purchase,
            invoiceNumber: String(
              record.invoiceNumber ??
                record.invoice_number ??
                record.nomor_faktur ??
                "",
            ),
            lineCount: Array.isArray(rawLines)
              ? rawLines.length
              : null,
          };
        })
        .sort((a, b) => b.date.localeCompare(a.date)),
    [persediaan.purchases],
  );

  const close = () => {
    setOpen(false);
    setError("");

    if (returnTo) {
      navigate(returnTo, { replace: true });
    }
  };

  const openCreate = () => {
    setError("");
    setOpen(true);
  };

  const goDetail = (purchase: PurchaseRow) => {
    navigate(
      ROUTES.admin.persediaan.pembelian.detail.replace(
        ":id",
        purchase.id,
      ),
    );
  };

  const columns: Column<PurchaseRow>[] = [
    {
      key: "number",
      header: "No. Dokumen",
      render: (purchase) => (
        <span className="font-mono font-semibold text-[#09A46E]">
          {purchase.number}
        </span>
      ),
    },
    {
      key: "date",
      header: "Tanggal",
      render: (purchase) => fmtDate(purchase.date),
    },
    {
      key: "supplier",
      header: "Pemasok",
      render: (purchase) => (
        <div>
          <div className="font-medium text-[#17211C]">
            {purchase.supplier || "-"}
          </div>

          {purchase.invoiceNumber && (
            <div className="text-[10px] text-[#7A857F]">
              Faktur: {purchase.invoiceNumber}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "lines",
      header: "Jumlah Barang",
      align: "right",
      render: (purchase) => purchase.lineCount ?? "-",
    },
    {
      key: "total",
      header: "Total Pembelian",
      align: "right",
      render: (purchase) => (
        <span className="tabular-nums font-bold">
          {rp(purchase.total)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (purchase) => (
        <StatusBadge
          status={purchase.status as MerchandisePurchase["status"]}
        />
      ),
    },
  ];

  const save = async () => {
    const purchaseLines = lines
      .filter(
        (line) =>
          line.itemId &&
          Number(line.quantity) > 0 &&
          Number(line.unitPrice) > 0,
      )
      .map((line) => ({
        ...line,
        subtotal: Math.round(
          Number(line.quantity) * Number(line.unitPrice),
        ),
      }));

    if (!supplier.trim()) {
      setError("Nama pemasok wajib diisi.");
      return;
    }

    if (purchaseLines.length === 0) {
      setError(
        "Tambahkan minimal satu barang dengan jumlah dan harga yang valid.",
      );
      return;
    }

    setError("");

    try {
      const purchase = await dispatch(
        createPersediaanPurchase({
          date,
          supplierName: supplier.trim(),
          invoiceNumber: invoice.trim() || undefined,
          lines: purchaseLines,
          total: purchaseLines.reduce(
            (sum, line) => sum + line.subtotal,
            0,
          ),
        }),
      ).unwrap();

      notify(
        `Pembelian ${purchase.number} berhasil disimpan sebagai draft. Buka detail untuk menerima barang dan memposting pembelian.`,
      );

      setSupplier("");
      setInvoice("");
      setDate(todayStr());
      setLines([emptyLine()]);

      await dispatch(fetchPersediaanPurchases());

      close();
    } catch (caught) {
      setError(
        typeof caught === "string"
          ? caught
          : "Gagal menyimpan pembelian barang.",
      );
    }
  };

  const total = rows
    .filter(
      (purchase) =>
        !["cancelled", "dibatalkan"].includes(purchase.status),
    )
    .reduce((sum, purchase) => sum + purchase.total, 0);

  const pending = rows.filter((purchase) =>
    ["draft", "draf", "received", "diterima"].includes(
      purchase.status,
    ),
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pembelian Barang"
        description="Catat pembelian dan penerimaan barang dari pemasok. Stok dan HPP diperbarui melalui proses penerimaan, sedangkan kas dan jurnal diperbarui saat posting."
        actions={
          canWrite && (
            <Button
              size="sm"
              onClick={openCreate}
              className="flex items-center gap-1.5"
            >
              <IconPlus size={16} />
              Pembelian Baru
            </Button>
          )
        }
      />

      {notice}

      {error && !open && (
        <FormError message={error} />
      )}

      {persediaan.error && (
        <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {persediaan.error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Pembelian"
          value={rp(total)}
        />

        <StatCard
          label="Dokumen Pembelian"
          value={rows.length}
        />

        <StatCard
          label="Belum Diposting"
          value={pending}
        />
      </div>

      <Card>
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(purchase) => purchase.id}
          searchText={(purchase) =>
            `${purchase.number} ${purchase.supplier ?? ""} ${purchase.invoiceNumber}`
          }
          onRefresh={async () => {
            await Promise.all([
              dispatch(fetchPersediaanPurchases()),
              dispatch(fetchPersediaanItems()),
            ]);
          }}
          loading={persediaan.loadingPurchases}
          onRowClick={goDetail}
        />
      </Card>

      <Modal
        isOpen={open}
        onClose={close}
        title="Pembelian Barang Baru"
        maxWidth="xl"
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="Tanggal Pembelian">
              <TextInput
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </Field>

            <Field label="Nama Pemasok">
              <TextInput
                value={supplier}
                onChange={(event) =>
                  setSupplier(event.target.value)
                }
                placeholder="Nama supplier"
              />
            </Field>

            <Field label="Nomor Faktur">
              <TextInput
                value={invoice}
                onChange={(event) =>
                  setInvoice(event.target.value)
                }
                placeholder="Nomor faktur (opsional)"
              />
            </Field>
          </div>

          <DocLinesEditor
            items={editorItems}
            lines={lines}
            onChange={setLines}
            mode="purchase"
          />

          <FormError message={error} />

          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={close}
              disabled={persediaan.loadingCreatePurchase}
            >
              Batal
            </Button>

            <Button
              size="sm"
              onClick={save}
              disabled={
                persediaan.loadingCreatePurchase ||
                !canWrite
              }
            >
              {persediaan.loadingCreatePurchase
                ? "Menyimpan..."
                : "Simpan Draft"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}