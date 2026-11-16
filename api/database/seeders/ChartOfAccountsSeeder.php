<?php

namespace Database\Seeders;

use App\Models\Akuntansi\AccountingAccount;
use Illuminate\Database\Seeder;

class ChartOfAccountsSeeder extends Seeder
{
    /**
     * Bagan akun awal mengikuti kode akun yang sudah dipakai oleh
     * src/services/accountingEngine.ts dan src/data/seedLedger.ts.
     * Seeder hanya menambah akun yang belum ada; akun yang telah disesuaikan
     * pengurus tidak ditimpa saat seeder dijalankan kembali.
     */
    public function run(): void
    {
        $accounts = [
            ['1101', 'Kas Tunai', 'ASSET', 'Kas & Bank', 'DEBIT', 'BALANCE_SHEET'],
            ['1102', 'Bank', 'ASSET', 'Kas & Bank', 'DEBIT', 'BALANCE_SHEET'],
            ['1201', 'Piutang Pinjaman Anggota', 'ASSET', 'Piutang', 'DEBIT', 'BALANCE_SHEET'],
            ['1301', 'Persediaan Barang Dagangan', 'ASSET', 'Persediaan', 'DEBIT', 'BALANCE_SHEET'],
            ['1401', 'Inventaris Kantor', 'ASSET', 'Aset Tetap', 'DEBIT', 'BALANCE_SHEET'],
            ['1402', 'Akumulasi Penyusutan Inventaris', 'ASSET', 'Aset Tetap', 'CREDIT', 'BALANCE_SHEET'],
            ['2101', 'Hutang Hak SHU Anggota', 'LIABILITY', 'Kewajiban Jangka Pendek', 'CREDIT', 'BALANCE_SHEET'],
            ['2102', 'Hutang Pajak Dipotong', 'LIABILITY', 'Kewajiban Jangka Pendek', 'CREDIT', 'BALANCE_SHEET'],
            ['2103', 'Simpanan Sukarela & Berjangka', 'LIABILITY', 'Simpanan Anggota', 'CREDIT', 'BALANCE_SHEET'],
            ['3101', 'Simpanan Pokok', 'EQUITY', 'Modal Sendiri', 'CREDIT', 'BALANCE_SHEET'],
            ['3102', 'Simpanan Wajib', 'EQUITY', 'Modal Sendiri', 'CREDIT', 'BALANCE_SHEET'],
            ['3201', 'Cadangan Umum & Modal Awal', 'EQUITY', 'Modal Sendiri', 'CREDIT', 'BALANCE_SHEET'],
            ['3301', 'Dana Pendidikan', 'EQUITY', 'Dana-dana', 'CREDIT', 'BALANCE_SHEET'],
            ['3302', 'Dana Sosial', 'EQUITY', 'Dana-dana', 'CREDIT', 'BALANCE_SHEET'],
            ['3303', 'Dana Pembangunan Wilker', 'EQUITY', 'Dana-dana', 'CREDIT', 'BALANCE_SHEET'],
            ['3401', 'SHU Tahun Berjalan', 'EQUITY', 'Modal Sendiri', 'CREDIT', 'BALANCE_SHEET'],
            ['4101', 'Penjualan Barang', 'REVENUE', 'Pendapatan Usaha', 'CREDIT', 'PHU'],
            ['4201', 'Pendapatan Jasa Pinjaman', 'REVENUE', 'Pendapatan Jasa Simpan Pinjam', 'CREDIT', 'PHU'],
            ['4202', 'Pendapatan Bunga Bank', 'REVENUE', 'Pendapatan Lain', 'CREDIT', 'PHU'],
            ['5101', 'Harga Pokok Penjualan', 'EXPENSE', 'Harga Pokok', 'DEBIT', 'PHU'],
            ['6101', 'Biaya Admin Bank', 'EXPENSE', 'Beban Usaha', 'DEBIT', 'PHU'],
            ['6102', 'Biaya Transportasi', 'EXPENSE', 'Beban Usaha', 'DEBIT', 'PHU'],
            ['6103', 'Biaya ATK', 'EXPENSE', 'Beban Usaha', 'DEBIT', 'PHU'],
            ['6104', 'Biaya Honor Karyawan', 'EXPENSE', 'Beban Usaha', 'DEBIT', 'PHU'],
            ['6105', 'Biaya Legalitas', 'EXPENSE', 'Beban Usaha', 'DEBIT', 'PHU'],
            ['6106', 'Beban Rapat', 'EXPENSE', 'Beban Usaha', 'DEBIT', 'PHU'],
            ['6107', 'Biaya Sewa', 'EXPENSE', 'Beban Usaha', 'DEBIT', 'PHU'],
            ['6108', 'Beban Penyusutan Peralatan', 'EXPENSE', 'Beban Usaha', 'DEBIT', 'PHU'],
            ['7101', 'Pajak Penghasilan', 'EXPENSE', 'Pajak', 'DEBIT', 'PHU'],
        ];

        foreach ($accounts as [$code, $name, $type, $group, $normalBalance, $reportPosition]) {
            AccountingAccount::query()->firstOrCreate(
                ['code' => $code],
                [
                    'name' => $name,
                    'type' => $type,
                    'account_group' => $group,
                    'report_position' => $reportPosition,
                    'normal_balance' => $normalBalance,
                    'is_active' => true,
                ]
            );
        }
    }
}
