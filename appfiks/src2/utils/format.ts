export const rp = (n: number): string => `${n < 0 ? '-' : ''}Rp${Math.abs(Math.round(n)).toLocaleString('id-ID')}`
export const num = (n: number): string => n.toLocaleString('id-ID')
export const fmtDate = (d?: string): string => {
  if (!d) return '-'
  const date = new Date(d.length <= 10 ? `${d}T00:00:00` : d.replace(' ', 'T'))
  return Number.isNaN(date.getTime()) ? d : date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
}
export const todayStr = (): string => new Date().toISOString().slice(0, 10)
export const toNumber = (v: string): number => {
  const n = Number(v.replace(/[^\d.-]/g, ''))
  return Number.isFinite(n) ? n : 0
}
/** Unduh data tabel sebagai CSV (dibuka Excel). */
export function downloadCsv(filename: string, rows: Array<Array<string | number>>): void {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`
  const blob = new Blob(['\ufeff' + rows.map((r) => r.map(esc).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
