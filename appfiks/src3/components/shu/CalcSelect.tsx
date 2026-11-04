import { SelectInput } from "@/components/common/Field";
import type { ShuCalculation, ShuPeriod } from "@/types/cooperative-modules";

export default function CalcSelect({ calculations, periods, value, onChange }: { calculations: ShuCalculation[]; periods: ShuPeriod[]; value?: string; onChange: (id: string) => void }) {
  return (
    <SelectInput value={value ?? ""} onChange={(e) => onChange(e.target.value)} className="!w-auto">
      {calculations.map((c) => (<option key={c.id} value={c.id}>SHU {periods.find((p) => p.id === c.shuPeriodId)?.fiscalYear} • versi {c.version} • {c.status}</option>))}
    </SelectInput>
  );
}
