import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useModules } from "@/context/ModulesContext";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { StatCard } from "@/components/ui/StatCard";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import Tabs from "@/components/common/Tabs";
import ConfirmModal from "@/components/common/ConfirmModal";
import { useNotice } from "@/hooks/useNotice";
import { allCredentials } from "@/services/authService";
import { getRoleBadgeLabel } from "@/services/rbac";
import type { ManagedUser } from "@/types/cooperative-extra";

export default function UsersView({ openDetailId, returnTo }: { openDetailId?: string; returnTo?: string }) {
  const { actor, ops, can } = useModules();
  const navigate = useNavigate();
  const [notice, notify] = useNotice();
  const [tick, setTick] = useState(0);
  const [tab, setTab] = useState<"ALL" | "STAFF" | "MEMBER">("ALL");
  const [detailId, setDetailId] = useState<string | null>(openDetailId ?? null);
  const [toggle, setToggle] = useState<ManagedUser | null>(null);
  useEffect(() => { if (openDetailId) setDetailId(openDetailId); }, [openDetailId]);

  // tick memaksa pembacaan ulang localStorage setelah aktivasi akun.
  const users: ManagedUser[] = (void tick, allCredentials()).map((c, i) => ({
    id: c.user.id, name: c.user.name, username: c.username, email: c.email, role: c.user.role, isActive: c.isActive, memberId: c.user.memberId, source: i < 6 ? "DEMO" : "REGISTERED",
  }));
  const staff = ["ketua", "sekretaris", "bendahara", "pengawas"];
  const rows = users.filter((u) => tab === "ALL" || (tab === "STAFF" ? staff.includes(u.role) : !staff.includes(u.role)));
  const detail = detailId ? users.find((u) => u.id === detailId) : undefined;
  const canManage = can("users.manage");
  const close = () => { setDetailId(null); if (returnTo) navigate(returnTo, { replace: true }); };

  const columns: Column<ManagedUser>[] = [
    { key: "n", header: "Pengguna", render: (u) => <div><div className="font-semibold text-[#17211C]">{u.name}</div><div className="text-[10px] text-[#7A857F]">@{u.username} • {u.email}</div></div> },
    { key: "r", header: "Peran", render: (u) => <Badge variant="info" size="sm">{getRoleBadgeLabel(u.role).label}</Badge> },
    { key: "s", header: "Sumber", render: (u) => (u.source === "DEMO" ? "Akun demo" : "Pendaftaran online") },
    { key: "a", header: "Status", render: (u) => <Badge variant={u.isActive ? "success" : "neutral"} size="sm">{u.isActive ? "Aktif" : "Nonaktif"}</Badge> },
    ...(canManage ? [{ key: "x", header: "", align: "right" as const, render: (u: ManagedUser) => u.source === "REGISTERED" && u.id !== actor.id ? <button type="button" className={`font-semibold hover:underline cursor-pointer ${u.isActive ? "text-rose-700" : "text-[#0B6B4F]"}`} onClick={(e) => { e.stopPropagation(); setToggle(u); }}>{u.isActive ? "Nonaktifkan" : "Aktifkan"}</button> : null }] : []),
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Pengguna" description="Akun yang dapat masuk ke sistem. Peran pengurus ditetapkan di kode/backend; akun hasil pendaftaran online selalu berperan Calon Anggota." />
      {notice}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4"><StatCard label="Total Akun" value={users.length} /><StatCard label="Pengurus & Pengawas" value={users.filter((u) => staff.includes(u.role)).length} /><StatCard label="Anggota & Calon" value={users.filter((u) => !staff.includes(u.role)).length} /></div>
      <Card actions={<Tabs value={tab} onChange={setTab} tabs={[{ id: "ALL", label: "Semua" }, { id: "STAFF", label: "Pengurus" }, { id: "MEMBER", label: "Anggota/Calon" }]} />}>
        <DataTable rows={rows} columns={columns} rowKey={(u) => u.id} searchText={(u) => `${u.name} ${u.username} ${u.email}`} onRowClick={(u) => setDetailId(u.id)} />
      </Card>
      <Modal isOpen={!!detail} onClose={close} title={detail?.name ?? ""} subtitle={detail ? getRoleBadgeLabel(detail.role).desc : undefined} maxWidth="sm">
        {detail && (<div className="space-y-2 text-xs">{[["Username", detail.username], ["Email", detail.email], ["Peran", getRoleBadgeLabel(detail.role).label], ["ID Pengguna", detail.id], ["ID Anggota", detail.memberId ?? "-"], ["Sumber", detail.source === "DEMO" ? "Akun demo (password123)" : "Pendaftaran online"], ["Status", detail.isActive ? "Aktif" : "Nonaktif"]].map(([k, v]) => (<div key={k} className="flex justify-between border-b border-[#F0F3EF] py-1.5"><span className="text-[#7A857F]">{k}</span><span className="font-semibold text-[#17211C]">{v}</span></div>))}</div>)}
      </Modal>
      <ConfirmModal isOpen={!!toggle} onClose={() => setToggle(null)} danger={!!toggle?.isActive} title={toggle?.isActive ? "Nonaktifkan Akun" : "Aktifkan Akun"} message={toggle ? `${toggle.name} ${toggle.isActive ? "tidak dapat masuk lagi sampai diaktifkan kembali." : "dapat masuk kembali."}` : ""} onConfirm={() => { if (!toggle) return; const r = ops.master.toggleUserActive(toggle.id, !toggle.isActive, toggle.name); if (!r.ok) return r.message; setTick((t) => t + 1); notify("Status akun diperbarui."); }} />
    </div>
  );
}
