import type { ReactNode } from "react";

export default function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs print:hidden">
      <div>p
        <h1 className="text-2xl font-bold text-[#17211C] tracking-tight">{title}</h1>
        {description && (
          <p className="text-xs sm:text-sm text-[#526158] mt-0.5">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({
  title,
  description,
  actions,
  children,
  className = "",
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`bg-white rounded-2xl p-6 border border-[#DCE3DE] shadow-xs space-y-4 ${className}`}>
      {(title || actions) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#F0F3EF] pb-3">
          <div>
            {title && <h2 className="text-base font-bold text-[#17211C]">{title}</h2>}
            {description && <p className="text-xs text-[#526158] mt-0.5">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </div>
  );
}
