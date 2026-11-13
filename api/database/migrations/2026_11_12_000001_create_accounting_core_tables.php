<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('accounting_periods', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->date('start_date');
            $table->date('end_date');
            $table->string('status', 20)->default('OPEN');
            $table->foreignId('closed_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->timestamp('closed_at')->nullable();
            $table->timestamps();
            $table->index(['start_date', 'end_date']);
            $table->index('status');
        });

        Schema::create('accounting_accounts', function (Blueprint $table) {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('name');
            $table->string('type', 20);
            $table->string('account_group')->default('Umum');
            $table->foreignId('parent_account_id')->nullable()->constrained('accounting_accounts')->restrictOnDelete();
            $table->string('report_position', 30)->default('RELATED');
            $table->string('normal_balance', 10);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->index(['type', 'is_active']);
            $table->index('report_position');
        });

        Schema::create('general_journals', function (Blueprint $table) {
            $table->id();
            $table->string('number', 60)->unique();
            $table->foreignId('accounting_period_id')->constrained('accounting_periods')->restrictOnDelete();
            $table->date('date');
            $table->string('type', 30)->default('TRANSACTION');
            $table->text('description');
            $table->foreignId('finance_transaction_id')->nullable()->unique()->constrained('transaksi_keuangan', 'id_transaksi_keuangan')->restrictOnDelete();
            $table->string('status', 20)->default('DRAFT');
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->foreignId('posted_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->foreignId('cancelled_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->timestamp('posted_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->text('cancellation_reason')->nullable();
            $table->foreignId('reversal_of_id')->nullable()->unique()->constrained('general_journals')->restrictOnDelete();
            $table->timestamps();
            $table->index(['date', 'status']);
            $table->index(['accounting_period_id', 'status']);
        });

        Schema::create('general_journal_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('general_journal_id')->constrained('general_journals')->restrictOnDelete();
            $table->foreignId('accounting_account_id')->constrained('accounting_accounts')->restrictOnDelete();
            $table->text('description')->nullable();
            $table->decimal('debit', 18, 2)->default(0);
            $table->decimal('credit', 18, 2)->default(0);
            $table->unsignedBigInteger('member_id')->nullable()->index();
            $table->unsignedBigInteger('loan_id')->nullable()->index();
            $table->unsignedBigInteger('item_id')->nullable()->index();
            $table->unsignedBigInteger('asset_id')->nullable()->index();
            $table->timestamps();
            $table->index(['accounting_account_id', 'general_journal_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('general_journal_lines');
        Schema::dropIfExists('general_journals');
        Schema::dropIfExists('accounting_accounts');
        Schema::dropIfExists('accounting_periods');
    }
};
