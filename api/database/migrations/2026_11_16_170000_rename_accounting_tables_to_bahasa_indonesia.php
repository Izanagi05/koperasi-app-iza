<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('accounting_periods') && !Schema::hasTable('periode_akuntansi')) {
            if (DB::getDriverName() === 'pgsql') {
                DB::statement('ALTER TABLE accounting_periods RENAME TO periode_akuntansi');
                DB::statement('ALTER TABLE periode_akuntansi RENAME COLUMN name TO nama');
                DB::statement('ALTER TABLE periode_akuntansi RENAME COLUMN start_date TO tanggal_mulai');
                DB::statement('ALTER TABLE periode_akuntansi RENAME COLUMN end_date TO tanggal_selesai');
                DB::statement('ALTER TABLE periode_akuntansi RENAME COLUMN closed_by TO ditutup_oleh');
                DB::statement('ALTER TABLE periode_akuntansi RENAME COLUMN closed_at TO ditutup_pada');
            } else {
                Schema::rename('accounting_periods', 'periode_akuntansi');
            }
        }

        if (Schema::hasTable('accounting_accounts') && !Schema::hasTable('akun_akuntansi')) {
            if (DB::getDriverName() === 'pgsql') {
                DB::statement('ALTER TABLE accounting_accounts RENAME TO akun_akuntansi');
                DB::statement('ALTER TABLE akun_akuntansi RENAME COLUMN code TO kode');
                DB::statement('ALTER TABLE akun_akuntansi RENAME COLUMN name TO nama');
                DB::statement('ALTER TABLE akun_akuntansi RENAME COLUMN type TO jenis');
                DB::statement('ALTER TABLE akun_akuntansi RENAME COLUMN account_group TO kelompok_akun');
                DB::statement('ALTER TABLE akun_akuntansi RENAME COLUMN parent_account_id TO id_induk_akun');
                DB::statement('ALTER TABLE akun_akuntansi RENAME COLUMN report_position TO posisi_laporan');
                DB::statement('ALTER TABLE akun_akuntansi RENAME COLUMN normal_balance TO saldo_normal');
                DB::statement('ALTER TABLE akun_akuntansi RENAME COLUMN is_active TO aktif');
            } else {
                Schema::rename('accounting_accounts', 'akun_akuntansi');
            }
        }

        if (Schema::hasTable('general_journals') && !Schema::hasTable('jurnal_umum')) {
            if (DB::getDriverName() === 'pgsql') {
                DB::statement('ALTER TABLE general_journals RENAME TO jurnal_umum');
                DB::statement('ALTER TABLE jurnal_umum RENAME COLUMN number TO nomor');
                DB::statement('ALTER TABLE jurnal_umum RENAME COLUMN accounting_period_id TO id_periode_akuntansi');
                DB::statement('ALTER TABLE jurnal_umum RENAME COLUMN date TO tanggal');
                DB::statement('ALTER TABLE jurnal_umum RENAME COLUMN type TO jenis');
                DB::statement('ALTER TABLE jurnal_umum RENAME COLUMN description TO keterangan');
                DB::statement('ALTER TABLE jurnal_umum RENAME COLUMN finance_transaction_id TO id_transaksi_keuangan');
                DB::statement('ALTER TABLE jurnal_umum RENAME COLUMN created_by TO dibuat_oleh');
                DB::statement('ALTER TABLE jurnal_umum RENAME COLUMN posted_by TO diposting_oleh');
                DB::statement('ALTER TABLE jurnal_umum RENAME COLUMN cancelled_by TO dibatalkan_oleh');
                DB::statement('ALTER TABLE jurnal_umum RENAME COLUMN posted_at TO diposting_pada');
                DB::statement('ALTER TABLE jurnal_umum RENAME COLUMN cancelled_at TO dibatalkan_pada');
                DB::statement('ALTER TABLE jurnal_umum RENAME COLUMN cancellation_reason TO alasan_pembatalan');
                DB::statement('ALTER TABLE jurnal_umum RENAME COLUMN reversal_of_id TO id_pembalik_dari');
            } else {
                Schema::rename('general_journals', 'jurnal_umum');
            }
        }

        if (Schema::hasTable('general_journal_lines') && !Schema::hasTable('detail_jurnal_umum')) {
            if (DB::getDriverName() === 'pgsql') {
                DB::statement('ALTER TABLE general_journal_lines RENAME TO detail_jurnal_umum');
                DB::statement('ALTER TABLE detail_jurnal_umum RENAME COLUMN general_journal_id TO id_jurnal_umum');
                DB::statement('ALTER TABLE detail_jurnal_umum RENAME COLUMN accounting_account_id TO id_akun_akuntansi');
                DB::statement('ALTER TABLE detail_jurnal_umum RENAME COLUMN description TO keterangan');
                DB::statement('ALTER TABLE detail_jurnal_umum RENAME COLUMN credit TO kredit');
                DB::statement('ALTER TABLE detail_jurnal_umum RENAME COLUMN member_id TO id_anggota');
                DB::statement('ALTER TABLE detail_jurnal_umum RENAME COLUMN loan_id TO id_pinjaman');
                DB::statement('ALTER TABLE detail_jurnal_umum RENAME COLUMN item_id TO id_barang');
                DB::statement('ALTER TABLE detail_jurnal_umum RENAME COLUMN asset_id TO id_aset');
            } else {
                Schema::rename('general_journal_lines', 'detail_jurnal_umum');
            }
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('detail_jurnal_umum') && !Schema::hasTable('general_journal_lines')) {
            if (DB::getDriverName() === 'pgsql') {
                DB::statement('ALTER TABLE detail_jurnal_umum RENAME TO general_journal_lines');
                DB::statement('ALTER TABLE general_journal_lines RENAME COLUMN id_jurnal_umum TO general_journal_id');
                DB::statement('ALTER TABLE general_journal_lines RENAME COLUMN id_akun_akuntansi TO accounting_account_id');
                DB::statement('ALTER TABLE general_journal_lines RENAME COLUMN keterangan TO description');
                DB::statement('ALTER TABLE general_journal_lines RENAME COLUMN kredit TO credit');
                DB::statement('ALTER TABLE general_journal_lines RENAME COLUMN id_anggota TO member_id');
                DB::statement('ALTER TABLE general_journal_lines RENAME COLUMN id_pinjaman TO loan_id');
                DB::statement('ALTER TABLE general_journal_lines RENAME COLUMN id_barang TO item_id');
                DB::statement('ALTER TABLE general_journal_lines RENAME COLUMN id_aset TO asset_id');
            } else {
                Schema::rename('detail_jurnal_umum', 'general_journal_lines');
            }
        }

        if (Schema::hasTable('jurnal_umum') && !Schema::hasTable('general_journals')) {
            if (DB::getDriverName() === 'pgsql') {
                DB::statement('ALTER TABLE jurnal_umum RENAME TO general_journals');
                DB::statement('ALTER TABLE general_journals RENAME COLUMN nomor TO number');
                DB::statement('ALTER TABLE general_journals RENAME COLUMN id_periode_akuntansi TO accounting_period_id');
                DB::statement('ALTER TABLE general_journals RENAME COLUMN tanggal TO date');
                DB::statement('ALTER TABLE general_journals RENAME COLUMN jenis TO type');
                DB::statement('ALTER TABLE general_journals RENAME COLUMN keterangan TO description');
                DB::statement('ALTER TABLE general_journals RENAME COLUMN id_transaksi_keuangan TO finance_transaction_id');
                DB::statement('ALTER TABLE general_journals RENAME COLUMN dibuat_oleh TO created_by');
                DB::statement('ALTER TABLE general_journals RENAME COLUMN diposting_oleh TO posted_by');
                DB::statement('ALTER TABLE general_journals RENAME COLUMN dibatalkan_oleh TO cancelled_by');
                DB::statement('ALTER TABLE general_journals RENAME COLUMN diposting_pada TO posted_at');
                DB::statement('ALTER TABLE general_journals RENAME COLUMN dibatalkan_pada TO cancelled_at');
                DB::statement('ALTER TABLE general_journals RENAME COLUMN alasan_pembatalan TO cancellation_reason');
                DB::statement('ALTER TABLE general_journals RENAME COLUMN id_pembalik_dari TO reversal_of_id');
            } else {
                Schema::rename('jurnal_umum', 'general_journals');
            }
        }

        if (Schema::hasTable('akun_akuntansi') && !Schema::hasTable('accounting_accounts')) {
            if (DB::getDriverName() === 'pgsql') {
                DB::statement('ALTER TABLE akun_akuntansi RENAME TO accounting_accounts');
                DB::statement('ALTER TABLE accounting_accounts RENAME COLUMN kode TO code');
                DB::statement('ALTER TABLE accounting_accounts RENAME COLUMN nama TO name');
                DB::statement('ALTER TABLE accounting_accounts RENAME COLUMN jenis TO type');
                DB::statement('ALTER TABLE accounting_accounts RENAME COLUMN kelompok_akun TO account_group');
                DB::statement('ALTER TABLE accounting_accounts RENAME COLUMN id_induk_akun TO parent_account_id');
                DB::statement('ALTER TABLE accounting_accounts RENAME COLUMN posisi_laporan TO report_position');
                DB::statement('ALTER TABLE accounting_accounts RENAME COLUMN saldo_normal TO normal_balance');
                DB::statement('ALTER TABLE accounting_accounts RENAME COLUMN aktif TO is_active');
            } else {
                Schema::rename('akun_akuntansi', 'accounting_accounts');
            }
        }

        if (Schema::hasTable('periode_akuntansi') && !Schema::hasTable('accounting_periods')) {
            if (DB::getDriverName() === 'pgsql') {
                DB::statement('ALTER TABLE periode_akuntansi RENAME TO accounting_periods');
                DB::statement('ALTER TABLE accounting_periods RENAME COLUMN nama TO name');
                DB::statement('ALTER TABLE accounting_periods RENAME COLUMN tanggal_mulai TO start_date');
                DB::statement('ALTER TABLE accounting_periods RENAME COLUMN tanggal_selesai TO end_date');
                DB::statement('ALTER TABLE accounting_periods RENAME COLUMN ditutup_oleh TO closed_by');
                DB::statement('ALTER TABLE accounting_periods RENAME COLUMN ditutup_pada TO closed_at');
            } else {
                Schema::rename('periode_akuntansi', 'accounting_periods');
            }
        }
    }
};
