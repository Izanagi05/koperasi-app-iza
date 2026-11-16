import type { AnggotaStatus } from "@/types";

function normalizeStatus(s: AnggotaStatus): string {
  return String(s || "").toLowerCase();
}

const STEPS: Array<{ key: string; label: string; desc: string; done: (s: AnggotaStatus) => boolean }> = [
  { key: "reg", label: "Pendaftaran online", desc: "Akun dan biodata tersimpan.", done: () => true },
  {
    key: "ver",
    label: "Verifikasi data & berkas e-KTP",
    desc: "Sekretaris / Ketua memeriksa kelengkapan data & berkas.",
    done: (s) => !["pending_verification", "menunggu_verifikasi", "pending", "menunggu_revisi"].includes(normalizeStatus(s)),
  },
  {
    key: "pay",
    label: "Setoran awal Simpanan Pokok (Rp100.000)",
    desc: "Transfer online atau setor tunai di kantor koperasi.",
    done: (s) => ["active", "aktif"].includes(normalizeStatus(s)),
  },
  {
    key: "act",
    label: "Anggota aktif",
    desc: "Keanggotaan resmi aktif, simpanan wajib terbuka.",
    done: (s) => ["active", "aktif"].includes(normalizeStatus(s)),
  },
];

export default function CalonSteps({ status }: { status: AnggotaStatus }) {
  const currentIdx = STEPS.findIndex((s) => !s.done(status));
  return (
    <ol className="space-y-4">
      {STEPS.map((s, i) => {
        const done = s.done(status);
        const current = i === currentIdx;
        return (
          <li key={s.key} className="flex gap-3">
            <span className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${done ? "bg-[#09A46E] text-white" : current ? "bg-amber-100 text-amber-800 border border-amber-300" : "bg-stone-100 text-stone-400"}`}>{done ? "✓" : i + 1}</span>
            <div className="text-xs"><div className={`font-semibold ${done || current ? "text-[#17211C]" : "text-[#7A857F]"}`}>{s.label}{current && <span className="ml-2 text-[10px] font-bold text-amber-700">SAAT INI</span>}</div><div className="text-[#526158]">{s.desc}</div></div>
          </li>
        );
      })}
    </ol>
  );
}
