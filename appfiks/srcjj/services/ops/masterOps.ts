import type {
  CmsContentBlock, CmsMedia, CmsPage, PinjamanApprovalStep, PinjamanProduct, PinjamanRule, AnggotaDocument, SimpananRule, SystemSetting,
} from '../../types/cooperative-modules'
import type { Anggota } from '../../types'
import type { SimpananTypeMaster } from '../../types/cooperative-extra'
import { referensiActions } from '../../store/slices/referensiSlice'
import { kontenActions } from '../../store/slices/kontenSlice'
import { koperasiActions } from '../../store/slices/koperasiSlice'
import { createLogAuditLog } from '../cooperativeService'
import { setAccountActive } from '../userDirectoryDemo'
import { logAudit, fail, nowStamp, ok, today, uid, type OpsCtx, type Result } from './context'

// ── Keanggotaan ──
export function updateAnggotaProfile(ctx: OpsCtx, anggota: Anggota): Result<Anggota> {
  if (!anggota.fullName?.trim()) return fail('Nama lengkap wajib diisi.')
  if (!/^\d{16}$/.test(String(anggota.nik ?? ''))) return fail('NIK harus 16 digit angka.')
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(anggota.email ?? ''))) return fail('Format email tidak valid.')
  if (!/^[0-9+\-\s]{8,16}$/.test(String(anggota.phone ?? ''))) return fail('Nomor telepon tidak valid.')
  const dup = ctx.getState().koperasi.members.find((m) => m.nik === anggota.nik && m.id !== anggota.id)
  if (dup) return fail('NIK sudah terdaftar pada anggota lain.')
  ctx.dispatch(koperasiActions.memberUpdated({
    member: anggota, audit: createLogAuditLog(ctx.actor, ctx.role, 'UPDATE', 'ANGGOTA', anggota.id, `Biodata ${anggota.fullName ?? anggota.nama_lengkap ?? ''} diperbarui.`),
  }))
  return ok(anggota)
}

export function uploadAnggotaDocument(ctx: OpsCtx, anggotaId: string, d: { type: string; filename: string }): Result<AnggotaDocument> {
  if (!d.filename) return fail('Pilih berkas terlebih dahulu.')
  const doc: AnggotaDocument = {
    id: uid('DOC'), memberId: anggotaId, type: d.type, fileLocation: d.filename, originalFilename: d.filename, verificationStatus: 'PENDING', uploadedBy: ctx.actor.name,
  }
  ctx.dispatch(referensiActions.memberDocumentSaved(doc))
  logAudit(ctx, 'CREATE', 'ANGGOTA', anggotaId, `Dokumen ${d.type} (${d.filename}) diunggah.`)
  return ok(doc)
}

export function verifyAnggotaDocument(ctx: OpsCtx, id: string, status: 'ACCEPTED' | 'REJECTED', notes?: string): Result<AnggotaDocument> {
  const doc = ctx.getState().referensi.memberDocuments.find((x) => x.id === id)
  if (!doc) return fail('Dokumen tidak ditemukan.')
  if (status === 'REJECTED' && !notes?.trim()) return fail('Alasan penolakan wajib diisi.')
  const next: AnggotaDocument = { ...doc, verificationStatus: status, verificationNotes: notes?.trim(), verifiedBy: ctx.actor.name, verifiedAt: today() }
  ctx.dispatch(referensiActions.memberDocumentSaved(next))
  logAudit(ctx, 'VERIFY', 'ANGGOTA', doc.memberId, `Dokumen ${doc.type} ${status === 'ACCEPTED' ? 'diterima' : 'ditolak'}.`)
  return ok(next)
}

export function addStatusHistory(ctx: OpsCtx, anggotaId: string, previousStatus: string | undefined, nextStatus: string, reason: string): void {
  ctx.dispatch(referensiActions.statusHistoryAdded({ id: uid('SH'), memberId: anggotaId, previousStatus, nextStatus, reason, changedBy: ctx.actor.name, createdAt: today() }))
}

