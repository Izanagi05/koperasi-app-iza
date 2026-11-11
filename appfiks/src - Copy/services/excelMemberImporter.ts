import * as XLSX from 'xlsx'

export interface RawMemberExcelRow {
  nomorAnggota?: string
  namaLengkap: string
  nik: string
  noHp?: string
  email?: string
  alamat?: string
  pekerjaan?: string
  jenisKelamin?: 'Laki-laki' | 'Perempuan' | 'Lainnya'
  tanggalLahir?: string
  tempatLahir?: string
  tanggalBergabung?: string
  simpananPokok: number
  simpananWajib: number
  simpananSukarela: number
  metodePenyetoran: 'KAS_TUNAI' | 'BANK'
  keterangan?: string
}

export interface ParsedMemberRow extends RawMemberExcelRow {
  rowNumber: number
  status: 'valid' | 'warning' | 'error'
  validationNotes: string[]
}

export interface SpreadsheetParseResult {
  rows: ParsedMemberRow[]
  validCount: number
  warningCount: number
  errorCount: number
  totalSimpananPokok: number
  totalSimpananWajib: number
  totalSimpananSukarela: number
  totalAllSavings: number
  fileName: string
}

/**
 * Normalizes string keys by lowering case, removing spaces, underscores, and dashes
 */
