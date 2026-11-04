import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import ConfirmModal from "@/components/common/ConfirmModal";
import MemberStatusBadge from "@/components/members/MemberStatusBadge";
import { useMemberFlow } from "@/components/members/useMemberFlow";
import { useNotice } from "@/hooks/useNotice";
import { fmtDate } from "@/utils/format";
import type { Member } from "@/types";

export default function AdminKeanggotaanCalonPage() {
  const { members, docsOf, verify, activate, canVerify, canReceiveCash } = useMemberFlow();
  const navigate = useNavigate();
  const [notice, notify] = useNotice();
  const [dialog, setDialog] = useState<{ kind: "verify" | "activate"; m: Member } | null>(null);
  const rows = members.filter((m) => m.status === "PENDING_VERIFICATION" || m.status === "PAYMENT_PENDING");

  const columns: Column<Member>[] = [
    { key: "n", header: "No. Pendaftaran", render: (m) => <span className="font-mono font-semibold text-[#0B6B4F]">{m.memberNumber}</span> },
    { key: "m", header: "Calon", render: (m) => <div><div className="font-semibold text-[#17211C]">{m.fullName}</div><div className="text-[10px] text-[#7A857F]">{m.occupation}</div></div> },
    { key: "k", header: "Kontak", render: (m) => <div>{m.phone}<div className="text-[10px] text-[#7A857F]">{m.email}</div></div> },
    { key: "d", header: "Daftar", render: (m) => fmtDate(m.registrationDate) },
    { key: "b", header: "Berkas", render: (m) => { const d = docsOf(m.id); return d.length ? `${d.filter((x) => x.verificationStatus === "ACCEPTED").length}/${d.length} diterima` : "fisik"; } },
    { key: "s", header: "Status", render: (m) => <MemberStatusBadge status={m.status} /> },
    { key: "x", header: "", align: "right", render: (m) => (
      <div className="flex justify-end gap-3 font-semibold" onClick={(e) => e.stopPropagation()}>
        {m.status === "PENDING_VERIFICATION" && canVerify && <button type="button" className="text-[#0B6B4F] hover:underline cursor-pointer" onClick={() => setDialog({ kind: "verify", m })}>Verifikasi</button>}
        {m.status === "PAYMENT_PENDING" && canReceiveCash && <button type="button" className="text-[#0B6B4F] hover:underline cursor-pointer" onClick={() => setDialog({ kind: "activate", m })}>Terima Simp. Pokok</button>}
      </div>) },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Calon Anggota" description="Akun web ≠ anggota aktif. Urutan: verifikasi berkas fisik (sekretaris) → simpanan pokok Rp1.000.000 diterima bendahara → aktif." />
      {notice}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4"><StatCard label="Menunggu Verifikasi" value={rows.filter((m) => m.status === "PENDING_VERIFICATION").length} /><StatCard label="Menunggu Simpanan Pokok" value={rows.filter((m) => m.status === "PAYMENT_PENDING").length} /><StatCard label="Total Calon" value={rows.length} /></div>
      <Card><DataTable rows={rows} columns={columns} rowKey={(m) => m.id} searchText={(m) => `${m.memberNumber} ${m.fullName} ${m.nik}`} onRowClick={(m) => navigate(ROUTES.admin.keanggotaan.detail.replace(":id", m.id))} emptyTitle="Tidak Ada Calon Anggota" /></Card>
      <ConfirmModal isOpen={!!dialog} onClose={() => setDialog(null)} title={dialog?.kind === "verify" ? "Verifikasi Berkas Fisik" : "Terima Simpanan Pokok"} confirmLabel={dialog?.kind === "verify" ? "Verifikasi" : "Terima & Aktifkan"}
        message={dialog?.kind === "verify" ? `Pastikan berkas fisik ${dialog.m.fullName} lengkap, ditandatangani, dan cocok dengan data sistem.` : `Terima Simpanan Pokok Rp1.000.000 dari ${dialog?.m.fullName}. Anggota langsung berstatus aktif.`}
        onConfirm={() => { if (!dialog) return; const err = dialog.kind === "verify" ? verify(dialog.m.id) : activate(dialog.m.id); if (err) return err; notify(dialog.kind === "verify" ? "Berkas terverifikasi." : "Anggota diaktifkan."); }} />
    </div>
  );
}
