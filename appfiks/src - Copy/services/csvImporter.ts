import { Member, CashTransaction } from '../types'

/**
 * Downloads a CSV string as a file in the browser with UTF-8 BOM
 * for perfect Microsoft Excel compatibility in Indonesian locale.
 */
export function downloadCsvFile(filename: string, content: string) {
  const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.setAttribute('href', url)
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/**
 * Generates and downloads template CSV for existing members
 */
export function downloadMemberTemplateCsv() {
  const headers = [
    'NomorAnggota',
    'NamaLengkap',
    'NIK',
    'Email',
    'NoHP',
    'Alamat',
    'Pekerjaan',
    'TanggalLahir',
    'TempatLahir',
    'JenisKelamin',
    'StatusSimpananPokok',
    'NominalSimpananPokok',
  ].join(',')

  const sampleRows = [
    'ANG-2023-001,Bambang Pamungkas,3171012345670001,bambang@email.com,081234567890,"Jl. Merdeka No. 12, Jakarta",Pedagang,1980-05-10,Jakarta,Laki-laki,FULL,1000000',
    'ANG-2023-002,Sri Wahyuni,3171012345670002,sri@email.com,081298765432,"Jl. Melati No. 4, Bandung",PNS,1985-08-20,Bandung,Perempuan,PARTIAL_500K,500000',
  ].join('\n')

  downloadCsvFile('template_anggota_lama_koperasi.csv', `${headers}\n${sampleRows}`)
}

/**
 * Generates and downloads template CSV for initial cash/bank balance
 */
export function downloadCashTemplateCsv() {
  const headers = ['Tanggal', 'Kategori', 'Tipe', 'Nominal', 'Keterangan', 'SumberDana'].join(',')
  const sampleRows = [
    '2026-01-01,SALDO_AWAL,INCOME,25000000,Saldo Kas Fisik Brankas Awal Mitra Koperasi,KAS_TUNAI',
    '2026-01-01,SALDO_AWAL,INCOME,75000000,Saldo Rekening Bank Mandiri Operasional Mitra,BANK',
  ].join('\n')

  downloadCsvFile('template_kas_awal_mitra.csv', `${headers}\n${sampleRows}`)
}

/**
 * Parse a CSV line taking quotes into account
 */
function parseCsvLine(line: string): string[] {
  const result: string[] = []
  let cur = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const char = line[i]
    if (char === '"') {
      inQuotes = !inQuotes
    } else if (char === ',' && !inQuotes) {
      result.push(cur.trim())
      cur = ''
    } else {
      cur += char
    }
  }
  result.push(cur.trim())
  return result
}

/**
 * Parses existing member CSV data
 */
export function parseMemberCsv(csvContent: string): {
  success: boolean
  members: Partial<Member>[]
  errors: string[]
} {
  const lines = csvContent.split(/\r?\n/).filter((l) => l.trim().length > 0)
  if (lines.length < 2) {
    return { success: false, members: [], errors: ['File CSV kosong atau tidak memiliki baris data.'] }
  }

  const errors: string[] = []
  const parsedMembers: Partial<Member>[] = []

  // Skip header line 0
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i])
    if (cols.length < 5) {
      errors.push(`Baris ${i + 1}: Format kolom tidak lengkap (minimal 5 kolom).`)
      continue
    }

    const [
      nomorAnggota,
      namaLengkap,
      nik,
      email,
      noHp,
      alamat = 'Alamat Mitra',
      pekerjaan = 'Wiraswasta',
      tanggalLahir = '1990-01-01',
      tempatLahir = 'Jakarta',
      jenisKelamin = 'Laki-laki',
      statusSP = 'FULL',
      nominalSP = '1000000',
    ] = cols

    if (!namaLengkap || !nik) {
      errors.push(`Baris ${i + 1}: Nama lengkap dan NIK wajib diisi.`)
      continue
    }

    const paidAmount = Number(nominalSP.replace(/\D/g, '')) || (statusSP === 'FULL' ? 1000000 : 500000)
    const isUnlocked = paidAmount >= 500000
    const spStatus = paidAmount >= 1000000 ? 'PAID_FULL' : isUnlocked ? 'PARTIAL_500K' : 'UNPAID'

    parsedMembers.push({
      memberNumber: nomorAnggota || `ANG-LAMA-${String(i).padStart(3, '0')}`,
      fullName: namaLengkap,
      nik: nik.replace(/\D/g, ''),
      email: email || `anggota${i}@koperasibina.id`,
      phone: noHp || '081200000000',
      address: alamat,
      occupation: pekerjaan,
      birthDate: tanggalLahir,
      birthPlace: tempatLahir,
      gender: jenisKelamin === 'Perempuan' ? 'Perempuan' : jenisKelamin === 'Lainnya' ? 'Lainnya' : 'Laki-laki',
      status: 'ACTIVE',
      simpananPokokPaid: paidAmount >= 1000000,
      simpananPokokPaidAmount: paidAmount,
      simpananPokokStatus: spStatus,
      isLoanFeatureUnlocked: isUnlocked,
      isLegacyMember: true,
      registrationDate: new Date().toISOString().split('T')[0],
      verifiedAt: new Date().toISOString().split('T')[0],
      verifiedBy: 'Sistem Migrasi Mitra',
    })
  }

  return {
    success: errors.length === 0,
    members: parsedMembers,
    errors,
  }
}

/**
 * Parses initial cash CSV data
 */
export function parseCashCsv(csvContent: string): {
  success: boolean
  transactions: Partial<CashTransaction>[]
  errors: string[]
} {
  const lines = csvContent.split(/\r?\n/).filter((l) => l.trim().length > 0)
  if (lines.length < 2) {
    return { success: false, transactions: [], errors: ['File CSV kas kosong.'] }
  }

  const errors: string[] = []
  const parsedCash: Partial<CashTransaction>[] = []

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i])
    if (cols.length < 4) {
      errors.push(`Baris ${i + 1}: Format kolom kas tidak lengkap.`)
      continue
    }

    const [tanggal, kategori, tipe, nominal, keterangan = 'Saldo Awal Mitra', sumberDana = 'KAS_TUNAI'] = cols
    const amount = Number(nominal.replace(/\D/g, ''))
    if (!amount || isNaN(amount)) {
      errors.push(`Baris ${i + 1}: Nominal tidak valid.`)
      continue
    }

    parsedCash.push({
      date: tanggal || new Date().toISOString().split('T')[0],
      category: kategori as any || 'SALDO_AWAL',
      type: (tipe?.toUpperCase() === 'EXPENSE' ? 'EXPENSE' : 'INCOME') as any,
      amount,
      description: keterangan,
      fundSource: sumberDana === 'BANK' ? 'BANK' : 'KAS_TUNAI',
      recordedBy: 'Sistem Migrasi Kas Mitra',
    })
  }

  return {
    success: errors.length === 0,
    transactions: parsedCash,
    errors,
  }
}