function normalizeKey(str: string): string {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

/**
 * Cleans numerical currency string (e.g. "Rp 1.000.000", "500,000", 1000000)
 */
function parseCleanNumber(val: any, fallback = 0): number {
  if (val === undefined || val === null || val === '') return fallback
  if (typeof val === 'number') return isNaN(val) ? fallback : Math.max(0, val)

  const str = String(val).trim()
  // Check if negative
  const isNegative = str.startsWith('-')
  // Strip everything except digits and dot/comma
  const cleanStr = str.replace(/[^0-9]/g, '')
  if (!cleanStr) return fallback
  const num = parseInt(cleanStr, 10)
  return isNegative ? -num : num
}

/**
 * Restores large numbers like NIK that Excel might format in scientific notation or float
 */
function cleanNikString(val: any): string {
  if (val === undefined || val === null) return ''
  const str = String(val).trim()
  if (str.includes('e') || str.includes('E') || str.includes('+')) {
    try {
      const num = Number(str)
      if (!isNaN(num)) {
        return BigInt(Math.floor(num)).toString()
      }
    } catch {}
  }
  return str.replace(/\D/g, '')
}

/**
 * Normalizes phone numbers
 */
function cleanPhoneString(val: any): string {
  if (!val) return ''
  let str = String(val).trim().replace(/[^\d+]/g, '')
  if (str.startsWith('62')) {
    str = '0' + str.slice(2)
  }
  return str
}

/**
 * Normalizes dates to YYYY-MM-DD
 */
function cleanDateString(val: any, defaultDate?: string): string {
  const fallback = defaultDate || new Date().toISOString().split('T')[0]
  if (!val) return fallback

  if (val instanceof Date && !isNaN(val.getTime())) {
    return val.toISOString().split('T')[0]
  }

  // If Excel serial number (e.g. 44927)
  if (typeof val === 'number') {
    try {
      const dateObj = new Date((val - (25567 + 2)) * 86400 * 1000)
      if (!isNaN(dateObj.getTime())) {
        return dateObj.toISOString().split('T')[0]
      }
    } catch {}
  }

  const str = String(val).trim()
  // Pattern YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str

  // Pattern DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/)
  if (dmyMatch) {
    const [, d, m, y] = dmyMatch
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`
  }

  return fallback
}

/**
 * Generates and downloads official Excel template with sample data
 */
export function downloadMemberExcelTemplate(format: 'xlsx' | 'csv' = 'xlsx') {
  const headers = [
    'Nomor_Anggota',
    'Nama_Lengkap',
    'NIK',
    'No_HP',
    'Email',
    'Alamat',
    'Pekerjaan',
    'Jenis_Kelamin',
    'Tanggal_Lahir',
    'Tempat_Lahir',
    'Tanggal_Bergabung',
    'Simpanan_Pokok',
    'Simpanan_Wajib',
    'Simpanan_Sukarela',
    'Metode_Penyetoran',
    'Keterangan',
  ]

  const sampleRows = [
    [
      'AGT-HIST-001',
      'H. Bambang Pamungkas',
      '3171012345670001',
      '081234567890',
      'bambang.p@email.com',
      'Jl. Pahlawan No. 12, Indramayu',
      'Wiraswasta / Toko Sembako',
      'Laki-laki',
      '1982-05-14',
      'Indramayu',
      '2023-01-10',
      1000000,
      600000,
      250000,
      'BANK',
      'Anggota lama buku fisik lunas penuh',
    ],
    [
      'AGT-HIST-002',
      'Hj. Siti Masitoh',
      '3212015509880002',
      '085698765432',
      'siti.masitoh@yahoo.com',
      'Desa Karanganyar Blok C No. 04',
      'Pedagang Pasar / PMI Purna',
      'Perempuan',
      '1988-09-15',
      'Indramayu',
      '2023-03-20',
      500000,
      350000,
      0,
      'KAS_TUNAI',
      'Simpanan Pokok setoran awal 50%',
    ],
    [
      'AGT-HIST-003',
      'Drs. H. Agus Supriyadi',
      '3212021102750003',
      '081311223344',
      'agus.supriyadi@gmail.com',
      'Jl. Jendral Sudirman No. 88, Indramayu',
      'PNS / Tenaga Pendidik',
      'Laki-laki',
      '1975-02-11',
      'Cirebon',
      '2022-11-05',
      1000000,
      1200000,
      500000,
      'BANK',
      'Anggota pendiri perintis koperasi',
    ],
  ]

  if (format === 'csv') {
    // Generate CSV with UTF-8 BOM
    const csvContent =
      '\uFEFF' +
      [
        headers.join(','),
        ...sampleRows.map((row) =>
          row
            .map((val) => {
              const str = String(val)
              return str.includes(',') || str.includes('"') || str.includes('\n')
                ? `"${str.replace(/"/g, '""')}"`
                : str
            })
            .join(',')
        ),
      ].join('\r\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'Template_Impor_Anggota_Lama_Koperasi.csv'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    return
  }

  // Generate XLSX
  const wb = XLSX.utils.book_new()
  const dataAOA = [headers, ...sampleRows]
  const ws = XLSX.utils.aoa_to_sheet(dataAOA)

  // Configure column widths
  ws['!cols'] = [
    { wch: 16 }, // Nomor_Anggota
    { wch: 25 }, // Nama_Lengkap
    { wch: 20 }, // NIK
    { wch: 15 }, // No_HP
    { wch: 24 }, // Email
    { wch: 32 }, // Alamat
    { wch: 24 }, // Pekerjaan
    { wch: 14 }, // Jenis_Kelamin
    { wch: 14 }, // Tanggal_Lahir
    { wch: 16 }, // Tempat_Lahir
    { wch: 18 }, // Tanggal_Bergabung
    { wch: 16 }, // Simpanan_Pokok
    { wch: 16 }, // Simpanan_Wajib
    { wch: 18 }, // Simpanan_Sukarela
    { wch: 18 }, // Metode_Penyetoran
    { wch: 35 }, // Keterangan
  ]

  XLSX.utils.book_append_sheet(wb, ws, 'Template Anggota')
  XLSX.writeFile(wb, 'Template_Impor_Anggota_Lama_Koperasi.xlsx')
}

/**
 * Parses an Excel or CSV file from the browser File object
 */
