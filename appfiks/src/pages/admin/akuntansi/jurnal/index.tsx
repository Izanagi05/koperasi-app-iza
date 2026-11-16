import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch } from "@/store/hooks";
import { fetchGeneralJournals, fetchAkuntansiPeriods } from "@/store/slices/akuntansiSlice";
import { ROUTES } from "@/config/routes";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { IconPlus } from "@/components/ui/Icons";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import Tabs from "@/components/common/Tabs";
import JournalFormModal from "@/components/accounting/JournalFormModal";
import { SelectInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import { fmtDate, rp } from "@/utils/format";
import type { GeneralJournal } from "@/types/cooperative-modules";

const TYPE_LABEL: Record<GeneralJournal["type"], string> = {
  TRANSACTION: "Transaksi", ADJUSTMENT: "Penyesuaian", DEPRECIATION: "Penyusutan", OPENING_BALANCE: "Saldo Awal", CLOSING: "Penutup", CORRECTION: "Koreksi",
};

export default function AdminAkuntansiJurnalIndexPage() {
  const { akuntansi, can } = useModules();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [notice, notify] = useNotice();
  const [status, setStatus] = useState<"ALL" | GeneralJournal["status"]>("ALL");
  const [periodId, setPeriodId] = useState("ALL");
  const [open, setOpen] = useState(false);

  const safeJournals = Array.isArray(akuntansi.journals) ? akuntansi.journals : [];
  const safePeriods = Array.isArray(akuntansi.periods) ? akuntansi.periods : [];

  const rows = safeJournals
    .filter((j) => (status === "ALL" || j.status === status) && (periodId === "ALL" || String(j.accountingPeriodId) === String(periodId)))
    .slice()
    .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "") || (b.number ?? "").localeCompare(a.number ?? ""));

  const columns: Column<GeneralJournal>[] = [
    { key: "no", header: "No. Jurnal", render: (j) => <span className="font-mono font-semibold text-[#09A46E]">{j.number}</span> },
    { key: "d", header: "Tanggal", render: (j) => fmtDate(j.date) },
    { key: "t", header: "Jenis", render: (j) => TYPE_LABEL[j.type] },
    { key: "u", header: "Uraian", render: (j) => <span className="text-[#17211C]">{j.description}</span> },
    { key: "n", header: "Nominal", align: "right", render: (j) => <span className="tabular-nums font-semibold">{rp(j.totalDebit)}</span> },
    { key: "s", header: "Status", render: (j) => <StatusBadge status={j.status} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Jurnal Umum" description="Seluruh jurnal. Klik baris untuk melihat rincian, memposting, atau membatalkan."
        actions={can("accounting.manage") && <Button size="sm" onClick={() => setOpen(true)} className="flex items-center gap-1.5"><IconPlus size={16} />Jurnal Baru</Button>} />
      {notice}
      <Card actions={
        <div className="flex flex-wrap items-center gap-2">
          <SelectInput value={periodId} onChange={(e) => setPeriodId(e.target.value)} className="!w-auto !py-1.5 text-xs">
            <option value="ALL">Semua periode</option>{safePeriods.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </SelectInput>
          <Tabs value={status} onChange={setStatus} tabs={[{ id: "ALL", label: "Semua" }, { id: "DRAFT", label: "Draf" }, { id: "POSTED", label: "Diposting" }, { id: "CANCELLED", label: "Batal" }]} />
        </div>}>
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(j) => j.id}
          searchText={(j) => `${j.number} ${j.description}`}
          searchPlaceholder="Cari no. / uraian jurnal..."
          onRefresh={async () => {
            await Promise.all([
              dispatch(fetchGeneralJournals()),
              dispatch(fetchAkuntansiPeriods()),
            ]);
          }}
          loading={akuntansi.loadingJournals}
          onRowClick={(j) => navigate(ROUTES.admin.akuntansi.jurnal.detail.replace(":id", j.id))}
          emptyTitle="Belum Ada Jurnal"
        />
      </Card>
      <JournalFormModal isOpen={open} onClose={() => setOpen(false)} onSaved={(j) => { notify(`Draf ${j.number} tersimpan. Buka detailnya untuk memposting.`); }} />
    </div>
  );
}
