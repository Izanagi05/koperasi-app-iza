import type {
  CmsContentBlock, CmsMedia, CmsPage, LoanApprovalStep, LoanProduct, LoanRule, MemberDocument, SavingsRule, SystemSetting,
} from '../../types/cooperative-modules'
import type { Member } from '../../types'
import type { SavingsTypeMaster } from '../../types/cooperative-extra'
import { masterActions } from '../../store/slices/masterSlice'
import { cmsActions } from '../../store/slices/cmsSlice'
import { cooperativeActions } from '../../store/slices/cooperativeSlice'
import { createAuditLog } from '../cooperativeService'
import { setAccountActive } from '../authService'
import { audit, fail, nowStamp, ok, today, uid, type OpsCtx, type Result } from './context'

// ── Keanggotaan ──
export function updateMemberProfile(ctx: OpsCtx, member: Member): Result<Member> {
  if (!member.fullName.trim()) return fail('Nama lengkap wajib diisi.')
  if (!/^\d{16}$/.test(member.nik)) return fail('NIK harus 16 digit angka.')
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(member.email)) return fail('Format email tidak valid.')
  if (!/^[0-9+\-\s]{8,16}$/.test(member.phone)) return fail('Nomor telepon tidak valid.')
  const dup = ctx.getState().cooperative.members.find((m) => m.nik === member.nik && m.id !== member.id)
  if (dup) return fail('NIK sudah terdaftar pada anggota lain.')
  ctx.dispatch(cooperativeActions.memberUpdated({
    member, audit: createAuditLog(ctx.actor, ctx.role, 'UPDATE', 'ANGGOTA', member.id, `Biodata ${member.fullName} diperbarui.`),
  }))
  return ok(member)
}

export function uploadMemberDocument(ctx: OpsCtx, memberId: string, d: { type: string; filename: string }): Result<MemberDocument> {
  if (!d.filename) return fail('Pilih berkas terlebih dahulu.')
  const doc: MemberDocument = {
    id: uid('DOC'), memberId, type: d.type, fileLocation: d.filename, originalFilename: d.filename, verificationStatus: 'PENDING', uploadedBy: ctx.actor.name,
  }
  ctx.dispatch(masterActions.memberDocumentSaved(doc))
  audit(ctx, 'CREATE', 'ANGGOTA', memberId, `Dokumen ${d.type} (${d.filename}) diunggah.`)
  return ok(doc)
}

export function verifyMemberDocument(ctx: OpsCtx, id: string, status: 'ACCEPTED' | 'REJECTED', notes?: string): Result<MemberDocument> {
  const doc = ctx.getState().master.memberDocuments.find((x) => x.id === id)
  if (!doc) return fail('Dokumen tidak ditemukan.')
  if (status === 'REJECTED' && !notes?.trim()) return fail('Alasan penolakan wajib diisi.')
  const next: MemberDocument = { ...doc, verificationStatus: status, verificationNotes: notes?.trim(), verifiedBy: ctx.actor.name, verifiedAt: today() }
  ctx.dispatch(masterActions.memberDocumentSaved(next))
  audit(ctx, 'VERIFY', 'ANGGOTA', doc.memberId, `Dokumen ${doc.type} ${status === 'ACCEPTED' ? 'diterima' : 'ditolak'}.`)
  return ok(next)
}

export function addStatusHistory(ctx: OpsCtx, memberId: string, previousStatus: string | undefined, nextStatus: string, reason: string): void {
  ctx.dispatch(masterActions.statusHistoryAdded({ id: uid('SH'), memberId, previousStatus, nextStatus, reason, changedBy: ctx.actor.name, createdAt: today() }))
}

export function recordVerification(ctx: OpsCtx, memberId: string, decision: 'APPROVED' | 'REJECTED' | 'REVISION_REQUIRED', notes?: string): Result {
  const docs = ctx.getState().master.memberDocuments.filter((d) => d.memberId === memberId)
  if (decision === 'APPROVED' && docs.some((d) => d.verificationStatus !== 'ACCEPTED')) return fail('Semua dokumen harus berstatus DITERIMA sebelum verifikasi disetujui.')
  if (decision !== 'APPROVED' && !notes?.trim()) return fail('Catatan wajib diisi.')
  ctx.dispatch(masterActions.verificationSaved({
    id: uid('VER'), memberId, stage: 'Verifikasi berkas fisik', decision, examinerId: ctx.actor.id, notes: notes?.trim(), verifiedAt: today(),
  }))
  return ok()
}

// ── Master simpanan & pinjaman ──
const validEffective = (from: string, until?: string) => !!from && (!until || until >= from)

export function saveSavingsType(ctx: OpsCtx, d: Omit<SavingsTypeMaster, 'id'> & { id?: string }): Result<SavingsTypeMaster> {
  if (!d.code.trim() || !d.name.trim()) return fail('Kode dan nama wajib diisi.')
  if (ctx.getState().master.savingsTypes.some((t) => t.code.toUpperCase() === d.code.trim().toUpperCase() && t.id !== d.id)) return fail('Kode jenis sudah dipakai.')
  const t = { ...d, id: d.id ?? uid('ST'), code: d.code.trim().toUpperCase(), name: d.name.trim() }
  ctx.dispatch(masterActions.savingsTypeSaved(t))
  audit(ctx, d.id ? 'UPDATE' : 'CREATE', 'SIMPANAN', t.id, `Jenis simpanan ${t.name} ${d.id ? 'diperbarui' : 'ditambahkan'}.`)
  return ok(t)
}

