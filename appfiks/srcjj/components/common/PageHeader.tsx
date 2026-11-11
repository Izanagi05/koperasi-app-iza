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
    <div className="flex min-w-0 flex-col items-start justify-between gap-4 rounded-[24px] border border-[#E4EDE8] bg-white p-5 shadow-xs print:hidden sm:flex-row sm:items-center sm:p-6">
      <div className="min-w-0">
        <h1 className="text-xl font-extrabold tracking-tight text-[#17211C] sm:text-2xl">{title}</h1>
        {description && (
          <p className="mt-1 text-xs leading-relaxed text-[#526158] sm:text-sm">{description}</p>
        )}
      </div>
      {actions && <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">{actions}</div>}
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
    <div className={`min-w-0 rounded-2xl border border-[#E4EDE8] bg-white p-5 shadow-xs space-y-4 sm:p-6 ${className}`}>
      {(title || actions) && (
        <div className="mb-4 flex flex-col justify-between gap-2 border-b border-[#F0F3EF] pb-3 sm:flex-row sm:items-center">
          <div className="min-w-0">
            {title && <h2 className="text-base font-bold text-[#17211C]">{title}</h2>}
            {description && <p className="mt-0.5 text-xs leading-relaxed text-[#526158]">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </div>
  );
}
