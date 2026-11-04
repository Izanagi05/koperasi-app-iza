import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { IconPlus } from "@/components/ui/Icons";
import PageHeader, { Card } from "@/components/common/PageHeader";
import DataTable, { type Column } from "@/components/common/DataTable";
import StatusBadge from "@/components/common/StatusBadge";
import { Field, FormError, TextInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import { fmtDate } from "@/utils/format";
import type { CmsPage } from "@/types/cooperative-modules";

export default function AdminKontenHalamanIndexPage() {
  const { cms, ops, can } = useModules();
  const navigate = useNavigate();
  const canEdit = can("content.manage");
  const [notice, notify] = useNotice();
  const [form, setForm] = useState<{ id?: string; slug: string; title: string } | null>(null);
  const [error, setError] = useState("");

  const columns: Column<CmsPage>[] = [
    { key: "t", header: "Judul", render: (p) => <span className="font-semibold text-[#17211C]">{p.title}</span> },
    { key: "s", header: "Slug", render: (p) => <span className="font-mono text-[#0B6B4F]">/{p.slug}</span> },
    { key: "b", header: "Blok", align: "right", render: (p) => cms.blocks.filter((b) => b.pageId === p.id).length },
    { key: "st", header: "Status", render: (p) => <StatusBadge status={p.status} /> },
    { key: "u", header: "Diubah", render: (p) => `${p.updatedBy} • ${fmtDate(p.updatedAt)}` },
    ...(canEdit ? [{ key: "x", header: "", align: "right" as const, render: (p: CmsPage) => (<div className="flex justify-end gap-3 font-semibold" onClick={(e) => e.stopPropagation()}><button type="button" className="text-[#0B6B4F] hover:underline cursor-pointer" onClick={() => { setError(""); setForm({ id: p.id, slug: p.slug, title: p.title }); }}>Ubah</button><button type="button" className="text-amber-700 hover:underline cursor-pointer" onClick={() => { const r = ops.master.setPageStatus(p.id, p.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED"); notify(r.ok ? "Status halaman diperbarui." : r.message, r.ok ? "success" : "error"); }}>{p.status === "PUBLISHED" ? "Tarik" : "Terbitkan"}</button></div>) }] : []),
  ];
  const save = () => { if (!form) return; const r = ops.master.savePage(form); if (!r.ok) return setError(r.message); notify(`Halaman ${r.data.title} disimpan.`); setForm(null); };

  return (
    <div className="space-y-6">
      <PageHeader title="Halaman" description="Klik halaman untuk mengelola blok kontennya." actions={canEdit && <Button size="sm" onClick={() => { setError(""); setForm({ slug: "", title: "" }); }} className="flex items-center gap-1.5"><IconPlus size={16} />Halaman Baru</Button>} />
      {notice}
      <Card><DataTable rows={cms.pages} columns={columns} rowKey={(p) => p.id} searchText={(p) => `${p.title} ${p.slug}`} onRowClick={(p) => navigate(ROUTES.admin.konten.halaman.detail.replace(":slug", p.slug))} /></Card>
      <Modal isOpen={!!form} onClose={() => setForm(null)} title={form?.id ? "Ubah Halaman" : "Halaman Baru"} maxWidth="sm">
        {form && (<div className="space-y-3 text-xs">
          <Field label="Judul"><TextInput value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value, slug: form.id ? form.slug : e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") })} /></Field>
          <Field label="Slug"><TextInput value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} /></Field>
          <FormError message={error} />
          <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setForm(null)}>Batal</Button><Button size="sm" onClick={save}>Simpan</Button></div>
        </div>)}
      </Modal>
    </div>
  );
}