export function saveSavingsRule(ctx: OpsCtx, d: Omit<SavingsRule, 'id' | 'changedBy'> & { id?: string }): Result<SavingsRule> {
  if (!d.savingsTypeId) return fail('Pilih jenis simpanan.')
  if (!validEffective(d.effectiveFrom, d.effectiveUntil)) return fail('Tanggal berlaku tidak valid.')
  if (!((d.defaultAmount ?? 0) > 0)) return fail('Nominal standar harus lebih dari 0.')
  const r: SavingsRule = { ...d, id: d.id ?? uid('SR'), changedBy: ctx.actor.name }
  ctx.dispatch(masterActions.savingsRuleSaved(r))
  audit(ctx, d.id ? 'UPDATE' : 'CREATE', 'SIMPANAN', r.id, `Aturan simpanan ${d.id ? 'diperbarui' : 'dibuat'} (nominal Rp${(r.defaultAmount ?? 0).toLocaleString('id-ID')}). Berlaku untuk transaksi baru.`)
  return ok(r)
}

export function saveLoanProduct(ctx: OpsCtx, d: Omit<LoanProduct, 'id'> & { id?: string }): Result<LoanProduct> {
  if (!d.code.trim() || !d.name.trim()) return fail('Kode dan nama wajib diisi.')
  if (ctx.getState().master.loanProducts.some((p) => p.code === d.code.trim() && p.id !== d.id)) return fail('Kode produk sudah dipakai.')
  const p = { ...d, id: d.id ?? uid('LP'), code: d.code.trim(), name: d.name.trim() }
  ctx.dispatch(masterActions.loanProductSaved(p))
  audit(ctx, d.id ? 'UPDATE' : 'CREATE', 'PINJAMAN', p.id, `Produk pinjaman ${p.name} ${d.id ? 'diperbarui' : 'ditambahkan'}.`)
  return ok(p)
}

export function saveLoanRule(ctx: OpsCtx, d: Omit<LoanRule, 'id' | 'changedBy'> & { id?: string }): Result<LoanRule> {
  if (!d.loanProductId) return fail('Pilih produk pinjaman.')
  if ((d.minimumAmount ?? 0) > (d.maximumAmount ?? Infinity)) return fail('Plafon minimum melebihi maksimum.')
  if ((d.minimumTenorMonths ?? 0) > (d.maximumTenorMonths ?? Infinity)) return fail('Tenor minimum melebihi maksimum.')
  if (!validEffective(d.effectiveFrom, d.effectiveUntil)) return fail('Tanggal berlaku tidak valid.')
  const r: LoanRule = { ...d, id: d.id ?? uid('LR'), changedBy: ctx.actor.name }
  ctx.dispatch(masterActions.loanRuleSaved(r))
  audit(ctx, d.id ? 'UPDATE' : 'CREATE', 'PINJAMAN', r.id, `Aturan pinjaman ${d.id ? 'diperbarui' : 'dibuat'}. Perhitungan pinjaman berjalan memakai konstanta config/constants/rules.ts sampai backend terhubung.`)
  return ok(r)
}

export function saveApprovalStep(ctx: OpsCtx, d: Omit<LoanApprovalStep, 'id'> & { id?: string }): Result<LoanApprovalStep> {
  if (!d.stageName.trim()) return fail('Nama tahap wajib diisi.')
  const s = { ...d, id: d.id ?? uid('AS'), stageName: d.stageName.trim() }
  ctx.dispatch(masterActions.approvalStepSaved(s))
  audit(ctx, d.id ? 'UPDATE' : 'CREATE', 'PINJAMAN', s.id, `Tahap persetujuan ${s.stageName} ${d.id ? 'diperbarui' : 'ditambahkan'}.`)
  return ok(s)
}

// ── Konten & pengaturan ──
export function savePage(ctx: OpsCtx, d: { id?: string; slug: string; title: string }): Result<CmsPage> {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(d.slug)) return fail('Slug hanya huruf kecil, angka, dan tanda hubung.')
  if (!d.title.trim()) return fail('Judul wajib diisi.')
  const pages = ctx.getState().cms.pages
  if (pages.some((p) => p.slug === d.slug && p.id !== d.id)) return fail('Slug sudah dipakai.')
  const old = pages.find((p) => p.id === d.id)
  const page: CmsPage = old
    ? { ...old, slug: d.slug, title: d.title.trim(), updatedBy: ctx.actor.name, updatedAt: nowStamp() }
    : { id: uid('PG'), slug: d.slug, title: d.title.trim(), status: 'DRAFT', createdBy: ctx.actor.name, updatedBy: ctx.actor.name, createdAt: nowStamp(), updatedAt: nowStamp() }
  ctx.dispatch(cmsActions.pageSaved(page))
  audit(ctx, old ? 'UPDATE' : 'CREATE', 'KONTEN', page.id, `Halaman ${page.title} ${old ? 'diperbarui' : 'dibuat'}.`)
  return ok(page)
}

