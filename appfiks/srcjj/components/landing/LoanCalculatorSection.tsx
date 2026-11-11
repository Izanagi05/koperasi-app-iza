import { useState } from "react";
import { ScrollReveal } from "./ScrollReveal";
import { COOPERATIVE_RULES } from "@/config/constants/rules";

import {
  calculateMonthlyInstallment,
  calculateTotalAdminFees,
  calculateTotalPeriods,
  formatCurrency,
} from "@/services/loanCalculator";

interface LoanCalculatorSectionProps {
  onNavigate: (page: "home" | "login" | "register") => void;
}

export default function LoanCalculatorSection({
  onNavigate,
}: LoanCalculatorSectionProps) {
  const [amount, setAmount] = useState<number>(500_000);
  const [tenor, setTenor] = useState<number>(6);

  const monthlyPrincipal = calculateMonthlyInstallment(amount, tenor);
  const totalPeriods = calculateTotalPeriods(tenor);
  const totalAdminFee = calculateTotalAdminFees(tenor);
  const totalRepayment = amount + totalAdminFee;

  const tenors = [3, 6, 9, 12];

  return (
    <section
      id="simulasi"
      className="py-24 px-6 bg-[#FAFAF8] text-stone-900 relative overflow-hidden border-b border-stone-200"
    >
      <div className="max-w-[1280px] mx-auto">
        {/* Section Header */}
        <div className="max-w-2xl mb-14">
          <ScrollReveal animation="fade-up">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-stone-300 bg-white text-xs font-semibold text-stone-700 tracking-wide mb-6 shadow-2xs">
              <span>( Kalkulator Pinjaman Mikro Transparan )</span>
            </div>
          </ScrollReveal>

          <ScrollReveal animation="fade-up" delay={100}>
            <h2 className="text-stone-950 font-black text-[clamp(2.2rem,4.4vw,3.6rem)] tracking-tight leading-[1.08] mb-4 uppercase">
              Simulasi Pinjaman Mikro
              <br />
              <span className="text-emerald-800">
                Maksimal Rp 1 Juta
              </span>
            </h2>
          </ScrollReveal>

          <ScrollReveal animation="fade-up" delay={200}>
            <p className="text-stone-600 text-base sm:text-lg leading-relaxed">
              Kalkulasikan estimasi angsuran mikro (Rp100.000 s/d
              Rp1.000.000) dengan biaya administrasi flat Rp30.000 per siklus
              3 bulan tanpa denda keterlambatan.
            </p>
          </ScrollReveal>
        </div>

        {/* Dual Card Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Controls */}
          <div className="lg:col-span-7 bg-white p-7 sm:p-9 rounded-3xl border border-stone-200 shadow-sm">
            {/* Jumlah Pinjaman */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-3">
                <label className="text-xs font-bold text-stone-500 uppercase tracking-wider">
                  Jumlah Pengajuan Pinjaman Mikro
                </label>

                <span className="font-mono text-2xl font-black text-stone-900">
                  {formatCurrency(amount)}
                </span>
              </div>

              <input
                type="range"
                min={100_000}
                max={COOPERATIVE_RULES.MAX_PUBLIC_SIMULATION_AMOUNT}
                step={50_000}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full h-2.5 bg-stone-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
              />

              <div className="flex justify-between text-xs text-stone-400 mt-2 font-mono">
                <span>Min: {formatCurrency(100_000)}</span>
                <span>
                  Maks:{" "}
                  {formatCurrency(
                    COOPERATIVE_RULES.MAX_PUBLIC_SIMULATION_AMOUNT,
                  )}
                </span>
              </div>
            </div>

            {/* Tenor */}
            <div className="mb-8">
              <label className="block text-xs font-bold text-stone-500 uppercase tracking-wider mb-3">
                Pilih Jangka Waktu (Tenor)
              </label>

              <div className="grid grid-cols-4 gap-2 sm:gap-3">
                {tenors.map((t) => {
                  const isSelected = tenor === t;

                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTenor(t)}
                      className={`py-3 px-2 rounded-2xl text-center font-bold text-xs sm:text-sm transition-all cursor-pointer ${
                        isSelected
                          ? "bg-stone-900 text-white shadow-md ring-2 ring-emerald-500"
                          : "bg-stone-50 text-stone-600 hover:text-stone-900 border border-stone-200 hover:border-stone-300"
                      }`}
                    >
                      <div>{t} Bulan</div>

                      <div className="text-[10px] font-normal opacity-75 mt-0.5">
                        {Math.ceil(t / 3)} Periode
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Nominal Quick Chips */}
            <div>
              <span className="text-xs text-stone-400 block mb-2 font-semibold uppercase tracking-wider">
                Pilihan Cepat Nominal:
              </span>

              <div className="flex flex-wrap gap-2">
                {[200_000, 400_000, 600_000, 800_000, 1_000_000].map(
                  (value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setAmount(value)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer active:scale-95 ${
                        amount === value
                          ? "bg-emerald-800 text-white shadow-xs"
                          : "bg-stone-100 text-stone-600 hover:bg-stone-200 border border-stone-200"
                      }`}
                    >
                      {formatCurrency(value)}
                    </button>
                  ),
                )}
              </div>
            </div>
          </div>

          {/* Result Card */}
          <div className="lg:col-span-5 bg-stone-950 text-white p-7 sm:p-9 rounded-3xl border border-stone-800 shadow-2xl flex flex-col justify-between">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-1">
                Estimasi Angsuran Pokok
              </div>

              <div className="text-3xl sm:text-4xl font-black text-white tracking-tight font-mono mb-1">
                {formatCurrency(monthlyPrincipal)}
                <span className="text-xs sm:text-sm font-normal text-stone-400 ml-1.5">
                  / bulan
                </span>
              </div>

              <p className="text-xs text-stone-400 mb-6">
                Pokok dibagi rata selama {tenor} bulan angsuran.
              </p>

              <div className="space-y-3 pt-5 border-t border-stone-800 text-xs sm:text-sm">
                <div className="flex justify-between items-center text-stone-300">
                  <span>Pokok Pinjaman:</span>
                  <span className="font-mono font-bold text-white">
                    {formatCurrency(amount)}
                  </span>
                </div>

                <div className="flex justify-between items-center text-stone-300">
                  <span>Siklus Periode (Evaluasi 3 Bln):</span>
                  <span className="font-mono font-bold text-emerald-400">
                    {totalPeriods} Periode
                  </span>
                </div>

                <div className="flex justify-between items-center text-stone-300">
                  <span>Biaya Admin (Rp30.000 × {totalPeriods}):</span>
                  <span className="font-mono font-bold text-white">
                    {formatCurrency(totalAdminFee)}
                  </span>
                </div>

                <div className="flex justify-between items-center pt-4 border-t border-stone-800 font-bold text-sm sm:text-base">
                  <span className="text-white">Total Pengembalian:</span>
                  <span className="font-mono text-emerald-400 text-xl">
                    {formatCurrency(totalRepayment)}
                  </span>
                </div>
              </div>

              {/* Notice */}
              <div className="mt-6 p-4 rounded-2xl bg-stone-900 border border-stone-800 text-[11px] leading-relaxed text-stone-300">
                <div className="font-bold text-emerald-400 mb-0.5 flex items-center gap-1.5">
                  <span>💡</span> Kebijakan Koperasi Tanpa Denda:
                </div>

                Tidak dikenakan denda harian atau bunga bergulung. Jika
                belum lunas pada akhir periode 3 bulan, pinjaman masuk
                periode perpanjangan dengan biaya administrasi Rp30.000.
              </div>
            </div>

            {/* Actions */}
            <div className="mt-8">
              <button
                type="button"
                onClick={() => onNavigate("register")}
                className="w-full py-3.5 px-4 rounded-full font-bold text-sm bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow-md active:scale-[0.98] text-center block cursor-pointer"
              >
                Ajukan Pinjaman Ini ↗
              </button>

              <div className="text-center mt-3">
                <button
                  type="button"
                  onClick={() => onNavigate("login")}
                  className="text-xs text-stone-400 hover:text-emerald-400 transition-colors cursor-pointer"
                >
                  Sudah terdaftar? Masuk ke Portal Anggota →
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}