export function recordVerification(ctx: OpsCtx, anggotaId: string, decision: 'APPROVED' | 'REJECTED' | 'REVISION_REQUIRED', notes?: string): Result {
  const docs = ctx.getState().referensi.memberDocuments.filter((d) => d.memberId === anggotaId)
  if (decision === 'APPROVED' && docs.some((d) => d.verificationStatus !== 'ACCEPTED')) return fail('Semua dokumen harus berstatus DITERIMA sebelum verifikasi disetujui.')
  if (decision !== 'APPROVED' && !notes?.trim()) return fail('Catatan wajib diisi.')
  ctx.dispatch(referensiActions.verificationSaved({
    id: uid('VER'), memberId: anggotaId, stage: 'Verifikasi berkas fisik', decision, examinerId: ctx.actor.id, notes: notes?.trim(), verifiedAt: today(),
  }))
  return ok()
}

// ── Master simpanan & pinjaman ──
const validEffective = (from: string, until?: string) => !!from && (!until || until >= from)

export function saveSimpananType(ctx: OpsCtx, d: Omit<SimpananTypeMaster, 'id'> & { id?: string }): Result<SimpananTypeMaster> {
  if (!d.code.trim() || !d.name.trim()) return fail('Kode dan nama wajib diisi.')
  if (ctx.getState().referensi.savingsTypes.some((t) => t.code.toUpperCase() === d.code.trim().toUpperCase() && t.id !== d.id)) return fail('Kode jenis sudah dipakai.')
  const t = { ...d, id: d.id ?? uid('ST'), code: d.code.trim().toUpperCase(), name: d.name.trim() }
  ctx.dispatch(referensiActions.savingsTypeSaved(t))
  logAudit(ctx, d.id ? 'UPDATE' : 'CREATE', 'SIMPANAN', t.id, `Jenis simpanan ${t.name} ${d.id ? 'diperbarui' : 'ditambahkan'}.`)
  return ok(t)
}

export function saveSimpananRule(ctx: OpsCtx, d: Omit<SimpananRule, 'id' | 'changedBy'> & { id?: string }): Result<SimpananRule> {
  if (!d.savingsTypeId) return fail('Pilih jenis simpanan.')
  if (!validEffective(d.effectiveFrom, d.effectiveUntil)) return fail('Tanggal berlaku tidak valid.')
  if (!((d.defaultAmount ?? 0) > 0)) return fail('Nominal standar harus lebih dari 0.')
  const r: SimpananRule = { ...d, id: d.id ?? uid('SR'), changedBy: ctx.actor.name }
  ctx.dispatch(referensiActions.savingsRuleSaved(r))
  logAudit(ctx, d.id ? 'UPDATE' : 'CREATE', 'SIMPANAN', r.id, `Aturan simpanan ${d.id ? 'diperbarui' : 'dibuat'} (nominal Rp${(r.defaultAmount ?? 0).toLocaleString('id-ID')}). Berlaku untuk transaksi baru.`)
  return ok(r)
}

export function savePinjamanProduct(ctx: OpsCtx, d: Omit<PinjamanProduct, 'id'> & { id?: string }): Result<PinjamanProduct> {
  if (!d.code.trim() || !d.name.trim()) return fail('Kode dan nama wajib diisi.')
  if (ctx.getState().referensi.loanProducts.some((p) => p.code === d.code.trim() && p.id !== d.id)) return fail('Kode produk sudah dipakai.')
  const p = { ...d, id: d.id ?? uid('LP'), code: d.code.trim(), name: d.name.trim() }
  ctx.dispatch(referensiActions.loanProductSaved(p))
  logAudit(ctx, d.id ? 'UPDATE' : 'CREATE', 'PINJAMAN', p.id, `Produk pinjaman ${p.name} ${d.id ? 'diperbarui' : 'ditambahkan'}.`)
  return ok(p)
}

