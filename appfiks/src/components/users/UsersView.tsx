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
import { getRoleBadgeLabel } from "@/services/rbac";
import type { ManagedPengguna } from "@/types/cooperative-extra";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchManagedPengguna, setManagedPenggunaActive } from "@/store/slices/penggunaSlice";
import { OfficerManagementSkeleton } from "@/components/ui/Skeleton";

export default function PenggunaView({ openDetailId, returnTo }: { openDetailId?: string; returnTo?: string }) {
  const { actor, can } = useModules();
  const pengguna = useAppSelector((state) => state.pengguna.items);
  const loading = useAppSelector((state) => state.pengguna.loading);
  const error = useAppSelector((state) => state.pengguna.error);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [notice, notify] = useNotice();
  const [tab, setTab] = useState<"ALL" | "STAFF" | "MEMBER">("ALL");
  const [selectedDetailId, setSelectedDetailId] = useState<string | null>(null);
  const [toggle, setToggle] = useState<ManagedPengguna | null>(null);

  useEffect(() => {
    if (pengguna.length === 0) {
      void dispatch(fetchManagedPengguna());
    }
  }, [dispatch, pengguna.length]);

  const detailId = openDetailId ?? selectedDetailId;
  const staff = ["ketua", "sekretaris", "bendahara", "pengawas"];
  const rows = pengguna.filter((u) => tab === "ALL" || (tab === "STAFF" ? staff.includes(u.role) : !staff.includes(u.role)));
  const detail = detailId ? pengguna.find((u) => u.id === detailId) : undefined;
  const canManage = can("users.manage");
  const close = () => { setSelectedDetailId(null); if (returnTo) navigate(returnTo, { replace: true }); };

  const handleRefresh = async () => {
    await dispatch(fetchManagedPengguna());
  };

  const columns: Column<ManagedPengguna>[] = [
    { key: "n", header: "Pengguna", render: (u) => <div><div className="font-semibold text-[#17211C]">{u.name}</div><div className="text-[10px] text-[#7A857F]">@{u.username} • {u.email}</div></div> },
    { key: "r", header: "Peran", render: (u) => <Badge variant="info" size="sm">{getRoleBadgeLabel(u.role).label}</Badge> },
    { key: "s", header: "Sumber", render: (u) => (u.source === "DEMO" ? "Akun demo" : "Pendaftaran online") },
    { key: "a", header: "Status", render: (u) => <Badge variant={u.isActive ? "success" : "neutral"} size="sm">{u.isActive ? "Aktif" : "Nonaktif"}</Badge> },
    ...(canManage ? [{ key: "x", header: "", align: "right" as const, render: (u: ManagedPengguna) => u.source === "REGISTERED" && u.id !== actor.id ? <button type="button" className={`font-semibold hover:underline cursor-pointer ${u.isActive ? "text-rose-700" : "text-[#09A46E]"}`} onClick={(e) => { e.stopPropagation(); setToggle(u); }}>{u.isActive ? "Nonaktifkan" : "Aktifkan"}</button> : null }] : []),
  ];

  if (loading && pengguna.length === 0) {
    return <OfficerManagementSkeleton />;
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Pengguna" description="Direktori akun pengguna yang dikelola melalui backend." />
      {notice}
      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">{error}</div>}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4"><StatCard label="Total Akun" value={pengguna.length} /><StatCard label="Pengurus & Pengawas" value={pengguna.filter((u) => staff.includes(u.role)).length} /><StatCard label="Anggota & Calon" value={pengguna.filter((u) => !staff.includes(u.role)).length} /></div>
      <Card actions={<Tabs value={tab} onChange={setTab} tabs={[{ id: "ALL", label: "Semua" }, { id: "STAFF", label: "Pengurus" }, { id: "MEMBER", label: "Anggota/Calon" }]} />}>
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(u) => u.id}
          searchText={(u) => `${u.name} ${u.username} ${u.email}`}
          onRefresh={handleRefresh}
          loading={loading}
          onRowClick={(u) => setSelectedDetailId(u.id)}
        />
      </Card>
      <Modal isOpen={!!detail} onClose={close} title={detail?.name ?? ""} subtitle={detail ? getRoleBadgeLabel(detail.role).desc : undefined} maxWidth="sm">
        {detail && (<div className="space-y-2 text-xs">{[["Username", detail.username], ["Email", detail.email], ["Peran", getRoleBadgeLabel(detail.role).label], ["ID Pengguna", detail.id], ["ID Anggota", detail.memberId ?? "-"], ["Sumber", detail.source === "DEMO" ? "Akun sampel (bukan akun login API)" : "Pendaftaran online"], ["Status", detail.isActive ? "Aktif" : "Nonaktif"]].map(([k, v]) => (<div key={k} className="flex justify-between border-b border-[#F0F3EF] py-1.5"><span className="text-[#7A857F]">{k}</span><span className="font-semibold text-[#17211C]">{v}</span></div>))}</div>)}
      </Modal>
      <ConfirmModal isOpen={!!toggle} onClose={() => setToggle(null)} danger={!!toggle?.isActive} title={toggle?.isActive ? "Nonaktifkan Akun" : "Aktifkan Akun"} message={toggle ? `${toggle.name} ${toggle.isActive ? "tidak dapat masuk lagi sampai diaktifkan kembali." : "dapat masuk kembali."}` : ""} onConfirm={async () => { if (!toggle) return; try { await dispatch(setManagedPenggunaActive({ id: toggle.id, isActive: !toggle.isActive })).unwrap(); notify("Status akun diperbarui."); } catch (error) { return typeof error === "string" ? error : "Gagal memperbarui status akun."; } }} />
    </div>
  );
}
