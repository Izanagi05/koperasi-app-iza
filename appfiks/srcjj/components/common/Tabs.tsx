export default function Tabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: Array<{ id: T; label: string }>;
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div className="flex items-center gap-1 bg-[#F8FAF7] p-1 rounded-xl border border-[#DCE3DE] text-xs overflow-x-auto">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onChange(t.id)}
          className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors whitespace-nowrap ${
            value === t.id
              ? "bg-white text-[#17211C] font-semibold shadow-xs"
              : "text-[#526158] hover:text-[#17211C]"
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
