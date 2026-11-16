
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
import DocLinesEditor, { emptyLine } from "@/components/stock/DocLinesEditor";
import { Field, FormError, SelectInput, TextInput } from "@/components/common/Field";

import { useNotice } from "@/hooks/useNotice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fmtDate, rp, todayStr } from "@/utils/format";

import type {
  MerchandiseItem,
  MerchandiseSale,
} from "@/types/cooperative-modules";

import type { DocLineDraft } from "@/services/ops/stockOps";

import {
  createPersediaanSale,
  fetchPersediaanItems,
  fetchPersediaanSales,
  fetchPersediaanCategories,
} from "@/store/slices/persediaanSlice";

import {
  toArray,
  normalizeCategory,
  normalizeItem,
} from "@/services/ops/persediaanOps";

interface Props {
  autoOpenCreate?: boolean;
  returnTo?: string;
}

interface MemberOption {
  id: string;
  fullName: string;
  memberNumber: string;
  status: string;
}

function recordOf(value: unknown): Record<string, unknown> {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}

function valueOf(
  row: Record<string, unknown>,
  ...keys: string[]
): unknown {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== null) {
      return row[key];
    }
  }

  return undefined;
}

function normalizeSale(value: unknown): MerchandiseSale {
  const row = recordOf(value);

  return {
    ...row,
    id: String(valueOf(row, "id", "id_penjualan_barang") ?? ""),
    number: String(valueOf(row, "number", "nomor_penjualan") ?? ""),
    date: String(valueOf(row, "date", "tanggal_penjualan") ?? ""),
    memberId:
      valueOf(row, "memberId", "id_anggota") == null
        ? undefined
        : String(valueOf(row, "memberId", "id_anggota")),
    buyerName: String(
      valueOf(row, "buyerName", "buyer_name", "nama_pembeli") ??
        "Pembeli Umum",
    ),
    total: Number(
      valueOf(row, "total", "total_penjualan") ?? 0,
    ),
    status: String(row.status ?? "DRAFT").toUpperCase(),
  } as MerchandiseSale;
}

function normalizeMember(value: unknown): MemberOption {
  const row = recordOf(value);

  return {
    id: String(valueOf(row, "id", "id_anggota") ?? ""),
    fullName: String(
      valueOf(row, "fullName", "nama_lengkap") ?? "",
    ),
    memberNumber: String(
      valueOf(row, "memberNumber", "nomor_anggota") ?? "",
    ),
    status: String(
      valueOf(row, "status", "status_keanggotaan") ?? "",
    ).toUpperCase(),
  };
}