export function savePinjamanRule(ctx: OpsCtx, d: Omit<PinjamanRule, 'id' | 'changedBy'> & { id?: string }): Result<PinjamanRule> {
  if (!d.loanProductId) return fail('Pilih produk pinjaman.')
  if ((d.minimumAmount ?? 0) > (d.maximumAmount ?? Infinity)) return fail('Plafon minimum melebihi maksimum.')
  if ((d.minimumTenorMonths ?? 0) > (d.maximumTenorMonths ?? Infinity)) return fail('Tenor minimum melebihi maksimum.')
  if (!validEffective(d.effectiveFrom, d.effectiveUntil)) return fail('Tanggal berlaku tidak valid.')
  const r: PinjamanRule = { ...d, id: d.id ?? uid('LR'), changedBy: ctx.actor.name }
  ctx.dispatch(referensiActions.loanRuleSaved(r))
  logAudit(ctx, d.id ? 'UPDATE' : 'CREATE', 'PINJAMAN', r.id, `Aturan pinjaman ${d.id ? 'diperbarui' : 'dibuat'}. Perhitungan pinjaman berjalan memakai konstanta config/constants/rules.ts sampai backend terhubung.`)
  return ok(r)
}

export function saveApprovalStep(ctx: OpsCtx, d: Omit<PinjamanApprovalStep, 'id'> & { id?: string }): Result<PinjamanApprovalStep> {
  if (!d.stageName.trim()) return fail('Nama tahap wajib diisi.')
  const s = { ...d, id: d.id ?? uid('AS'), stageName: d.stageName.trim() }
  ctx.dispatch(referensiActions.approvalStepSaved(s))
  logAudit(ctx, d.id ? 'UPDATE' : 'CREATE', 'PINJAMAN', s.id, `Tahap persetujuan ${s.stageName} ${d.id ? 'diperbarui' : 'ditambahkan'}.`)
  return ok(s)
}

// ── Konten & pengaturan ──
export function savePage(ctx: OpsCtx, d: { id?: string; slug: string; title: string }): Result<CmsPage> {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(d.slug)) return fail('Slug hanya huruf kecil, angka, dan tanda hubung.')
  if (!d.title.trim()) return fail('Judul wajib diisi.')
  const pages = ctx.getState().konten.pages
  if (pages.some((p) => p.slug === d.slug && p.id !== d.id)) return fail('Slug sudah dipakai.')
  const old = pages.find((p) => p.id === d.id)
  const page: CmsPage = old
    ? { ...old, slug: d.slug, title: d.title.trim(), updatedBy: ctx.actor.name, updatedAt: nowStamp() }
    : { id: uid('PG'), slug: d.slug, title: d.title.trim(), status: 'DRAFT', createdBy: ctx.actor.name, updatedBy: ctx.actor.name, createdAt: nowStamp(), updatedAt: nowStamp() }
  ctx.dispatch(kontenActions.pageSaved(page))
  logAudit(ctx, old ? 'UPDATE' : 'CREATE', 'KONTEN', page.id, `Halaman ${page.title} ${old ? 'diperbarui' : 'dibuat'}.`)
  return ok(page)
}

export function setPageStatus(ctx: OpsCtx, id: string, status: 'DRAFT' | 'PUBLISHED'): Result<CmsPage> {
  const p = ctx.getState().konten.pages.find((x) => x.id === id)
  if (!p) return fail('Halaman tidak ditemukan.')
  if (status === 'PUBLISHED' && !ctx.getState().konten.blocks.some((b) => b.pageId === id && b.isActive)) return fail('Tambahkan minimal satu blok konten aktif sebelum menerbitkan.')
  const next: CmsPage = { ...p, status, updatedBy: ctx.actor.name, updatedAt: nowStamp(), publishedAt: status === 'PUBLISHED' ? nowStamp() : p.publishedAt }
  ctx.dispatch(kontenActions.pageSaved(next))
  logAudit(ctx, 'UPDATE', 'KONTEN', id, `Halaman ${p.title} ${status === 'PUBLISHED' ? 'diterbitkan' : 'dikembalikan ke draf'}.`)
  return ok(next)
}

