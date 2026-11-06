import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import { useModules } from "@/context/ModulesContext";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import { Badge } from "@/components/ui/Badge";
import PageHeader, { Card } from "@/components/common/PageHeader";
import StatusBadge from "@/components/common/StatusBadge";
import ConfirmModal from "@/components/common/ConfirmModal";
import { Field, FormError, SelectInput, TextArea, TextInput } from "@/components/common/Field";
import { useNotice } from "@/hooks/useNotice";
import type { CmsContentBlock } from "@/types/cooperative-modules";
import { useAppDispatch } from "@/store/hooks";
import { deleteCmsBlock, fetchCmsPageBySlug, publishCmsPage, saveCmsBlock, updateCmsPage } from "@/store/slices/kontenSlice";

const TYPES = ["HERO", "TEXT", "FAQ", "FEATURE", "CTA", "IMAGE"];
type Form = { id?: string; code: string; type: CmsContentBlock["type"]; title: string; json: string; displayOrder: number; isActive: boolean };

export default function AdminKontenHalamanDetailPage() {
  const { slug } = useParams();
  const { actor, konten, can } = useModules();
  const dispatch = useAppDispatch();
  const canEdit = can("content.manage");
  const [notice, notify] = useNotice();
  const [form, setForm] = useState<Form | null>(null);
  const [error, setError] = useState("");
  const [del, setDel] = useState<CmsContentBlock | null>(null);

  useEffect(() => {
    if (slug) void dispatch(fetchCmsPageBySlug(slug));
  }, [dispatch, slug]);

  const page = konten.pages.find((p) => p.slug === slug);
  if (!page) return <EmptyState title="Halaman Tidak Ditemukan" action={<Link to={ROUTES.admin.konten.halaman.root} className="text-[#0B6B4F] font-semibold text-sm">← Daftar halaman</Link>} />;
  const blocks = konten.blocks.filter((b) => b.pageId === page.id).sort((a, b) => a.displayOrder - b.displayOrder);

  const save = async () => {
    if (!form) return;
    let content: Record<string, unknown>;
    try { content = JSON.parse(form.json || "{}"); } catch { return setError("Isi (JSON) tidak valid."); }
    setError("");
    try {
      const block = await dispatch(saveCmsBlock({ ...(form.id ? { id: form.id } : {}), pageId: page.id, code: form.code, type: form.type, title: form.title, content, displayOrder: form.displayOrder, isActive: form.isActive, updatedBy: actor.name })).unwrap();
      notify(`Blok ${block.code} disimpan.`);
      setForm(null);
    } catch (error) {
      setError(typeof error === "string" ? error : "Gagal menyimpan blok.");
    }
  };
  const publish = async () => {
    try {
      if (page.status === "PUBLISHED") await dispatch(updateCmsPage({ id: page.id, data: { status: "DRAFT" } })).unwrap();
      else await dispatch(publishCmsPage(page.id)).unwrap();
      notify("Status halaman diperbarui.");
    } catch (error) {
      notify(typeof error === "string" ? error : "Gagal memperbarui status halaman.", "error");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title={page.title} description={`/${page.slug}`} actions={<><Link to={ROUTES.admin.konten.halaman.root} className="text-xs font-semibold text-[#526158] hover:text-[#17211C]">← Daftar Halaman</Link><StatusBadge status={page.status} size="md" />{canEdit && <Button size="sm" variant="secondary" onClick={publish}>{page.status === "PUBLISHED" ? "Tarik ke Draf" : "Terbitkan"}</Button>}{canEdit && <Button size="sm" onClick={() => { setError(""); setForm({ code: "", type: "TEXT", title: "", json: "{\n  \"body\": \"\"\n}", displayOrder: blocks.length + 1, isActive: true }); }}>+ Blok</Button>}</>} />
      {notice}
      <Card title="Blok Konten" description="Isi blok berupa JSON sederhana (mis. heading/subheading/body/answer).">
        {blocks.length === 0 ? <EmptyState title="Belum Ada Blok" description="Tambahkan blok pertama untuk halaman ini." /> : (
          <div className="space-y-3">{blocks.map((b) => (
            <div key={b.id} className={`p-4 rounded-xl border border-[#DCE3DE] ${b.isActive ? "bg-[#F8FAF7]" : "bg-stone-50 opacity-60"}`}>
              <div className="flex items-center justify-between gap-2"><div className="flex items-center gap-2"><Badge variant="info" size="sm">{b.type}</Badge><span className="font-semibold text-xs text-[#17211C]">{b.title ?? b.code}</span><span className="font-mono text-[10px] text-[#7A857F]">{b.code} • #{b.displayOrder}</span></div>{canEdit && <div className="flex gap-3 text-xs font-semibold"><button type="button" className="text-[#0B6B4F] hover:underline cursor-pointer" onClick={() => { setError(""); setForm({ id: b.id, code: b.code, type: b.type, title: b.title ?? "", json: JSON.stringify(b.content, null, 2), displayOrder: b.displayOrder, isActive: b.isActive }); }}>Ubah</button><button type="button" className="text-rose-700 hover:underline cursor-pointer" onClick={() => setDel(b)}>Hapus</button></div>}</div>
              <pre className="mt-2 text-[11px] text-[#526158] whitespace-pre-wrap break-words">{JSON.stringify(b.content, null, 2)}</pre>
            </div>))}</div>)}
      </Card>
      <Modal isOpen={!!form} onClose={() => setForm(null)} title={form?.id ? "Ubah Blok" : "Blok Baru"} maxWidth="md">
        {form && (<div className="space-y-3 text-xs">
          <div className="grid grid-cols-3 gap-3"><Field label="Kode"><TextInput value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></Field><Field label="Tipe"><SelectInput value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as CmsContentBlock["type"] })}>{TYPES.map((t) => <option key={t}>{t}</option>)}</SelectInput></Field><Field label="Urutan"><TextInput type="number" value={form.displayOrder} onChange={(e) => setForm({ ...form, displayOrder: Number(e.target.value) })} /></Field></div>
          <Field label="Judul"><TextInput value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Isi (JSON)"><TextArea rows={7} className="font-mono text-xs" value={form.json} onChange={(e) => setForm({ ...form, json: e.target.value })} /></Field>
          <label className="flex items-center gap-2 font-medium cursor-pointer"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Aktif</label>
          <FormError message={error} />
          <div className="flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setForm(null)}>Batal</Button><Button size="sm" onClick={save}>Simpan</Button></div>
        </div>)}
      </Modal>
      <ConfirmModal isOpen={!!del} onClose={() => setDel(null)} danger title="Hapus Blok" message={`Hapus blok ${del?.code}?`} confirmLabel="Hapus" onConfirm={async () => { if (!del) return; try { await dispatch(deleteCmsBlock(del.id)).unwrap(); notify("Blok dihapus."); } catch (error) { return typeof error === "string" ? error : "Gagal menghapus blok."; } }} />
    </div>
  );
}
