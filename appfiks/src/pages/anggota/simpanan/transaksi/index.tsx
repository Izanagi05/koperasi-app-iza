import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { createSimpananTransaksi } from "@/store/slices/simpananSlice";
import { fetchCashTransaksi, fetchKeuanganOverview } from "@/store/slices/keuanganSlice";
import { useMe } from "@/hooks/useMe";
import { COOPERATIVE_RULES } from "@/config/constants/rules";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Badge } from "@/components/ui/Badge";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import NoAnggotaProfile from "@/components/common/NoMemberProfile";
import { Field, FormError, TextInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import { fmtDate, rp } from "@/utils/format";
import type { SimpananTransaksi } from "@/types";

export function AnggotaSimpananTransaksiView({ autoOpenCreate }: { autoOpenCreate?: boolean }) {
  const dispatch = useAppDispatch();
  const { me, mySimpanan } = useMe();
  const navigate = useNavigate();
  const [notice, notify] = useNotice();
  const [open, setOpen] = useState(!!autoOpenCreate);
  const [months, setMonths] = useState(1);
  const [error, setError] = useState("");
  const jenisSimpananItems = useAppSelector((state) => state.simpanan.jenisSimpananItems);
  const monthlySavingsAmount = Number(
    jenisSimpananItems.find((j) => String(j.kode || "").toUpperCase() === "WAJIB")?.nominal_standar
  ) || COOPERATIVE_RULES.MONTHLY_SAVINGS || 50_000;

  if (!me) return <NoAnggotaProfile />;

  const close = () => { setOpen(false); setError(""); if (autoOpenCreate) navigate(ROUTES.anggota.simpanan.transaksi.root, { replace: true }); };
  const save = async () => {
    if (!(months >= 1 && months <= 12)) return setError("Jumlah bulan 1-12.");
    try {
      await dispatch(
        createSimpananTransaksi({
          memberId: me.id,
          type: "WAJIB",
          amount: months * monthlySavingsAmount,
          transactionDate: new Date().toISOString().slice(0, 10),
          method: "TUNAI",
        }),
      ).unwrap();
      void dispatch(fetchCashTransaksi());
      void dispatch(fetchKeuanganOverview());
      notify(`Setoran ${months} bulan (${rp(months * monthlySavingsAmount)}) berhasil dicatat.`);
      close();
    } catch (caught: unknown) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Setoran simpanan gagal diproses.",
      );
    }
  };

  const columns: Column<SimpananTransaksi>[] = [
    { key: "d", header: "Tanggal", render: (s) => fmtDate(s.transactionDate) },
    { key: "r", header: "Referensi", render: (s) => <button type="button" className="font-mono font-semibold text-[#09A46E] hover:underline cursor-pointer" onClick={() => navigate(ROUTES.anggota.simpanan.detail.replace(":id", s.id))}>{s.referenceNumber}</button> },
    { key: "t", header: "Jenis", render: (s) => <Badge variant={s.type === "POKOK" ? "info" : "neutral"} size="sm">{s.type === "POKOK" ? "Pokok" : "Wajib"}</Badge> },
    { key: "a", header: "Nominal", align: "right", render: (s) => <span className="tabular-nums font-bold text-emerald-700">+{rp(s.amount)}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Transaksi Simpanan" description="Riwayat setoran simpanan Anda." actions={<Button size="sm" onClick={() => setOpen(true)}>Setor Simpanan Wajib</Button>} />
      {notice}
      <Card><DataTable rows={mySimpanan} columns={columns} rowKey={(s) => s.id} emptyTitle="Belum Ada Transaksi" /></Card>
      <Modal isOpen={open} onClose={close} title="Setor Simpanan Wajib" subtitle={`${rp(monthlySavingsAmount)} per bulan`} maxWidth="sm">
        <div className="space-y-3 text-xs">
          <Field label="Jumlah Bulan" hint={`Total ${rp(months * monthlySavingsAmount)}`}><TextInput type="number" min={1} max={12} value={months} onChange={(e) => setMonths(Number(e.target.value))} /></Field>
          <p className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">Pembayaran dilakukan secara tunai/langsung kepada bendahara; catatan ini harus sesuai dengan kuitansi yang Anda terima.</p>
          <FormError message={error} />
          <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={close}>Batal</Button><Button size="sm" onClick={() => void save()}>Catat Setoran</Button></div>
        </div>
      </Modal>
    </div>
  );
}

export default function AnggotaSimpananTransaksiIndexPage() {
  return <AnggotaSimpananTransaksiView />;
}