export async function parseMemberSpreadsheet(file: File): Promise<SpreadsheetParseResult> {
  const buffer = await file.arrayBuffer()
  const wb = XLSX.read(buffer, {
    type: 'array',
    cellDates: true,
  })

  const sheetName = wb.SheetNames[0]
  if (!sheetName) {
    throw new Error('Berkas spreadsheet tidak memiliki lembar kerja (worksheet).')
  }

  const sheet = wb.Sheets[sheetName]
  const rowsRaw: any[][] = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: '',
  })

  if (!rowsRaw || rowsRaw.length < 2) {
    throw new Error('Berkas spreadsheet kosong atau tidak berisi baris data anggota.')
  }

  // Map header row
  const headerRow = rowsRaw[0].map((h) => String(h || '').trim())
  const keyMap: Record<string, number> = {}

  headerRow.forEach((colName, index) => {
    const norm = normalizeKey(colName)

    if (
      norm.includes('nomoranggota') ||
      norm.includes('noanggota') ||
      norm.includes('kodeanggota') ||
      norm.includes('membernumber')
    ) {
      keyMap['nomorAnggota'] = index
    } else if (
      norm.includes('namalengkap') ||
      norm.includes('fullname') ||
      norm === 'nama' ||
      norm.includes('membername')
    ) {
      keyMap['namaLengkap'] = index
    } else if (norm.includes('nik') || norm.includes('noktp') || norm.includes('ktp') || norm.includes('identitas')) {
      keyMap['nik'] = index
    } else if (norm.includes('nohp') || norm.includes('telepon') || norm.includes('phone') || norm.includes('wa') || norm.includes('whatsapp')) {
      keyMap['noHp'] = index
    } else if (norm.includes('email') || norm.includes('surel')) {
      keyMap['email'] = index
    } else if (norm.includes('alamat') || norm.includes('domisili') || norm.includes('address')) {
      keyMap['alamat'] = index
    } else if (norm.includes('pekerjaan') || norm.includes('profesi') || norm.includes('occupation')) {
      keyMap['pekerjaan'] = index
    } else if (norm.includes('jeniskelamin') || norm.includes('gender') || norm === 'jk') {
      keyMap['jenisKelamin'] = index
    } else if (norm.includes('tanggallahir') || norm.includes('tgllahir') || norm.includes('birthdate')) {
      keyMap['tanggalLahir'] = index
    } else if (norm.includes('tempatlahir') || norm.includes('birthplace')) {
      keyMap['tempatLahir'] = index
    } else if (
      norm.includes('tanggalbergabung') ||
      norm.includes('tglbergabung') ||
      norm.includes('tanggaldaftar') ||
      norm.includes('joindate')
    ) {
      keyMap['tanggalBergabung'] = index
    } else if (
      norm.includes('simpananpokok') ||
      norm.includes('pokok') ||
      norm === 'sp' ||
      norm.includes('nominalsp')
    ) {
      keyMap['simpananPokok'] = index
    } else if (
      norm.includes('simpananwajib') ||
      norm.includes('wajib') ||
      norm === 'sw' ||
      norm.includes('totalsw') ||
      norm.includes('iuranwajib')
    ) {
      keyMap['simpananWajib'] = index
    } else if (norm.includes('simpanansukarela') || norm.includes('sukarela') || norm === 'ss') {
      keyMap['simpananSukarela'] = index
    } else if (norm.includes('metodepenyetoran') || norm.includes('metode') || norm.includes('sumberdana') || norm.includes('sumber')) {
      keyMap['metodePenyetoran'] = index
    } else if (norm.includes('keterangan') || norm.includes('catatan') || norm.includes('notes')) {
      keyMap['keterangan'] = index
    }
  })

  // Ensure mandatory minimum columns are detected
  if (keyMap['namaLengkap'] === undefined || keyMap['nik'] === undefined) {
    throw new Error(
      'Format kolom tidak sesuai. Kolom "Nama_Lengkap" dan "NIK" wajib ada di baris pertama spreadsheet.'
    )
  }

  const parsedRows: ParsedMemberRow[] = []
  const seenNiks = new Set<string>()

  let totalSimpananPokok = 0
  let totalSimpananWajib = 0
  let totalSimpananSukarela = 0

  for (let r = 1; r < rowsRaw.length; r++) {
    const row = rowsRaw[r]
    // Check if empty row
    if (!row || row.every((cell) => cell === '' || cell === null || cell === undefined)) {
      continue
    }

    const rowNumber = r + 1
    const validationNotes: string[] = []
    let status: 'valid' | 'warning' | 'error' = 'valid'

    const rawName = row[keyMap['namaLengkap']]
    const namaLengkap = String(rawName || '').trim()

    const rawNik = row[keyMap['nik']]
    const nik = cleanNikString(rawNik)

    // Check Name
    if (!namaLengkap) {
      status = 'error'
      validationNotes.push('Nama lengkap kosong.')
    }

    // Check NIK
    if (!nik) {
      status = 'error'
      validationNotes.push('NIK kosong.')
    } else if (nik.length !== 16) {
      if (status !== 'error') status = 'warning'
      validationNotes.push(`Panjang NIK ${nik.length} digit (standar 16 digit).`)
    }

    if (nik && seenNiks.has(nik)) {
      if (status !== 'error') status = 'warning'
      validationNotes.push('NIK duplikat di berkas impor ini.')
    } else if (nik) {
      seenNiks.add(nik)
    }

    const nomorAnggota = keyMap['nomorAnggota'] !== undefined ? String(row[keyMap['nomorAnggota']] || '').trim() : ''
    const noHp = keyMap['noHp'] !== undefined ? cleanPhoneString(row[keyMap['noHp']]) : ''
    const email = keyMap['email'] !== undefined ? String(row[keyMap['email']] || '').trim() : ''
    const alamat = keyMap['alamat'] !== undefined ? String(row[keyMap['alamat']] || '').trim() : 'Kabupaten Indramayu'
    const pekerjaan = keyMap['pekerjaan'] !== undefined ? String(row[keyMap['pekerjaan']] || '').trim() : 'Wiraswasta'

    // Gender
    let jenisKelamin: 'Laki-laki' | 'Perempuan' | 'Lainnya' = 'Laki-laki'
    if (keyMap['jenisKelamin'] !== undefined) {
      const jkStr = String(row[keyMap['jenisKelamin']] || '').toLowerCase()
      if (jkStr.includes('perempuan') || jkStr.includes('wanita') || jkStr === 'p' || jkStr === 'f') {
        jenisKelamin = 'Perempuan'
      } else if (jkStr.includes('lain')) {
        jenisKelamin = 'Lainnya'
      }
    }

    const tanggalLahir = keyMap['tanggalLahir'] !== undefined ? cleanDateString(row[keyMap['tanggalLahir']], '1985-01-01') : '1985-01-01'
    const tempatLahir = keyMap['tempatLahir'] !== undefined ? String(row[keyMap['tempatLahir']] || '').trim() || 'Indramayu' : 'Indramayu'
    const tanggalBergabung = keyMap['tanggalBergabung'] !== undefined ? cleanDateString(row[keyMap['tanggalBergabung']]) : new Date().toISOString().split('T')[0]

    // Simpanan Pokok: default 1.000.000 if not filled
    let simpananPokok = 1_000_000
    if (keyMap['simpananPokok'] !== undefined) {
      const spParsed = parseCleanNumber(row[keyMap['simpananPokok']], 1_000_000)
      simpananPokok = spParsed
    }

    // Simpanan Wajib: default 0 if not filled
    let simpananWajib = 0
    if (keyMap['simpananWajib'] !== undefined) {
      simpananWajib = parseCleanNumber(row[keyMap['simpananWajib']], 0)
    }

    // Simpanan Sukarela: default 0
    let simpananSukarela = 0
    if (keyMap['simpananSukarela'] !== undefined) {
      simpananSukarela = parseCleanNumber(row[keyMap['simpananSukarela']], 0)
    }

    // Metode Penyetoran
    let metodePenyetoran: 'KAS_TUNAI' | 'BANK' = 'BANK'
    if (keyMap['metodePenyetoran'] !== undefined) {
      const metStr = String(row[keyMap['metodePenyetoran']] || '').toLowerCase()
      if (metStr.includes('tunai') || metStr.includes('kas') || metStr.includes('cash')) {
        metodePenyetoran = 'KAS_TUNAI'
      }
    }

    const keterangan = keyMap['keterangan'] !== undefined ? String(row[keyMap['keterangan']] || '').trim() : ''

    if (status !== 'error') {
      totalSimpananPokok += simpananPokok
      totalSimpananWajib += simpananWajib
      totalSimpananSukarela += simpananSukarela
    }

    parsedRows.push({
      rowNumber,
      status,
      validationNotes,
      nomorAnggota: nomorAnggota || undefined,
      namaLengkap,
      nik,
      noHp,
      email,
      alamat,
      pekerjaan,
      jenisKelamin,
      tanggalLahir,
      tempatLahir,
      tanggalBergabung,
      simpananPokok,
      simpananWajib,
      simpananSukarela,
      metodePenyetoran,
      keterangan,
    })
  }

  const validCount = parsedRows.filter((r) => r.status === 'valid').length
  const warningCount = parsedRows.filter((r) => r.status === 'warning').length
  const errorCount = parsedRows.filter((r) => r.status === 'error').length

  return {
    rows: parsedRows,
    validCount,
    warningCount,
    errorCount,
    totalSimpananPokok,
    totalSimpananWajib,
    totalSimpananSukarela,
    totalAllSavings: totalSimpananPokok + totalSimpananWajib + totalSimpananSukarela,
    fileName: file.name,
  }
}