export default function SalesView({
  autoOpenCreate,
  returnTo,
}: Props) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const { can } = useModules();
  const canWrite = can("stock.manage");

  const persediaan = useAppSelector((state) => state.persediaan);
  const rawMembers = useAppSelector((state) => state.anggota.allItems);

  const [notice, notify] = useNotice();

  const [open, setOpen] = useState(
    Boolean(autoOpenCreate && canWrite),
  );

  const [error, setError] = useState("");
  const [date, setDate] = useState(todayStr());
  const [anggotaId, setAnggotaId] = useState("");
  const [buyer, setBuyer] = useState("");
  const [lines, setLines] = useState<DocLineDraft[]>([emptyLine()]);

  // Mengambil data dari API melalui Redux.
  useEffect(() => {
    void dispatch(fetchPersediaanCategories());
    void dispatch(fetchPersediaanItems());
    void dispatch(fetchPersediaanSales());
  }, [dispatch]);

  // Pastikan respons pagination Laravel menjadi array.
  const categories = useMemo(
    () =>
      toArray(persediaan.categories).map(normalizeCategory),
    [persediaan.categories],
  );

  const daftarAnggota = useMemo(
    () =>
      toArray(rawMembers)
        .map(normalizeMember)
        .filter(
          (member) =>
            member.status === "ACTIVE" ||
            member.status === "AKTIF",
        ),
    [rawMembers],
  );

  const items = useMemo(
    () =>
      toArray(persediaan.items).map((item) =>
        normalizeItem(item, categories),
      ),
    [persediaan.items, categories],
  );

  // Menyesuaikan bentuk data dengan kebutuhan DocLinesEditor.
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

  // Normalisasi data penjualan dari respons backend.
  const rows = useMemo(
    () =>
      toArray(persediaan.sales)
        .map(normalizeSale)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [persediaan.sales],
  );

  const anggotaTotal = rows
    .filter(
      (sale) =>
        Boolean(sale.memberId) &&
        sale.status !== "CANCELLED",
    )
    .reduce((total, sale) => total + Number(sale.total), 0);

  const totalPenjualan = rows
    .filter((sale) => sale.status !== "CANCELLED")
    .reduce((total, sale) => total + Number(sale.total), 0);

  const belumDiposting = rows.filter((sale) =>
    ["DRAFT", "COMPLETED", "RECEIVED"].includes(
      String(sale.status).toUpperCase(),
    ),
  ).length;

  const close = () => {
    setOpen(false);
    setError("");

    if (returnTo) {
      navigate(returnTo, { replace: true });
    }
  };

  const goDetail = (sale: MerchandiseSale) => {
    navigate(
      ROUTES.admin.persediaan.penjualan.detail.replace(
        ":id",
        String(sale.id),
      ),
    );
  };

  const columns: Column<MerchandiseSale>[] = [
    {
      key: "number",
      header: "No. Dokumen",
      render: (sale) => (
        <span className="font-mono font-semibold text-[#09A46E]">
          {sale.number}
        </span>
      ),
    },
    {
      key: "date",
      header: "Tanggal",
      render: (sale) => fmtDate(sale.date),
    },
    {
      key: "buyer",
      header: "Pembeli",
      render: (sale) => (
        <div>
          <div className="font-medium text-[#17211C]">
            {sale.buyerName || "Pembeli Umum"}
          </div>

          {sale.memberId && (
            <div className="text-[10px] font-semibold text-emerald-700">
              Anggota (dasar SHU pembelian)
            </div>
          )}
        </div>
      ),
    },
    {
      key: "total",
      header: "Total",
      align: "right",
      render: (sale) => (
        <span className="tabular-nums font-bold">
          {rp(Number(sale.total))}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (sale) => (
        <StatusBadge status={sale.status} />
      ),
    },
  ];

  const save = async () => {
    const anggota = anggotaId
      ? daftarAnggota.find((item) => item.id === anggotaId)
      : undefined;

    const saleLines = lines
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

    if (anggotaId && !anggota) {
      setError(
        "Anggota pembeli tidak ditemukan atau belum dimuat.",
      );
      return;
    }

    if (!anggotaId && !buyer.trim()) {
      setError("Nama pembeli wajib diisi.");
      return;
    }

    if (saleLines.length === 0) {
      setError(
        "Tambahkan minimal satu barang dengan jumlah dan harga valid.",
      );
      return;
    }

    setError("");

    try {
      const sale = await dispatch(
        createPersediaanSale({
          date,
          memberId: anggotaId || undefined,
          buyerName: anggota?.fullName ?? buyer.trim(),
          lines: saleLines,
          total: saleLines.reduce(
            (sum, line) => sum + line.subtotal,
            0,
          ),
        }),
      ).unwrap();

      notify(
        `Penjualan ${sale.number} disimpan sebagai draf.`,
      );

      setDate(todayStr());
      setAnggotaId("");
      setBuyer("");
      setLines([emptyLine()]);

      await dispatch(fetchPersediaanSales()).unwrap();

      close();
    } catch (caught) {
      setError(
        typeof caught === "string"
          ? caught
          : "Gagal menyimpan penjualan.",
      );
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Penjualan Barang"
        description="Alur: draf → barang diserahkan → diposting (kas masuk, penjualan, HPP). Identitas anggota pembeli menjadi dasar SHU atas pembelian."
        actions={
          canWrite && (
            <Button
              size="sm"
              onClick={() => {
                setError("");
                setOpen(true);
              }}
              className="flex items-center gap-1.5"
            >
              <IconPlus size={16} />
              Penjualan Baru
            </Button>
          )
        }
      />

      {notice}

      {persediaan.error && (
        <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {persediaan.error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Penjualan"
          value={rp(totalPenjualan)}
        />

        <StatCard
          label="Penjualan ke Anggota"
          value={rp(anggotaTotal)}
        />

        <StatCard
          label="Belum Diposting"
          value={belumDiposting}
        />
      </div>

      <Card>
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(sale) => sale.id}
          searchText={(sale) =>
            `${sale.number} ${sale.buyerName} ${sale.memberId ?? ""}`
          }
          onRefresh={async () => {
            await Promise.all([
              dispatch(fetchPersediaanSales()),
              dispatch(fetchPersediaanItems()),
            ]);
          }}
          loading={persediaan.loadingSales}
          onRowClick={goDetail}
        />
      </Card>

      <Modal
        isOpen={open}
        onClose={close}
        title="Penjualan Baru"
        maxWidth="xl"
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="Tanggal">
              <TextInput
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </Field>

            <Field label="Anggota Pembeli (opsional)">
              <SelectInput
                value={anggotaId}
                onChange={(event) =>
                  setAnggotaId(event.target.value)
                }
              >
                <option value="">
                  Bukan anggota / umum
                </option>

                {daftarAnggota.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.fullName} ({member.memberNumber})
                  </option>
                ))}
              </SelectInput>
            </Field>

            <Field label="Nama Pembeli">
              <TextInput
                disabled={Boolean(anggotaId)}
                value={anggotaId ? "" : buyer}
                onChange={(event) =>
                  setBuyer(event.target.value)
                }
                placeholder={
                  anggotaId
                    ? "Nama diambil dari data anggota"
                    : "Pembeli umum"
                }
              />
            </Field>
          </div>

          <DocLinesEditor
            items={editorItems}
            lines={lines}
            onChange={setLines}
            mode="sale"
          />

          <FormError message={error} />

          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={close}
              disabled={persediaan.loadingCreateSale}
            >
              Batal
            </Button>

            <Button
              size="sm"
              onClick={save}
              disabled={
                persediaan.loadingCreateSale ||
                !canWrite
              }
            >
              {persediaan.loadingCreateSale
                ? "Menyimpan..."
                : "Simpan Draf"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
