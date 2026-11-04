import type { AnggotaStatus } from "@/types";

const STEPS: Array<{ key: string; label: string; desc: string; done: (s: AnggotaStatus) => boolean }> = [
  { key: "reg", label: "Pendaftaran online", desc: "Akun dan biodata tersimpan.", done: () => true },
  { key: "ver", label: "Verifikasi berkas fisik", desc: "Bawa berkas ke kantor; sekretaris memeriksa & mencocokkan data.", done: (s) => s !== "PENDING_VERIFICATION" },
  { key: "pay", label: "Simpanan Pokok Rp1.000.000", desc: "Dibayar langsung kepada bendahara (offline).", done: (s) => s === "ACTIVE" },
  { key: "act", label: "Anggota aktif", desc: "Dapat menyetor simpanan wajib dan mengajukan pinjaman.", done: (s) => s === "ACTIVE" },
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
            <span className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${done ? "bg-[#0B6B4F] text-white" : current ? "bg-amber-100 text-amber-800 border border-amber-300" : "bg-stone-100 text-stone-400"}`}>{done ? "✓" : i + 1}</span>
            <div className="text-xs"><div className={`font-semibold ${done || current ? "text-[#17211C]" : "text-[#7A857F]"}`}>{s.label}{current && <span className="ml-2 text-[10px] font-bold text-amber-700">SAAT INI</span>}</div><div className="text-[#526158]">{s.desc}</div></div>
          </li>
        );
      })}
    </ol>
  );
}
