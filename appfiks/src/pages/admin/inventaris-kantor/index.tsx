import { useEffect, useMemo, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useModules } from "@/context/ModulesContext";

import { Button } from "@/components/ui/Button";
import { StatCard } from "@/components/ui/StatCard";
import { IconPlus } from "@/components/ui/Icons";
import PageHeader, { Card } from "@/components/common/PageHeader";

import AssetTable from "@/components/inventory/AssetTable";
import AssetFormModal, {
  type AssetFormValues,
} from "@/components/inventory/AssetFormModal";
import AssetDetailModal from "@/components/inventory/AssetDetailModal";
import DepreciationModal from "@/components/inventory/DepreciationModal";

import { useNotice } from "@/hooks/useNotice";
import { rp } from "@/utils/format";

import type { FixedAsset } from "@/types/cooperative-modules";
import {
  normalizeAsset,
  normalizeDepreciation,
  normalizeAccountingPeriod,
  getInventorySummary,
  getNextAssetCode,
  type InventoryAsset,
} from "@/services/ops/assetOps";

import {
  fetchAssets,
  fetchDepreciations,
  createAsset,
  updateAsset,
  calculateDepreciation,
  postDepreciation,
  cancelDepreciation,
} from "@/store/slices/asetSlice";

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Terjadi kesalahan saat memproses inventaris.";
}

