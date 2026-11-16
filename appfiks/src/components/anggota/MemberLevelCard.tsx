import React from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { IconCheck, IconLock, IconTrendingUp } from '@/components/ui/Icons';

interface MemberLevelCardProps {
  totalSimpananPokok: number;
  levelAkses: number;
  targetSP?: number;
  onDepositSpClick?: () => void;
}

export const MemberLevelCard: React.FC<MemberLevelCardProps> = ({
  totalSimpananPokok,
  levelAkses,
  targetSP = 1_000_000,
  onDepositSpClick,
}) => {
  const target = targetSP > 0 ? targetSP : 1_000_000;
  const progressPercent = Math.min(100, Math.round((totalSimpananPokok / target) * 100));

  const getLevelBadge = () => {
    switch (levelAkses) {
      case 3:
        return <Badge variant="success">Level 3: Full Access (Hak Penuh SHU)</Badge>;
      case 2:
        return <Badge variant="info">Level 2: Aktif Menengah (Pinjaman Terbuka)</Badge>;
      case 1:
      default:
        return <Badge variant="warning">Level 1: Aktif Dasar (Pinjaman Terkunci)</Badge>;
    }
  };

  return (
    <div className="bg-white rounded-2xl p-6 border border-[#DCE3DE] shadow-xs space-y-5">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            {getLevelBadge()}
            <span className="text-xs text-[#7A857F] font-mono">
              Akumulasi SP: Rp {totalSimpananPokok.toLocaleString('id-ID')}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-[#17211C]">
            Tingkat Akses & Simpanan Pokok
          </h2>
          <p className="text-xs text-[#526158] mt-0.5">
            Leveling keanggotaan ditentukan murni oleh akumulasi Simpanan Pokok terverifikasi.
          </p>
        </div>

        {onDepositSpClick && totalSimpananPokok < target && (
          <Button
            variant="outline"
            size="sm"
            onClick={onDepositSpClick}
            className="flex items-center gap-1.5 shrink-0"
          >
            <IconTrendingUp size={16} />
            Top Up Simpanan Pokok
          </Button>
        )}
      </div>

      {/* Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <span className="font-semibold text-[#526158]">
            Progres Pelunasan SP ({progressPercent}%)
          </span>
          <span className="font-mono text-[#17211C] font-bold">
            Rp {totalSimpananPokok.toLocaleString('id-ID')} / Rp {target.toLocaleString('id-ID')}
          </span>
        </div>
        <div className="w-full h-3 bg-[#EAEFEA] rounded-full overflow-hidden p-0.5">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              levelAkses >= 3
                ? 'bg-[#09A46E]'
                : levelAkses >= 2
                ? 'bg-blue-600'
                : 'bg-amber-500'
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Level milestones visual */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
        {/* Level 1 */}
        <div className={`p-3.5 rounded-xl border ${
          levelAkses >= 1
            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
            : 'bg-[#F8FAF7] border-[#DCE3DE] text-[#7A857F]'
        }`}>
          <div className="flex items-center justify-between mb-1">
            <span className="font-bold">Level 1 (≥ Rp 100k)</span>
            {levelAkses >= 1 ? (
              <IconCheck size={14} className="text-emerald-700" />
            ) : (
              <IconLock size={14} />
            )}
          </div>
          <div className="text-[11px] leading-relaxed text-[#526158]">
            Akun resmi aktif. Simpanan Wajib & Sukarela terbuka.
          </div>
        </div>

        {/* Level 2 */}
        <div className={`p-3.5 rounded-xl border ${
          levelAkses >= 2
            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
            : 'bg-[#F8FAF7] border-[#DCE3DE] text-[#7A857F]'
        }`}>
          <div className="flex items-center justify-between mb-1">
            <span className="font-bold">Level 2 (≥ Rp 500k)</span>
            {levelAkses >= 2 ? (
              <IconCheck size={14} className="text-emerald-700" />
            ) : (
              <IconLock size={14} />
            )}
          </div>
          <div className="text-[11px] leading-relaxed text-[#526158]">
            {levelAkses >= 2
              ? 'Fasilitas Pengajuan Pinjaman Terbuka.'
              : 'Pinjaman Terkunci (Perlu SP min Rp 500k).'}
          </div>
        </div>

        {/* Level 3 */}
        <div className={`p-3.5 rounded-xl border ${
          levelAkses >= 3
            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
            : 'bg-[#F8FAF7] border-[#DCE3DE] text-[#7A857F]'
        }`}>
          <div className="flex items-center justify-between mb-1">
            <span className="font-bold">Level 3 (Rp 1.000.000)</span>
            {levelAkses >= 3 ? (
              <IconCheck size={14} className="text-emerald-700" />
            ) : (
              <IconLock size={14} />
            )}
          </div>
          <div className="text-[11px] leading-relaxed text-[#526158]">
            SP Lunas. Hak penuh pembagian SHU & Plafon pinjaman maksimal.
          </div>
        </div>
      </div>
    </div>
  );
};

