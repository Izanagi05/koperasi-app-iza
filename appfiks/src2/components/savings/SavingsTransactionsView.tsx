import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/context/AppContext";
import { useModules } from "@/context/ModulesContext";
import { COOPERATIVE_RULES } from "@/config/constants/rules";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import { IconPlus } from "@/components/ui/Icons";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import Tabs from "@/components/common/Tabs";
import { Field, FormError, SelectInput, TextInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import { fmtDate, rp } from "@/utils/format";
import type { SimpananTransaksi } from "@/types";

export default function SimpananTransaksiView({ openDetailId, returnTo }: { openDetailId?: string; returnTo?: string }) {
  const { simpanan, anggota, depositSimpananWajib, paySimpananPokok } = useApp();
  const { can } = useModules();
  const navigate = useNavigate();
  const canWrite = can("savings.create");
  const [notice, notify] = useNotice();
  const [tab, setTab] = useState<"ALL" | "POKOK" | "WAJIB">("ALL");
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<"WAJIB" | "POKOK">("WAJIB");
  const [anggotaId, setAnggotaId] = useState("");
  const [months, setMonths] = useState(1);
  const [error, setError] = useState("");
  const [detailId, setDetailId] = useState<string | null>(openDetailId ?? null);
  useEffect(() => { if (openDetailId) setDetailId(openDetailId); }, [openDetailId]);

  const rows = simpanan.filter((s) => tab === "ALL" || s.type === tab).slice().sort((a, b) => b.transactionDate.localeCompare(a.transactionDate));
  const total = (t: "POKOK" | "WAJIB") => simpanan.filter((s) => s.type === t).reduce((a, s) => a + s.amount, 0);
  const detail = detailId ? simpanan.find((s) => s.id === detailId) : undefined;
  const closeDetail = () => { setDetailId(null); if (returnTo) navigate(returnTo, { replace: true }); };

  const eligible = kind === "WAJIB" ? anggota.filter((m) => m.status === "ACTIVE") : anggota.filter((m) => m.status === "PAYMENT_PENDING");

  const save = async () => {
    if (!anggotaId) return setError("Pilih anggota.");
    if (kind === "WAJIB" && !(months >= 1 && months <= 24)) {
      return setError("Jumlah bulan 1-24.");
    }

    try {
      if (kind === "POKOK") {
        await paySimpananPokok(anggotaId);
      } else {
        await depositSimpananWajib(
          anggotaId,
          months * COOPERATIVE_RULES.MONTHLY_SAVINGS,
        );
      }
      notify(kind === "POKOK" ? "Simpanan pokok berhasil dicatat." : `Setoran wajib ${months} bulan berhasil dicatat.`);
      setOpen(false);
      setAnggotaId("");
      setError("");
    } catch (caught: unknown) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Transaksi simpanan gagal diproses.",
      );
    }
  };

  const columns: Column<SimpananTransaksi>[] = [
    { key: "r", header: "Referensi", render: (s) => <span className="font-mono font-semibold text-[#0B6B4F]">{s.referenceNumber}</span> },
    { key: "d", header: "Tanggal", render: (s) => fmtDate(s.transactionDate) },
    { key: "m", header: "Anggota", render: (s) => <span className="font-medium text-[#17211C]">{s.memberName}</span> },
    { key: "t", header: "Jenis", render: (s) => <Badge variant={s.type === "POKOK" ? "info" : "neutral"} size="sm">{s.type === "POKOK" ? "Pokok" : "Wajib"}</Badge> },
    { key: "a", header: "Nominal", align: "right", render: (s) => <span className="tabular-nums font-bold text-emerald-700">+{rp(s.amount)}</span> },
    { key: "b", header: "Dicatat Oleh", render: (s) => s.recordedBy },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Transaksi Simpanan" description="Simpanan pokok (Rp1.000.000, sekali) dan wajib (Rp5.000/bulan) dibayar offline kepada bendahara." actions={canWrite && <Button size="sm" onClick={() => { setError(""); setOpen(true); }} className="flex items-center gap-1.5"><IconPlus size={16} />Catat Setoran</Button>} />
      {notice}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4"><StatCard label="Total Simpanan Pokok" value={rp(total("POKOK"))} /><StatCard label="Total Simpanan Wajib" value={rp(total("WAJIB"))} /><StatCard label="Jumlah Transaksi" value={simpanan.length} /></div>
      <Card actions={<Tabs value={tab} onChange={setTab} tabs={[{ id: "ALL", label: "Semua" }, { id: "POKOK", label: "Pokok" }, { id: "WAJIB", label: "Wajib" }]} />}>
        <DataTable rows={rows} columns={columns} rowKey={(s) => s.id} searchText={(s) => `${s.referenceNumber} ${s.memberName}`} searchPlaceholder="Cari referensi / anggota..." onRowClick={(s) => setDetailId(s.id)} />
      </Card>

      <Modal isOpen={open} onClose={() => setOpen(false)} title="Catat Setoran Simpanan" subtitle="Oleh bendahara. Nomor transaksi dibuat otomatis (unik)." maxWidth="sm">
        <div className="space-y-3 text-xs">
          <Field label="Jenis"><SelectInput value={kind} onChange={(e) => { setKind(e.target.value as "WAJIB" | "POKOK"); setAnggotaId(""); }}><option value="WAJIB">Simpanan Wajib</option><option value="POKOK">Simpanan Pokok (calon, setelah verifikasi)</option></SelectInput></Field>
          <Field label="Anggota"><SelectInput value={anggotaId} onChange={(e) => setAnggotaId(e.target.value)}><option value="">Pilih...</option>{eligible.map((m) => <option key={m.id} value={m.id}>{m.fullName} ({m.memberNumber})</option>)}</SelectInput></Field>
          {kind === "WAJIB" ? <Field label="Jumlah Bulan" hint={`Total ${rp(months * COOPERATIVE_RULES.MONTHLY_SAVINGS)}`}><TextInput type="number" min={1} max={24} value={months} onChange={(e) => setMonths(Number(e.target.value))} /></Field> : <p className="p-2.5 rounded-xl bg-[#F8FAF7] border border-[#DCE3DE]">Nominal tetap {rp(COOPERATIVE_RULES.BASIC_SAVINGS)}. Anggota langsung berstatus aktif.</p>}
          {eligible.length === 0 && <p className="text-amber-700">{kind === "POKOK" ? "Tidak ada calon yang menunggu pembayaran simpanan pokok (berkas harus diverifikasi sekretaris lebih dulu)." : "Belum ada anggota aktif."}</p>}
          <FormError message={error} />
          <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setOpen(false)}>Batal</Button><Button size="sm" onClick={save}>Simpan</Button></div>
        </div>
      </Modal>

      <Modal isOpen={!!detail} onClose={closeDetail} title={detail?.referenceNumber ?? ""} subtitle={detail ? fmtDate(detail.transactionDate) : undefined} maxWidth="sm">
        {detail && (<div className="space-y-3 text-xs">
          <Row k="Anggota" v={detail.memberName} /><Row k="Jenis" v={detail.type === "POKOK" ? "Simpanan Pokok" : "Simpanan Wajib"} /><Row k="Nominal" v={rp(detail.amount)} /><Row k="Dicatat oleh" v={detail.recordedBy} />{detail.notes && <Row k="Catatan" v={detail.notes} />}
        </div>)}
      </Modal>
    </div>
  );
}
const Row = ({ k, v }: { k: string; v: string }) => (<div className="flex justify-between border-b border-[#F0F3EF] py-1.5"><span className="text-[#7A857F]">{k}</span><span className="font-semibold text-[#17211C]">{v}</span></div>);
