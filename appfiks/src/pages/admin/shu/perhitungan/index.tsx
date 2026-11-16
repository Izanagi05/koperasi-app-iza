import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { Field, FormError, MoneyInput, SelectInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import { buildProfitAndLoss } from "@/services/accountingEngine";
import { rp } from "@/utils/format";
import type { AnggotaBasis } from "@/services/shuEngine";
import type { ShuCalculation } from "@/types/cooperative-modules";
import { useAppDispatch } from "@/store/hooks";
import {
  calculateShu,
  fetchLatestShuAnggotaBases,
  fetchShuAnggotaBases,
  fetchShuCalculations,
} from "@/store/slices/shuSlice";

export default function AdminShuPerhitunganIndexPage() {
  const { shu, akuntansi, can } = useModules();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const canEdit = can("shu.manage");
  const [notice, notify] = useNotice();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [periodId, setPeriodId] = useState("");
  const [schemeId, setSchemeId] = useState("");
  const [tax, setTax] = useState(0);
  const [bases, setBases] = useState<AnggotaBasis[]>([]);
  const safePeriods = Array.isArray(shu.periods) ? shu.periods : [];
  const safeSchemes = Array.isArray(shu.schemes) ? shu.schemes : [];
  const safeCalculations = Array.isArray(shu.calculations) ? shu.calculations : [];

  const openable = safePeriods.filter((p) => !["APPROVED", "CLOSED"].includes(p.status));
  const periodOf = (id: string) => safePeriods.find((p) => String(p.id) === String(id));

  const start = async () => {
    setError("");
    const p = openable[0];
    if (!p) return;
    setPeriodId(p?.id ?? "");
    setSchemeId(safeSchemes.find((s) => s.status === "APPROVED" && s.fiscalYear === p?.fiscalYear)?.id ?? "");
    setTax(p ? buildProfitAndLoss(akuntansi.accounts, akuntansi.journals, p.fiscalYear, "").pajakPenghasilan : 0);
    try {
      const previous = await dispatch(fetchLatestShuAnggotaBases()).unwrap();
      const basis = previous.length
        ? previous
        : await dispatch(fetchShuAnggotaBases(p.fiscalYear)).unwrap();
      setBases(Array.isArray(basis) ? basis : []);
      setOpen(true);
    } catch (error) {
      setError(typeof error === "string" ? error : "Gagal memuat basis anggota.");
      setOpen(true);
    }
  };

  const changePeriod = (id: string) => {
    setPeriodId(id);
    const p = periodOf(id);
    if (!p) return;
    setSchemeId(safeSchemes.find((s) => s.status === "APPROVED" && s.fiscalYear === p.fiscalYear)?.id ?? "");
    setTax(buildProfitAndLoss(akuntansi.accounts, akuntansi.journals, p.fiscalYear, "").pajakPenghasilan);
  };
  const setBase = (i: number, patch: Partial<AnggotaBasis>) => setBases((b) => b.map((x, idx) => (idx === i ? { ...x, ...patch } : x)));

  const run = async () => {
    setError("");
    try {
      const calculation = await dispatch(calculateShu({ periodId, schemeId, taxAndAdjustments: tax, members: bases })).unwrap();
      notify(`Perhitungan versi ${calculation.version} dibuat (DRAF).`);
      setOpen(false);
      navigate(ROUTES.admin.shu.perhitungan.detail.replace(":id", calculation.id));
    } catch (error) {
      setError(typeof error === "string" ? error : "Gagal menghitung SHU.");
    }
  };

  const pnl = periodOf(periodId) ? buildProfitAndLoss(akuntansi.accounts, akuntansi.journals, periodOf(periodId)!.fiscalYear, "") : null;

  const columns: Column<ShuCalculation>[] = [
    { key: "y", header: "Tahun", render: (c) => <span className="font-semibold text-[#17211C]">SHU {periodOf(c.shuPeriodId)?.fiscalYear}</span> },
    { key: "v", header: "Versi", render: (c) => `v${c.version}` },
    { key: "s", header: "Skema", render: (c) => shu.schemes.find((s) => s.id === c.schemeId)?.code },
    { key: "b", header: "SHU Sblm Pajak", align: "right", render: (c) => rp(c.operatingSurplusBeforeTax) },
    { key: "d", header: "Dasar Pembagian", align: "right", render: (c) => <span className="tabular-nums font-bold">{rp(c.distributionBasis)}</span> },
    { key: "u", header: "Dihitung Oleh", render: (c) => c.calculatedBy },
    { key: "st", header: "Status", render: (c) => <StatusBadge status={c.status} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Perhitungan SHU" description="SHU dasar pembagian = SHU sebelum pajak (dari PHU) − pajak. Perhitungan baru menggantikan draf sebelumnya; yang sudah disetujui tidak dapat dihitung ulang." actions={canEdit && <Button size="sm" onClick={start} disabled={openable.length === 0 || shu.loadingMemberBases}>Hitung SHU</Button>} />
      {notice}
      <Card>
        <DataTable
          rows={safeCalculations.slice().sort((a, b) => b.version - a.version)}
          columns={columns}
          rowKey={(c) => c.id}
          onRowClick={(c) => navigate(ROUTES.admin.shu.perhitungan.detail.replace(":id", c.id))}
          onRefresh={async () => {
            const targetPeriod = openable[0] || safePeriods[0];
            if (targetPeriod?.id) {
              await dispatch(fetchShuCalculations(targetPeriod.id));
            }
          }}
          loading={shu.loadingCalculations}
          emptyTitle="Belum Ada Perhitungan"
        />
      </Card>

      <Modal isOpen={open} onClose={() => setOpen(false)} title="Hitung SHU" subtitle="Hasil disimpan sebagai DRAF untuk ditinjau." maxWidth="xl">
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Periode SHU"><SelectInput value={periodId} onChange={(e) => changePeriod(e.target.value)}>{openable.map((p) => <option key={p.id} value={p.id}>SHU {p.fiscalYear}</option>)}</SelectInput></Field>
            <Field label="Skema (disetujui)"><SelectInput value={schemeId} onChange={(e) => setSchemeId(e.target.value)}><option value="">Pilih...</option>{safeSchemes.filter((s) => s.status === "APPROVED").map((s) => <option key={s.id} value={s.id}>{s.code} ({s.fiscalYear})</option>)}</SelectInput></Field>
            <Field label="Pajak / Penyesuaian" hint="Awal: pajak yang sudah dijurnal pada PHU."><MoneyInput value={tax} onChange={setTax} /></Field>
          </div>
          {pnl && <div className="p-3 rounded-xl bg-[#F8FAF7] border border-[#DCE3DE] font-semibold">SHU sebelum pajak (PHU): {rp(pnl.shuSebelumPajak)} − pajak {rp(tax)} = dasar pembagian <span className="text-[#09A46E]">{rp(pnl.shuSebelumPajak - tax)}</span></div>}
          <div>
            <div className="flex items-center justify-between mb-2"><span className="font-bold text-[#17211C]">Basis Anggota</span>
              <span className="flex gap-3 font-semibold"><button type="button" disabled={shu.loadingMemberBases} className="text-[#09A46E] hover:underline cursor-pointer disabled:opacity-50" onClick={async () => { const p = periodOf(periodId); if (!p) return; try { setBases(await dispatch(fetchShuAnggotaBases(p.fiscalYear)).unwrap()); } catch (error) { setError(typeof error === "string" ? error : "Gagal memuat basis anggota."); } }}>Tarik dari transaksi</button><button type="button" disabled={shu.loadingMemberBases} className="text-[#09A46E] hover:underline cursor-pointer disabled:opacity-50" onClick={async () => { try { setBases(await dispatch(fetchLatestShuAnggotaBases()).unwrap()); } catch (error) { setError(typeof error === "string" ? error : "Gagal memuat basis SHU terakhir."); } }}>Pakai perhitungan terakhir</button></span></div>
            <div className="overflow-x-auto">
              <table className="w-full"><thead><tr className="text-[10px] uppercase tracking-wider text-[#7A857F]"><th className="text-left pb-1.5 font-medium">Anggota</th><th className="text-right pb-1.5 font-medium">Simp. Pokok</th><th className="text-right pb-1.5 font-medium">Simp. Wajib</th><th className="text-right pb-1.5 font-medium">Jasa Pinjaman</th><th className="text-right pb-1.5 font-medium">Pembelian</th></tr></thead>
                <tbody>{bases.map((b, i) => (<tr key={b.memberId}><td className="pr-2 pb-2 font-semibold whitespace-nowrap">{b.name}</td><td className="pr-1 pb-2"><MoneyInput value={b.basicSavings} onChange={(n) => setBase(i, { basicSavings: n })} /></td><td className="pr-1 pb-2"><MoneyInput value={b.mandatorySavings} onChange={(n) => setBase(i, { mandatorySavings: n })} /></td><td className="pr-1 pb-2"><MoneyInput value={b.loanService} onChange={(n) => setBase(i, { loanService: n })} /></td><td className="pb-2"><MoneyInput value={b.purchases} onChange={(n) => setBase(i, { purchases: n })} /></td></tr>))}</tbody></table>
            </div>
            <p className="text-[11px] text-[#7A857F] mt-1">Basis jasa pinjaman = biaya administrasi yang dibayar & diakui (asumsi simulasi; konfirmasi kebijakan koperasi). Anggota tanpa basis pada komponen tertentu tidak mendapat bagian komponen tersebut.</p>
          </div>
          <FormError message={error} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setOpen(false)} disabled={shu.loadingCalculate}>
              Batal
            </Button>
            <Button
              size="sm"
              onClick={run}
              disabled={shu.loadingCalculate || bases.length === 0 || !periodId || !schemeId}
              loading={shu.loadingCalculate}
              loadingText="Menghitung & Menyimpan..."
            >
              Hitung & Simpan Draf
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