export function setPageStatus(ctx: OpsCtx, id: string, status: 'DRAFT' | 'PUBLISHED'): Result<CmsPage> {
  const p = ctx.getState().cms.pages.find((x) => x.id === id)
  if (!p) return fail('Halaman tidak ditemukan.')
  if (status === 'PUBLISHED' && !ctx.getState().cms.blocks.some((b) => b.pageId === id && b.isActive)) return fail('Tambahkan minimal satu blok konten aktif sebelum menerbitkan.')
  const next: CmsPage = { ...p, status, updatedBy: ctx.actor.name, updatedAt: nowStamp(), publishedAt: status === 'PUBLISHED' ? nowStamp() : p.publishedAt }
  ctx.dispatch(cmsActions.pageSaved(next))
  audit(ctx, 'UPDATE', 'KONTEN', id, `Halaman ${p.title} ${status === 'PUBLISHED' ? 'diterbitkan' : 'dikembalikan ke draf'}.`)
  return ok(next)
}

export function saveBlock(ctx: OpsCtx, d: Omit<CmsContentBlock, 'id' | 'updatedAt' | 'updatedBy'> & { id?: string }): Result<CmsContentBlock> {
  if (!d.code.trim() || !d.type.trim()) return fail('Kode dan tipe blok wajib diisi.')
  if (ctx.getState().cms.blocks.some((b) => b.pageId === d.pageId && b.code === d.code.trim() && b.id !== d.id)) return fail('Kode blok sudah dipakai pada halaman ini.')
  const b: CmsContentBlock = { ...d, id: d.id ?? uid('BL'), code: d.code.trim(), updatedBy: ctx.actor.name, updatedAt: nowStamp() }
  ctx.dispatch(cmsActions.blockSaved(b))
  audit(ctx, d.id ? 'UPDATE' : 'CREATE', 'KONTEN', b.id, `Blok konten ${b.code} ${d.id ? 'diperbarui' : 'ditambahkan'}.`)
  return ok(b)
}

export function removeBlock(ctx: OpsCtx, id: string): Result {
  ctx.dispatch(cmsActions.blockRemoved(id))
  audit(ctx, 'DELETE', 'KONTEN', id, 'Blok konten dihapus.')
  return ok()
}

export function addMedia(ctx: OpsCtx, d: { filename: string; mimeType: string; location: string; altText?: string }): Result<CmsMedia> {
  if (!/^(image\/(png|jpe?g|webp|gif|svg\+xml)|application\/pdf)$/.test(d.mimeType)) return fail('Tipe berkas tidak didukung (gambar atau PDF).')
  const m: CmsMedia = { id: uid('MD'), filename: d.filename, location: d.location, mimeType: d.mimeType, altText: d.altText?.trim(), uploadedBy: ctx.actor.name, createdAt: nowStamp() }
  ctx.dispatch(cmsActions.mediaSaved(m))
  audit(ctx, 'CREATE', 'KONTEN', m.id, `Media ${d.filename} diunggah.`)
  return ok(m)
}

export function removeMedia(ctx: OpsCtx, id: string): Result {
  ctx.dispatch(cmsActions.mediaRemoved(id))
  audit(ctx, 'DELETE', 'KONTEN', id, 'Media dihapus.')
  return ok()
}

export function saveSetting(ctx: OpsCtx, key: string, raw: string): Result<SystemSetting> {
  const old = ctx.getState().cms.settings.find((s) => s.key === key)
  if (!old) return fail('Pengaturan tidak ditemukan.')
  let value: unknown = raw
  if (old.valueType === 'INTEGER') { if (!/^\d+$/.test(raw.trim())) return fail('Harus bilangan bulat tidak negatif.'); value = Number(raw) }
  else if (old.valueType === 'DECIMAL') { const n = Number(raw.replace(',', '.')); if (!Number.isFinite(n) || n < 0) return fail('Harus angka tidak negatif.'); value = n }
  else if (old.valueType === 'BOOLEAN') value = raw === 'true'
  else if (!raw.trim()) return fail('Nilai wajib diisi.')
  const next: SystemSetting = { ...old, value, updatedBy: ctx.actor.name, updatedAt: nowStamp() }
  ctx.dispatch(cmsActions.settingSaved(next))
  audit(ctx, 'UPDATE', 'PENGATURAN', old.id, `Pengaturan ${key} diubah.`)
  return ok(next)
}

export function toggleUserActive(ctx: OpsCtx, userId: string, isActive: boolean, name: string): Result {
  if (userId === ctx.actor.id) return fail('Anda tidak dapat menonaktifkan akun sendiri.')
  setAccountActive(userId, isActive)
  audit(ctx, 'UPDATE', 'PENGGUNA', userId, `Akun ${name} ${isActive ? 'diaktifkan' : 'dinonaktifkan'}.`)
  return ok()
}