export default function AdminInventarisKantorIndexPage() {
  const dispatch = useAppDispatch();
  const { can } = useModules();

  const asetState = useAppSelector((state) => state.aset);
  const rawAssets = asetState.allItems;
  const rawDepreciations = asetState.depreciations;

  // Mendukung nama state periode akuntansi yang digunakan di store.
  const periodRows = useAppSelector((state) => {
    const root = state as unknown as {
      akuntansi?: { periods?: unknown[] };
      accounting?: { periods?: unknown[] };
    };

    return root.akuntansi?.periods ?? root.accounting?.periods ?? [];
  });

  const assets = useMemo(
    () => rawAssets.map(normalizeAsset),
    [rawAssets],
  );

  const depreciations = useMemo(
    () => rawDepreciations.map(normalizeDepreciation),
    [rawDepreciations],
  );

  const periods = useMemo(
    () =>
      periodRows
        .map(normalizeAccountingPeriod)
        .filter((period) => period.id),
    [periodRows],
  );

  const [notice, notify] = useNotice();

  const [formOpen, setFormOpen] = useState(false);
  const [formAsset, setFormAsset] = useState<InventoryAsset | null>(null);

  const [detailAssetId, setDetailAssetId] = useState<string | null>(null);
  const [depreciationOpen, setDepreciationOpen] = useState(false);
  const [loadingHistoryAction, setLoadingHistoryAction] = useState(false);

  const currentYear = new Date().getFullYear();
  const canEdit = can("accounting.manage");

  const summary = getInventorySummary(
    assets,
    depreciations,
    currentYear,
  );

  // Ambil ulang data dari API saat halaman dibuka.
  useEffect(() => {
    void dispatch(fetchAssets());
    void dispatch(fetchDepreciations());
  }, [dispatch]);

  // Mengambil objek terbaru dari Redux berdasarkan ID.
  const selectedAsset =
    detailAssetId == null
      ? null
      : assets.find((asset) => asset.id === detailAssetId) ?? null;

  const openCreateForm = () => {
    setFormAsset(null);
    setFormOpen(true);
  };

  const openEditForm = (asset: InventoryAsset) => {
    setFormAsset(asset);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setFormAsset(null);
  };

  const handleSaveAsset = async (values: AssetFormValues) => {
    try {
      const source = formAsset?.source as
        | (FixedAsset & Record<string, unknown>)
        | undefined;

      const payload: Omit<FixedAsset, "id"> = {
        code: values.code.trim(),
        name: values.name.trim(),
        purchaseDate: values.purchaseDate,
        quantity: values.quantity,
        unitPrice: values.unitPrice,
        acquisitionCost: values.quantity * values.unitPrice,
        residualValue: Number(source?.residualValue ?? 0),
        usefulLifeMonths: values.usefulLifeYears * 12,
        depreciationMethod: "STRAIGHT_LINE",
        assetAccountId: String(source?.assetAccountId ?? "1401"),
        accumulatedDepreciationAccountId: String(
          source?.accumulatedDepreciationAccountId ?? "1402",
        ),
        depreciationExpenseAccountId: String(
          source?.depreciationExpenseAccountId ?? "6108",
        ),
        depreciationStartDate:
          String(source?.depreciationStartDate ?? values.purchaseDate),
        status: values.status as FixedAsset["status"],
        openingAccumulatedDepreciation:
          values.openingAccumulatedDepreciation,
        location: String(source?.location ?? "") || undefined,
        responsiblePerson:
          String(source?.responsiblePerson ?? "") || undefined,
      };

      if (formAsset) {
        await dispatch(
          updateAsset({
            id: formAsset.id,
            data: payload,
          }),
        ).unwrap();

        notify(`Inventaris ${values.name} berhasil diperbarui.`);
      } else {
        await dispatch(createAsset(payload)).unwrap();

        notify(`Inventaris ${values.name} berhasil ditambahkan.`);
      }

      await Promise.all([
        dispatch(fetchAssets()).unwrap(),
        dispatch(fetchDepreciations()).unwrap(),
      ]);

      closeForm();
    } catch (error) {
      notify(getErrorMessage(error));
    }
  };

  const handleCalculateDepreciation = async (
    accountingPeriodId: string,
  ) => {
    try {
      const result = await dispatch(
        calculateDepreciation({ accountingPeriodId }),
      ).unwrap();

      await Promise.all([
        dispatch(fetchAssets()).unwrap(),
        dispatch(fetchDepreciations()).unwrap(),
      ]);

      setDepreciationOpen(false);
      notify(`${result.length} data penyusutan berhasil dihitung.`);
    } catch (error) {
      notify(getErrorMessage(error));
    }
  };

  const handlePostDepreciation = async (id: string) => {
    try {
      setLoadingHistoryAction(true);

      await dispatch(
        postDepreciation({ depreciationId: id }),
      ).unwrap();

      await Promise.all([
        dispatch(fetchAssets()).unwrap(),
        dispatch(fetchDepreciations()).unwrap(),
      ]);

      notify("Penyusutan berhasil diposting ke jurnal.");
    } catch (error) {
      notify(getErrorMessage(error));
    } finally {
      setLoadingHistoryAction(false);
    }
  };

  const handleCancelDepreciation = async (id: string) => {
    try {
      setLoadingHistoryAction(true);

      await dispatch(cancelDepreciation(id)).unwrap();

      await Promise.all([
        dispatch(fetchAssets()).unwrap(),
        dispatch(fetchDepreciations()).unwrap(),
      ]);

      notify("Draf penyusutan berhasil dibatalkan.");
    } catch (error) {
      notify(getErrorMessage(error));
    } finally {
      setLoadingHistoryAction(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventaris Kantor"
        description="Kelola aset tetap kantor dan pantau nilai buku serta penyusutannya."
        actions={
          <div className="flex flex-wrap gap-2">
            {canEdit && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setDepreciationOpen(true)}
                  className="flex items-center gap-1.5"
                >
                  ⚡ Proses Penyusutan
                </Button>

                <Button
                  size="sm"
                  onClick={openCreateForm}
                  className="flex items-center gap-1.5"
                >
                  <IconPlus size={16} />
                  Tambah Aset
                </Button>
              </>
            )}
          </div>
        }
      />

      {notice}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Nilai Perolehan"
          value={rp(summary.acquisition)}
        />

        <StatCard
          label="Total Nilai Buku Saat Ini"
          value={rp(summary.bookValue)}
          variant="highlight"
        />

        <StatCard
          label={`Beban Susut Tahun ${currentYear}`}
          value={rp(summary.annualDepreciation)}
        />

        <StatCard
          label="Total Unit Aset Aktif"
          value={`${summary.activeUnits} Unit`}
        />
      </div>

      <Card>
        <AssetTable
          assets={assets}
          depreciations={depreciations}
          loading={asetState.loadingAll}
          canEdit={canEdit}
          onDetail={(asset) => setDetailAssetId(asset.id)}
          onEdit={openEditForm}
          onStatus={openEditForm}
        />
      </Card>

      <AssetFormModal
        isOpen={formOpen}
        asset={formAsset}
        nextCode={getNextAssetCode(assets)}
        saving={asetState.loadingCreate || asetState.loadingUpdate}
        onClose={closeForm}
        onSubmit={handleSaveAsset}
      />

      <AssetDetailModal
        asset={selectedAsset}
        depreciations={depreciations}
        canManage={canEdit}
        loadingAction={loadingHistoryAction}
        onClose={() => setDetailAssetId(null)}
        onPost={handlePostDepreciation}
        onCancel={handleCancelDepreciation}
      />

      <DepreciationModal
        isOpen={depreciationOpen}
        assets={assets}
        depreciations={depreciations}
        periods={periods}
        saving={asetState.loadingCalculateDepreciation}
        onClose={() => setDepreciationOpen(false)}
        onExecute={handleCalculateDepreciation}
      />
    </div>
  );
}