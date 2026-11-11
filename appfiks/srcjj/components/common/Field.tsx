import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

export const inputCls =
  "w-full rounded-xl border border-[#DCE3DE] bg-white px-3 py-2 text-sm font-medium text-[#17211C] transition-colors placeholder:text-[#A0AAA4] focus:border-[#09A46E] focus:outline-none focus:ring-2 focus:ring-[#09A46E]/10 disabled:cursor-not-allowed disabled:opacity-60";

export function Field({
  label,
  hint,
  children,
  className = "",
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="mb-1 block text-xs font-bold text-[#526158]">{label}</label>
      {children}
      {hint && <p className="text-[11px] text-[#7A857F] mt-1">{hint}</p>}
    </div>
  );
}

export const TextInput = (p: InputHTMLAttributes<HTMLInputElement>) => (
  <input {...p} className={`${inputCls} ${p.className ?? ""}`} />
);

export const SelectInput = (p: SelectHTMLAttributes<HTMLSelectElement>) => (
  <select {...p} className={`${inputCls} ${p.className ?? ""}`} />
);

export const TextArea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea rows={3} {...p} className={`${inputCls} ${p.className ?? ""}`} />
);

/** Input nominal rupiah: menyimpan angka, menampilkan pemisah ribuan. */
export function MoneyInput({
  value,
  onChange,
  ...rest
}: { value: number; onChange: (n: number) => void } & Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  return (
    <input
      {...rest}
      inputMode="numeric"
      value={value ? value.toLocaleString("id-ID") : ""}
      onChange={(e) => onChange(Number(e.target.value.replace(/\D/g, "")) || 0)}
      className={`${inputCls} tabular-nums ${rest.className ?? ""}`}
    />
  );
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-medium">{message}</div>
  );
}
