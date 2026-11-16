
import { useEffect, useMemo, useState } from "react";

import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import { SelectInput } from "@/components/common/Field";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchPersediaanItems,
  fetchPersediaanMovements,
} from "@/store/slices/persediaanSlice";

import { fmtDate, rp } from "@/utils/format";
import type {
  MerchandiseItem,
  PersediaanMovement,
} from "@/types/cooperative-modules";

const TYPE: Record<string, string> = {
  OPENING_STOCK: "Stok Awal",
  PURCHASE_IN: "Pembelian",
  SALE_OUT: "Penjualan",
  ADJUSTMENT: "Penyesuaian",
  RETURN_IN: "Retur Masuk",
  RETURN_OUT: "Retur Keluar",
};

function getArray(value: unknown): any[] {
  if (Array.isArray(value)) return value;

  if (value && typeof value === "object") {
    const data = (value as any).data;

    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.data)) return data.data;
  }

  return [];
}

function normalizeItem(value: any): MerchandiseItem {
  return {
    ...value,
    id: String(value.id ?? value.id_barang ?? ""),
    code: String(value.code ?? value.kode_barang ?? ""),
    name: String(value.name ?? value.nama_barang ?? ""),
    categoryId: String(
      value.categoryId ?? value.id_kategori_barang ?? "",
    ),
    unit: String(value.unit ?? value.satuan ?? ""),
    currentStock: Number(
      value.currentStock ?? value.stok_saat_ini ?? 0,
    ),
    sellingPrice: Number(
      value.sellingPrice ?? value.harga_jual_standar ?? 0,
    ),
    averageCost: Number(
      value.averageCost ?? value.harga_beli_rata_rata ?? 0,
    ),
    isActive: Boolean(value.isActive ?? value.aktif),
  } as MerchandiseItem;
}

function normalizeMovement(value: any): PersediaanMovement {
  return {
    ...value,
    id: String(
      value.id ??
        value.id_mutasi_stok ??
        value.id_pergerakan_stok ??
        "",
    ),
    itemId: String(
      value.itemId ?? value.id_barang ?? "",
    ),
    type: String(
      value.type ?? value.jenis_mutasi ?? value.tipe_mutasi ?? "",
    ),
    date: String(
      value.date ?? value.tanggal ?? value.tanggal_mutasi ?? "",
    ),
    quantityIn: Number(
      value.quantityIn ??
        value.jumlah_masuk ??
        value.kuantitas_masuk ??
        0,
    ),
    quantityOut: Number(
      value.quantityOut ??
        value.jumlah_keluar ??
        value.kuantitas_keluar ??
        0,
    ),
    unitCost: Number(
      value.unitCost ??
        value.harga_pokok_satuan ??
        value.hpp_satuan ??
        0,
    ),
    value: Number(
      value.value ?? value.nilai ?? value.total_nilai ?? 0,
    ),
    notes: value.notes ?? value.catatan ?? null,
    sourceModule:
      value.sourceModule ??
      value.modul_sumber ??
      value.sumber ??
      null,
  } as PersediaanMovement;
}

export default function AdminPersediaanMutasiPage() {
  const dispatch = useAppDispatch();

  const persediaan = useAppSelector(
    (state) => state.persediaan,
  );

  const [type, setType] = useState("ALL");
  const [itemId, setItemId] = useState("ALL");

  useEffect(() => {
    void dispatch(fetchPersediaanItems());
    void dispatch(fetchPersediaanMovements());
  }, [dispatch]);

  const items = useMemo(
    () =>
      getArray(persediaan.items).map(normalizeItem),
    [persediaan.items],
  );

  const movements = useMemo(
    () =>
      getArray(persediaan.movements).map(normalizeMovement),
    [persediaan.movements],
  );

  const itemMap = useMemo(
    () =>
      new Map(
        items.map((item) => [item.id, item]),
      ),
    [items],
  );

  const rows = useMemo(
    () =>
      movements
        .filter(
          (movement) =>
            (type === "ALL" || movement.type === type) &&
            (itemId === "ALL" || movement.itemId === itemId),
        )
        .sort((a, b) => b.date.localeCompare(a.date)),
    [movements, type, itemId],
  );

  const columns: Column<PersediaanMovement>[] = [
    {
      key: "date",
      header: "Tanggal",
      render: (movement) => fmtDate(movement.date),
    },
    {
      key: "item",
      header: "Barang",
      render: (movement) => {
        const item = itemMap.get(movement.itemId);

        return (
          <span>
            <span className="font-mono font-semibold text-[#09A46E]">
              {item?.code ?? "-"}
            </span>{" "}
            {item?.name ?? `Barang #${movement.itemId}`}
          </span>
        );
      },
    },
    {
      key: "type",
      header: "Jenis",
      render: (movement) =>
        TYPE[movement.type] ?? movement.type,
    },
    {
      key: "in",
      header: "Masuk",
      align: "right",
      render: (movement) =>
        movement.quantityIn ? (
          <span className="font-semibold tabular-nums text-emerald-700">
            {movement.quantityIn}
          </span>
        ) : (
          "-"
        ),
    },
    {
      key: "out",
      header: "Keluar",
      align: "right",
      render: (movement) =>
        movement.quantityOut ? (
          <span className="font-semibold tabular-nums text-rose-700">
            {movement.quantityOut}
          </span>
        ) : (
          "-"
        ),
    },
    {
      key: "cost",
      header: "HPP/Unit",
      align: "right",
      render: (movement) => rp(movement.unitCost),
    },
    {
      key: "value",
      header: "Nilai",
      align: "right",
      render: (movement) => (
        <span className="font-semibold tabular-nums">
          {rp(movement.value)}
        </span>
      ),
    },
    {
      key: "source",
      header: "Sumber",
      render: (movement) =>
        movement.notes ?? movement.sourceModule ?? "-",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mutasi Stok"
        description="Riwayat semua pergerakan stok. Data mutasi bersifat catatan dan tidak diubah manual; koreksi dilakukan melalui penyesuaian stok."
      />

      {persediaan.error && (
        <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {persediaan.error}
        </div>
      )}

      <Card
        actions={
          <div className="flex flex-wrap gap-2">
            <SelectInput
              value={itemId}
              onChange={(event) =>
                setItemId(event.target.value)
              }
              className="!w-auto !py-1.5 text-xs"
            >
              <option value="ALL">Semua barang</option>

              {items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.code} - {item.name}
                </option>
              ))}
            </SelectInput>

            <SelectInput
              value={type}
              onChange={(event) =>
                setType(event.target.value)
              }
              className="!w-auto !py-1.5 text-xs"
            >
              <option value="ALL">Semua jenis</option>

              {Object.entries(TYPE).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </SelectInput>
          </div>
        }
      >
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(movement) => movement.id}
          pageSize={20}
          onRefresh={async () => {
            await Promise.all([
              dispatch(fetchPersediaanMovements()),
              dispatch(fetchPersediaanItems()),
            ]);
          }}
          loading={persediaan.loadingMovements}
        />
      </Card>
    </div>
  );
}