export function saveBlock(ctx: OpsCtx, d: Omit<CmsContentBlock, 'id' | 'updatedAt' | 'updatedBy'> & { id?: string }): Result<CmsContentBlock> {
  if (!d.code.trim() || !d.type.trim()) return fail('Kode dan tipe blok wajib diisi.')
  if (ctx.getState().konten.blocks.some((b) => b.pageId === d.pageId && b.code === d.code.trim() && b.id !== d.id)) return fail('Kode blok sudah dipakai pada halaman ini.')
  const b: CmsContentBlock = { ...d, id: d.id ?? uid('BL'), code: d.code.trim(), updatedBy: ctx.actor.name, updatedAt: nowStamp() }
  ctx.dispatch(kontenActions.blockSaved(b))
  logAudit(ctx, d.id ? 'UPDATE' : 'CREATE', 'KONTEN', b.id, `Blok konten ${b.code} ${d.id ? 'diperbarui' : 'ditambahkan'}.`)
  return ok(b)
}

export function removeBlock(ctx: OpsCtx, id: string): Result {
  ctx.dispatch(kontenActions.blockRemoved(id))
  logAudit(ctx, 'DELETE', 'KONTEN', id, 'Blok konten dihapus.')
  return ok()
}

export function addMedia(ctx: OpsCtx, d: { filename: string; mimeType: string; location: string; altText?: string }): Result<CmsMedia> {
  if (!/^(image\/(png|jpe?g|webp|gif|svg\+xml)|application\/pdf)$/.test(d.mimeType)) return fail('Tipe berkas tidak didukung (gambar atau PDF).')
  const m: CmsMedia = { id: uid('MD'), filename: d.filename, location: d.location, mimeType: d.mimeType, altText: d.altText?.trim(), uploadedBy: ctx.actor.name, createdAt: nowStamp() }
  ctx.dispatch(kontenActions.mediaSaved(m))
  logAudit(ctx, 'CREATE', 'KONTEN', m.id, `Media ${d.filename} diunggah.`)
  return ok(m)
}

export function removeMedia(ctx: OpsCtx, id: string): Result {
  ctx.dispatch(kontenActions.mediaRemoved(id))
  logAudit(ctx, 'DELETE', 'KONTEN', id, 'Media dihapus.')
  return ok()
}

export function saveSetting(ctx: OpsCtx, key: string, raw: string): Result<SystemSetting> {
  const old = ctx.getState().konten.settings.find((s) => s.key === key)
  if (!old) return fail('Pengaturan tidak ditemukan.')
  let value: unknown = raw
  if (old.valueType === 'INTEGER') { if (!/^\d+$/.test(raw.trim())) return fail('Harus bilangan bulat tidak negatif.'); value = Number(raw) }
  else if (old.valueType === 'DECIMAL') { const n = Number(raw.replace(',', '.')); if (!Number.isFinite(n) || n < 0) return fail('Harus angka tidak negatif.'); value = n }
  else if (old.valueType === 'BOOLEAN') value = raw === 'true'
  else if (!raw.trim()) return fail('Nilai wajib diisi.')
  const next: SystemSetting = { ...old, value, updatedBy: ctx.actor.name, updatedAt: nowStamp() }
  ctx.dispatch(kontenActions.settingSaved(next))
  logAudit(ctx, 'UPDATE', 'PENGATURAN', old.id, `Pengaturan ${key} diubah.`)
  return ok(next)
}

export function togglePenggunaActive(ctx: OpsCtx, penggunaId: string, isActive: boolean, name: string): Result {
  if (penggunaId === ctx.actor.id) return fail('Anda tidak dapat menonaktifkan akun sendiri.')
  setAccountActive(penggunaId, isActive)
  logAudit(ctx, 'UPDATE', 'PENGGUNA', penggunaId, `Akun ${name} ${isActive ? 'diaktifkan' : 'dinonaktifkan'}.`)
  return ok()
}
