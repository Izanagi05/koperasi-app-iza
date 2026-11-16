// =====================================================================
// Pixel-Perfect Component-Aligned Skeleton Loading System
// Custom wireframe skeletons matching exact component layouts 1-to-1
// =====================================================================

import React from 'react'

export interface SkeletonProps {
  className?: string
  width?: string | number
  height?: string | number
  rounded?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | 'full' | 'none'
  variant?: 'default' | 'emerald' | 'dark'
}

const roundedClassMap = {
  none: 'rounded-none',
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  xl: 'rounded-xl',
  '2xl': 'rounded-2xl',
  '3xl': 'rounded-3xl',
  full: 'rounded-full',
}

/**
 * Base Shimmer Skeleton Element with smooth pulse & linear gradient sweep
 */
export const Skeleton: React.FC<SkeletonProps> = ({
  className = '',
  width,
  height,
  rounded = 'lg',
  variant = 'default',
}) => {
  const shimmerVariantClass =
    variant === 'emerald'
      ? 'animate-shimmer-emerald border-[#CCEFE1]'
      : variant === 'dark'
      ? 'animate-shimmer-dark border-[#067A51]'
      : 'animate-shimmer border-[#CCEFE1]/50'

  return (
    <div
      className={`relative overflow-hidden border ${roundedClassMap[rounded]} ${shimmerVariantClass} ${className}`}
      style={{
        width: typeof width === 'number' ? `${width}px` : width,
        height: typeof height === 'number' ? `${height}px` : height,
      }}
      aria-hidden="true"
    />
  )
}

/**
 * Generic Stat Card Skeleton (Single Metric Box)
 */
export const StatCardSkeleton: React.FC<{ highlight?: boolean }> = ({ highlight = false }) => (
  <div className={`rounded-2xl sm:rounded-3xl p-5 sm:p-6 border ${highlight ? 'border-emerald-300 bg-emerald-50/30' : 'border-[#DCE3DE] bg-white'} shadow-xs space-y-3`}>
    <div className="flex items-center justify-between">
      <Skeleton className="h-3.5 w-28" />
      <Skeleton className="h-10 w-10 rounded-xl" variant={highlight ? 'emerald' : 'default'} />
    </div>
    <div className="space-y-1.5 pt-1">
      <Skeleton className="h-7 w-36 rounded-lg" />
      <Skeleton className="h-3 w-44" />
    </div>
  </div>
)

/**
 * Table Row Skeleton
 */
export const TableRowSkeleton: React.FC<{ cols?: number }> = ({ cols = 6 }) => (
  <tr className="border-b border-[#F0F3EF]">
    {Array.from({ length: cols }).map((_, i) => (
      <td key={i} className="py-4 px-3 sm:px-4">
        {i === 0 ? (
          <Skeleton className="h-4 w-16 rounded-md font-mono" />
        ) : i === 1 ? (
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-8 w-8 rounded-full shrink-0" />
            <div className="space-y-1">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-2.5 w-20 font-mono" />
            </div>
          </div>
        ) : i === cols - 1 ? (
          <div className="flex justify-end gap-1.5">
            <Skeleton className="h-8 w-20 rounded-xl" />
          </div>
        ) : i % 2 === 0 ? (
          <Skeleton className="h-4 w-24 tabular-nums" />
        ) : (
          <Skeleton className="h-5 w-24 rounded-full" />
        )}
      </td>
    ))}
  </tr>
)

// =====================================================================
// 1. AUTHENTICATION PAGES (1:1 SPLIT SCREEN REPLICA)
// =====================================================================

/**
 * Login Page Skeleton (Exact 1:1 match to LoginPage.tsx two-column layout)
 */
export const LoginSkeleton: React.FC = () => (
  <div className="h-[100dvh] flex flex-col md:flex-row font-sans w-[100dvw] overflow-hidden bg-[#F7F8F5] text-[#17211C] animate-in fade-in duration-200">
    {/* Left Column: Sign-in Form */}
    <section className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-12 overflow-y-auto">
      <div className="w-full max-w-md py-4 space-y-6">
        {/* Back Button Row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Skeleton className="w-7 h-7 rounded-xl" />
            <Skeleton className="h-3.5 w-28" />
          </div>
          <Skeleton className="h-3 w-16 font-mono" />
        </div>

        {/* Header: Logo, Title, Subtitle */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Skeleton className="w-7 h-7 rounded-full shrink-0" />
            <Skeleton className="h-6 w-56 rounded-full" variant="emerald" />
          </div>
          <Skeleton className="h-9 sm:h-10 w-56 rounded-xl" />
          <Skeleton className="h-4 w-full rounded" />
        </div>

        {/* Input Fields */}
        <div className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-36" />
            <Skeleton className="h-12 w-full rounded-2xl bg-white" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-12 w-full rounded-2xl bg-white" />
          </div>
          <Skeleton className="h-12 w-full rounded-2xl" variant="emerald" />
        </div>

        {/* Demo Roles Container */}
        <div className="p-4 rounded-2xl border border-stone-200 bg-white/60 space-y-2.5">
          <Skeleton className="h-3 w-40" />
          <div className="grid grid-cols-2 gap-2">
            <Skeleton className="h-8 rounded-xl" />
            <Skeleton className="h-8 rounded-xl" />
            <Skeleton className="h-8 rounded-xl" />
            <Skeleton className="h-8 rounded-xl" />
          </div>
        </div>
      </div>
    </section>

    {/* Right Column: Dark Testimonial Panel */}
    <section className="hidden md:flex flex-1 relative bg-[#091510] flex-col justify-between p-12 overflow-hidden border-l border-[#152e23]">
      {/* Top Badge */}
      <div className="flex items-center gap-2">
        <Skeleton className="w-8 h-8 rounded-full" variant="dark" />
        <Skeleton className="h-5 w-44 rounded-full" variant="dark" />
      </div>

      {/* Middle Testimonial Card */}
      <div className="max-w-md w-full bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-7 space-y-4 shadow-xl">
        <div className="flex items-center gap-3">
          <Skeleton className="w-12 h-12 rounded-full" variant="dark" />
          <div className="space-y-1.5 flex-1">
            <Skeleton className="h-4 w-32" variant="dark" />
            <Skeleton className="h-3 w-24" variant="dark" />
          </div>
        </div>
        <div className="space-y-2 pt-2">
          <Skeleton className="h-3.5 w-full" variant="dark" />
          <Skeleton className="h-3.5 w-4/5" variant="dark" />
          <Skeleton className="h-3.5 w-3/5" variant="dark" />
        </div>
      </div>

      {/* Bottom Footer */}
      <div className="flex justify-between items-center text-xs">
        <Skeleton className="h-3 w-48" variant="dark" />
        <Skeleton className="h-3 w-24" variant="dark" />
      </div>
    </section>
  </div>
)

/**
 * Register Page Skeleton (Exact 1:1 match to RegisterPage.tsx two-column layout)
 */
export const RegisterSkeleton: React.FC = () => (
  <div className="h-[100dvh] flex flex-col md:flex-row font-sans w-[100dvw] overflow-hidden bg-[#F7F8F5] text-[#17211C] animate-in fade-in duration-200">
    {/* Left Column: Multi-step Form */}
    <section className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-12 overflow-y-auto">
      <div className="w-full max-w-md py-4 space-y-6">
        {/* Back Link Row */}
        <div className="flex items-center justify-between">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-3.5 w-36" />
        </div>

        {/* Title & Badge */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Skeleton className="w-7 h-7 rounded-full shrink-0" />
            <Skeleton className="h-6 w-56 rounded-full" variant="emerald" />
          </div>
          <Skeleton className="h-9 sm:h-10 w-64 rounded-xl" />
          <Skeleton className="h-4 w-48" />
        </div>

        {/* Stepper Progress Bar (4 line segments) */}
        <div className="grid grid-cols-4 gap-2">
          <Skeleton className="h-1.5 rounded-full" variant="emerald" />
          <Skeleton className="h-1.5 rounded-full" />
          <Skeleton className="h-1.5 rounded-full" />
          <Skeleton className="h-1.5 rounded-full" />
        </div>

        {/* Step 1 Fields */}
        <div className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-12 w-full rounded-2xl bg-white" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-12 w-full rounded-2xl bg-white" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-12 w-full rounded-2xl bg-white" />
          </div>
          <Skeleton className="h-12 w-full rounded-2xl" variant="emerald" />
        </div>
      </div>
    </section>

    {/* Right Column: Dark Testimonial Panel */}
    <section className="hidden md:flex flex-1 relative bg-[#091510] flex-col justify-between p-12 overflow-hidden border-l border-[#152e23]">
      <div className="flex items-center gap-2">
        <Skeleton className="w-8 h-8 rounded-full" variant="dark" />
        <Skeleton className="h-5 w-44 rounded-full" variant="dark" />
      </div>

      <div className="max-w-md w-full bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-7 space-y-4 shadow-xl">
        <div className="flex items-center gap-3">
          <Skeleton className="w-12 h-12 rounded-full" variant="dark" />
          <div className="space-y-1.5 flex-1">
            <Skeleton className="h-4 w-32" variant="dark" />
            <Skeleton className="h-3 w-24" variant="dark" />
          </div>
        </div>
        <div className="space-y-2 pt-2">
          <Skeleton className="h-3.5 w-full" variant="dark" />
          <Skeleton className="h-3.5 w-4/5" variant="dark" />
          <Skeleton className="h-3.5 w-3/5" variant="dark" />
        </div>
      </div>

      <div className="flex justify-between items-center text-xs">
        <Skeleton className="h-3 w-48" variant="dark" />
        <Skeleton className="h-3 w-24" variant="dark" />
      </div>
    </section>
  </div>
)

// =====================================================================
// 2. ADMIN PORTAL SKELETONS (1:1 MODULE ALIGNMENT)
// =====================================================================

/**
 * 2.1 Admin Dashboard Skeleton (1:1 match to AdminDashboard.tsx)
 */
export const AdminDashboardSkeleton: React.FC = () => (
  <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-200">
    {/* Executive Welcome Hero Banner */}
    <div className="bg-[#091510] p-6 sm:p-8 rounded-3xl border border-[#1b3d30] shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-6">
      <div className="space-y-2 max-w-2xl">
        <div className="flex items-center gap-2">
          <Skeleton className="h-2.5 w-2.5 rounded-full" variant="emerald" />
          <Skeleton className="h-3 w-44 rounded-full" variant="dark" />
        </div>
        <Skeleton className="h-8 sm:h-9 w-72 rounded-xl" variant="dark" />
        <Skeleton className="h-3.5 w-full max-w-lg" variant="dark" />
      </div>
      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
        <Skeleton className="h-9 w-36 rounded-xl" variant="dark" />
        <Skeleton className="h-9 w-32 rounded-xl" variant="dark" />
        <Skeleton className="h-9 w-28 rounded-xl" variant="emerald" />
      </div>
    </div>

    {/* 4 Pilar Finansial Koperasi Grid */}
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
      <StatCardSkeleton highlight />
      <StatCardSkeleton />
      <StatCardSkeleton />
      <StatCardSkeleton />
    </div>

    {/* Visual Analytics Section (2 Columns Left Chart + 1 Column Right Donut) */}
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 bg-white rounded-3xl p-6 sm:p-7 border border-stone-200/90 shadow-sm space-y-4">
        <div className="flex justify-between items-center pb-3 border-b border-stone-100">
          <div className="space-y-1">
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-3 w-60" />
          </div>
          <Skeleton className="h-8 w-24 rounded-lg" />
        </div>
        <div className="h-64 rounded-2xl bg-stone-50 border border-stone-100 p-4 flex items-end justify-between gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
              <Skeleton
                className="w-full rounded-t-lg"
                height={`${35 + ((i * 19) % 55)}%`}
                variant={i % 2 === 0 ? 'emerald' : 'default'}
              />
              <Skeleton className="h-2.5 w-8" />
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-3xl p-6 sm:p-7 border border-stone-200/90 shadow-sm flex flex-col justify-between space-y-4">
        <div className="space-y-1">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-3 w-48" />
        </div>
        <div className="my-auto flex justify-center py-4">
          <Skeleton className="w-40 h-40 rounded-full" />
        </div>
        <div className="pt-3 border-t border-stone-100 flex justify-between">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-3 w-28" />
        </div>
      </div>
    </div>
  </div>
)

/**
 * 2.2 Member Management Skeleton (1:1 match to MemberManagement.tsx)
 */
export const MemberManagementSkeleton: React.FC = () => (
  <div className="space-y-6 animate-in fade-in duration-200">
    {/* Header with Title and Tab Switcher */}
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 bg-white p-6 sm:p-7 rounded-3xl border border-[#DCE3DE] shadow-xs">
      <div className="space-y-1.5">
        <Skeleton className="h-7 w-52 rounded-lg" />
        <Skeleton className="h-3.5 w-96 max-w-full" />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Skeleton className="h-9 w-36 rounded-xl" variant="emerald" />
        <div className="flex gap-1 bg-[#F8FAF7] p-1 rounded-xl border border-[#DCE3DE]">
          <Skeleton className="h-8 w-32 rounded-lg" />
          <Skeleton className="h-8 w-32 rounded-lg" />
        </div>
      </div>
    </div>

    {/* Search & Action Bar */}
    <div className="bg-white p-4 rounded-2xl border border-[#DCE3DE] shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
      <div className="flex-1 max-w-md">
        <Skeleton className="h-10 w-full rounded-xl" />
      </div>
      <Skeleton className="h-9 w-28 rounded-xl" />
    </div>

    {/* Table Container */}
    <div className="bg-white rounded-3xl border border-[#DCE3DE] shadow-xs overflow-hidden">
      <div className="p-4 border-b border-[#F0F3EF] flex justify-between items-center">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-4 w-20" />
      </div>
      <table className="w-full text-left">
        <thead className="bg-[#F8FAF7] border-b border-[#DCE3DE]">
          <tr>
            <th className="py-3.5 px-4"><Skeleton className="h-3.5 w-24" /></th>
            <th className="py-3.5 px-4"><Skeleton className="h-3.5 w-32" /></th>
            <th className="py-3.5 px-4"><Skeleton className="h-3.5 w-28" /></th>
            <th className="py-3.5 px-4"><Skeleton className="h-3.5 w-24" /></th>
            <th className="py-3.5 px-4 text-right"><Skeleton className="h-3.5 w-28 ml-auto" /></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F0F3EF]">
          <TableRowSkeleton cols={5} />
          <TableRowSkeleton cols={5} />
          <TableRowSkeleton cols={5} />
          <TableRowSkeleton cols={5} />
          <TableRowSkeleton cols={5} />
        </tbody>
      </table>
    </div>
  </div>
)

/**
 * 2.3 Savings Management Skeleton (1:1 match to SavingsManagement.tsx)
 */
export const SavingsManagementSkeleton: React.FC = () => (
  <div className="space-y-6 animate-in fade-in duration-200">
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs">
      <div className="space-y-1.5">
        <Skeleton className="h-7 w-64 rounded-lg" />
        <Skeleton className="h-3.5 w-96 max-w-full" />
      </div>
      <Skeleton className="h-10 w-44 rounded-xl" variant="emerald" />
    </div>

    {/* 3 KPI Cards */}
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      <StatCardSkeleton highlight />
      <StatCardSkeleton />
      <StatCardSkeleton />
    </div>

    {/* 2 Tabs Bar */}
    <div className="flex border-b border-[#DCE3DE] gap-4">
      <Skeleton className="h-9 w-36 rounded-t-lg" />
      <Skeleton className="h-9 w-44 rounded-t-lg" />
    </div>

    {/* Table */}
    <div className="bg-white rounded-2xl border border-[#DCE3DE] shadow-xs overflow-hidden">
      <table className="w-full text-left">
        <thead className="bg-[#F8FAF7] border-b border-[#DCE3DE]">
          <tr>
            {Array.from({ length: 6 }).map((_, i) => (
              <th key={i} className="py-3 px-3"><Skeleton className="h-3.5 w-20" /></th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F0F3EF]">
          <TableRowSkeleton cols={6} />
          <TableRowSkeleton cols={6} />
          <TableRowSkeleton cols={6} />
          <TableRowSkeleton cols={6} />
        </tbody>
      </table>
    </div>
  </div>
)

/**
 * 2.4 Loan Management Skeleton (1:1 match to LoanManagement.tsx)
 */
export const LoanManagementSkeleton: React.FC = () => (
  <div className="space-y-6 animate-in fade-in duration-200">
    {/* Header with 3 Tabs */}
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs">
      <div className="space-y-1.5">
        <Skeleton className="h-7 w-60 rounded-lg" />
        <Skeleton className="h-3.5 w-80 max-w-full" />
      </div>
      <div className="flex items-center gap-1.5 bg-[#F8FAF7] p-1 rounded-xl border border-[#DCE3DE]">
        <Skeleton className="h-8 w-28 rounded-lg" />
        <Skeleton className="h-8 w-32 rounded-lg" />
        <Skeleton className="h-8 w-24 rounded-lg" />
      </div>
    </div>

    {/* Dual Approval Box */}
    <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200 flex flex-col md:flex-row justify-between items-center gap-3">
      <div className="space-y-1 flex-1">
        <Skeleton className="h-4 w-48" variant="emerald" />
        <Skeleton className="h-3 w-96 max-w-full" />
      </div>
      <div className="text-right space-y-1">
        <Skeleton className="h-3 w-28 ml-auto" />
        <Skeleton className="h-5 w-36 ml-auto" variant="emerald" />
      </div>
    </div>

    {/* Table */}
    <div className="bg-white rounded-2xl border border-[#DCE3DE] shadow-xs overflow-hidden">
      <table className="w-full text-left">
        <thead className="bg-[#F8FAF7] border-b border-[#DCE3DE]">
          <tr>
            {Array.from({ length: 7 }).map((_, i) => (
              <th key={i} className="py-3 px-3"><Skeleton className="h-3.5 w-20" /></th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F0F3EF]">
          <TableRowSkeleton cols={7} />
          <TableRowSkeleton cols={7} />
          <TableRowSkeleton cols={7} />
          <TableRowSkeleton cols={7} />
        </tbody>
      </table>
    </div>
  </div>
)

/**
 * 2.5 Cash Management Skeleton (1:1 match to CashManagement.tsx)
 */
export const CashManagementSkeleton: React.FC = () => (
  <div className="space-y-6 animate-in fade-in duration-200">
    <div className="bg-white p-6 rounded-2xl border border-stone-200/90 shadow-xs space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <Skeleton className="h-6 w-44 rounded-full" variant="emerald" />
          <Skeleton className="h-7 w-64 rounded-lg" />
          <Skeleton className="h-3.5 w-96 max-w-full" />
        </div>
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-9 w-36 rounded-xl" />
          <Skeleton className="h-9 w-40 rounded-xl" variant="emerald" />
        </div>
      </div>
      <div className="flex gap-2 pt-4 border-t border-stone-100">
        <Skeleton className="h-9 w-36 rounded-xl" variant="emerald" />
        <Skeleton className="h-9 w-40 rounded-xl" />
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      <StatCardSkeleton highlight />
      <StatCardSkeleton />
      <StatCardSkeleton />
    </div>

    <div className="bg-white rounded-2xl border border-stone-200/90 shadow-xs overflow-hidden">
      <table className="w-full text-left">
        <thead className="bg-stone-50 border-b border-stone-200">
          <tr>
            {Array.from({ length: 6 }).map((_, i) => (
              <th key={i} className="py-3 px-3"><Skeleton className="h-3.5 w-20" /></th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100">
          <TableRowSkeleton cols={6} />
          <TableRowSkeleton cols={6} />
          <TableRowSkeleton cols={6} />
          <TableRowSkeleton cols={6} />
        </tbody>
      </table>
    </div>
  </div>
)

/**
 * 2.6 Inventory Management Skeleton (1:1 match to InventoryManagement.tsx)
 */
export const InventoryManagementSkeleton: React.FC = () => (
  <div className="space-y-6 animate-in fade-in duration-200">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs">
      <div className="space-y-1.5">
        <Skeleton className="h-6 w-48 rounded-full" variant="emerald" />
        <Skeleton className="h-7 w-56 rounded-lg" />
        <Skeleton className="h-3.5 w-80 max-w-full" />
      </div>
      <Skeleton className="h-10 w-40 rounded-xl" variant="emerald" />
    </div>

    {/* 4 Metric Cards */}
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCardSkeleton highlight />
      <StatCardSkeleton />
      <StatCardSkeleton />
      <StatCardSkeleton />
    </div>

    {/* Search & Filters */}
    <div className="bg-white p-4 rounded-2xl border border-[#DCE3DE] shadow-xs flex gap-3">
      <Skeleton className="h-10 flex-1 rounded-xl" />
      <Skeleton className="h-10 w-32 rounded-xl" />
      <Skeleton className="h-10 w-32 rounded-xl" />
    </div>

    <div className="bg-white rounded-2xl border border-[#DCE3DE] shadow-xs overflow-hidden">
      <table className="w-full text-left">
        <thead className="bg-[#F8FAF7] border-b border-[#DCE3DE]">
          <tr>
            {Array.from({ length: 6 }).map((_, i) => (
              <th key={i} className="py-3 px-3"><Skeleton className="h-3.5 w-20" /></th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F0F3EF]">
          <TableRowSkeleton cols={6} />
          <TableRowSkeleton cols={6} />
          <TableRowSkeleton cols={6} />
          <TableRowSkeleton cols={6} />
        </tbody>
      </table>
    </div>
  </div>
)

/**
 * 2.7 Officer Management Skeleton (1:1 match to OfficerManagement.tsx)
 */
export const OfficerManagementSkeleton: React.FC = () => (
  <div className="space-y-6 animate-in fade-in duration-200">
    <div className="bg-white rounded-3xl p-6 lg:p-7 border border-[#DCE3DE] shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-5">
      <div className="space-y-1.5">
        <Skeleton className="h-6 w-48 rounded-full" variant="emerald" />
        <Skeleton className="h-7 sm:h-8 w-64 rounded-lg" />
        <Skeleton className="h-3.5 w-96 max-w-full" />
      </div>
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-36 rounded-xl" />
        <Skeleton className="h-10 w-40 rounded-xl" variant="emerald" />
      </div>
    </div>

    {/* 4 Metric Cards */}
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCardSkeleton highlight />
      <StatCardSkeleton />
      <StatCardSkeleton />
      <StatCardSkeleton />
    </div>

    <div className="bg-white rounded-2xl border border-[#DCE3DE] shadow-xs overflow-hidden">
      <table className="w-full text-left">
        <thead className="bg-[#F8FAF7] border-b border-[#DCE3DE]">
          <tr>
            {Array.from({ length: 5 }).map((_, i) => (
              <th key={i} className="py-3 px-3"><Skeleton className="h-3.5 w-24" /></th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F0F3EF]">
          <TableRowSkeleton cols={5} />
          <TableRowSkeleton cols={5} />
          <TableRowSkeleton cols={5} />
          <TableRowSkeleton cols={5} />
        </tbody>
      </table>
    </div>
  </div>
)

/**
 * 2.8 Financial Reports Skeleton (1:1 match to FinancialReports.tsx)
 */
export const FinancialReportsSkeleton: React.FC = () => (
  <div className="space-y-6 animate-in fade-in duration-200">
    {/* Header Control Card */}
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-[#DCE3DE] shadow-xs">
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <Skeleton className="w-2 h-2 rounded-full" variant="emerald" />
          <Skeleton className="h-3 w-40" />
        </div>
        <Skeleton className="h-7 w-64 rounded-lg" />
        <Skeleton className="h-3.5 w-96 max-w-full" />
      </div>
      <div className="flex items-center gap-2.5">
        <div className="flex bg-[#F0F3EF] p-1 rounded-xl border border-[#DCE3DE] gap-1">
          <Skeleton className="h-8 w-24 rounded-lg" />
          <Skeleton className="h-8 w-24 rounded-lg" />
          <Skeleton className="h-8 w-24 rounded-lg" />
        </div>
        <Skeleton className="h-10 w-36 rounded-xl" variant="emerald" />
      </div>
    </div>

    {/* Document Sheet */}
    <div className="bg-white rounded-2xl p-6 sm:p-10 border border-[#DCE3DE] shadow-xs space-y-6">
      {/* Letterhead Skeleton */}
      <div className="border-b-[3px] border-b-black pb-3">
        <div className="flex items-center gap-4 sm:gap-6">
          <Skeleton className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl shrink-0" />
          <div className="flex-1 space-y-1.5 text-center">
            <Skeleton className="h-5 w-3/4 mx-auto" />
            <Skeleton className="h-3.5 w-2/3 mx-auto" />
            <Skeleton className="h-3 w-1/2 mx-auto" />
            <Skeleton className="h-2.5 w-1/3 mx-auto" />
          </div>
        </div>
        <div className="border-b border-black mt-1" />
      </div>

      {/* Meta Bar */}
      <div className="py-2.5 px-4 bg-stone-50 border border-stone-200 rounded-xl flex justify-between items-center">
        <div className="space-y-1">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-3 w-32" />
        </div>
        <div className="space-y-1 text-right">
          <Skeleton className="h-3 w-36 ml-auto" />
          <Skeleton className="h-3 w-28 ml-auto" />
        </div>
      </div>

      {/* 2-Column Balance Sheet (Aktiva vs Pasiva) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-stone-300 p-4 sm:p-5 bg-stone-50/60 space-y-3">
          <div className="flex justify-between pb-2 border-b-2 border-stone-300">
            <Skeleton className="h-4 w-36" variant="emerald" />
            <Skeleton className="h-3 w-12" />
          </div>
          <div className="space-y-2.5 pt-1">
            <div className="flex justify-between py-1.5 border-b border-stone-200">
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-4 w-28" />
            </div>
            <div className="flex justify-between py-1.5 border-b border-stone-200">
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-4 w-28" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t-2 border-stone-900 flex justify-between">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-5 w-32" variant="emerald" />
          </div>
        </div>

        <div className="rounded-xl border border-stone-300 p-4 sm:p-5 bg-stone-50/60 space-y-3">
          <div className="flex justify-between pb-2 border-b-2 border-stone-300">
            <Skeleton className="h-4 w-36" variant="emerald" />
            <Skeleton className="h-3 w-12" />
          </div>
          <div className="space-y-2.5 pt-1">
            <div className="flex justify-between py-1.5 border-b border-stone-200">
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-4 w-28" />
            </div>
            <div className="flex justify-between py-1.5 border-b border-stone-200">
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-4 w-28" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t-2 border-stone-900 flex justify-between">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-5 w-32" variant="emerald" />
          </div>
        </div>
      </div>

      {/* 4-Column Signature Block */}
      <div className="pt-8 border-t-2 border-stone-300 mt-8 space-y-4">
        <Skeleton className="h-3 w-32 ml-auto" />
        <Skeleton className="h-3.5 w-64 mx-auto mb-6" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex flex-col justify-between h-36 border border-stone-200 p-2.5 rounded-xl bg-stone-50/40 text-center">
              <Skeleton className="h-3 w-24 mx-auto" />
              <Skeleton className="h-3.5 w-32 mx-auto" />
              <Skeleton className="h-2.5 w-20 mx-auto" />
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
)

/**
 * 2.9 Audit Trail Skeleton (1:1 match to AuditTrailPage.tsx)
 */
export const AuditTrailSkeleton: React.FC = () => (
  <div className="space-y-6 animate-in fade-in duration-200">
    <div className="rounded-3xl bg-white p-6 sm:p-7 border border-[#DCE3DE] shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
      <div className="space-y-1.5 max-w-2xl">
        <div className="flex items-center gap-2">
          <Skeleton className="h-6 w-48 rounded-full" variant="emerald" />
          <Skeleton className="h-6 w-36 rounded-lg font-mono" />
        </div>
        <Skeleton className="h-7 sm:h-8 w-64 rounded-lg" />
        <Skeleton className="h-3.5 w-96 max-w-full" />
      </div>
      <div className="flex items-center gap-3">
        <div className="px-4 py-3 rounded-2xl bg-[#F8FAF7] border border-[#DCE3DE] space-y-1">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-5 w-10" />
        </div>
        <div className="px-4 py-3 rounded-2xl bg-emerald-50/60 border border-emerald-200/60 space-y-1">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-5 w-10" />
        </div>
        <Skeleton className="h-11 w-32 rounded-xl" />
      </div>
    </div>

    {/* Toolbar */}
    <div className="bg-white p-4 rounded-2xl border border-[#DCE3DE] shadow-xs flex gap-3">
      <Skeleton className="h-10 flex-1 rounded-xl" />
      <Skeleton className="h-10 w-28 rounded-xl" />
      <Skeleton className="h-10 w-28 rounded-xl" />
      <Skeleton className="h-10 w-28 rounded-xl" />
    </div>

    <div className="bg-white rounded-3xl border border-[#DCE3DE] shadow-xs overflow-hidden">
      <table className="w-full text-left">
        <thead className="bg-[#F8FAF7] border-b border-[#DCE3DE]">
          <tr>
            {Array.from({ length: 5 }).map((_, i) => (
              <th key={i} className="py-3.5 px-4"><Skeleton className="h-3.5 w-24" /></th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F0F3EF]">
          <TableRowSkeleton cols={5} />
          <TableRowSkeleton cols={5} />
          <TableRowSkeleton cols={5} />
          <TableRowSkeleton cols={5} />
        </tbody>
      </table>
    </div>
  </div>
)

/**
 * 2.10 CMS Management Skeleton (1:1 match to CmsManagement.tsx)
 */
export const CmsManagementSkeleton: React.FC = () => (
  <div className="space-y-6 animate-in fade-in duration-200">
    <div className="bg-white p-6 sm:p-7 rounded-3xl border border-[#DCE3DE] shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
      <div className="space-y-1.5">
        <Skeleton className="h-6 w-44 rounded-full" variant="emerald" />
        <Skeleton className="h-7 w-60 rounded-lg" />
        <Skeleton className="h-3.5 w-96 max-w-full" />
      </div>
      <Skeleton className="h-10 w-44 rounded-xl" variant="emerald" />
    </div>

    {/* Section Tabs (Hero, About, Services, Gallery, FAQ, Contact) */}
    <div className="flex items-center gap-2 overflow-x-auto pb-1">
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} className="h-10 w-28 rounded-xl shrink-0" />
      ))}
    </div>

    {/* Form & Live Mockup Grid */}
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 bg-white p-6 sm:p-7 rounded-3xl border border-[#DCE3DE] shadow-xs space-y-4">
        <Skeleton className="h-5 w-44" />
        <div className="space-y-3.5">
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-36" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 bg-white p-6 sm:p-7 rounded-3xl border border-[#DCE3DE] shadow-xs space-y-4">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-48 w-full rounded-2xl" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-full" />
        </div>
      </div>
    </div>
  </div>
)

// =====================================================================
// 3. MEMBER PORTAL SKELETONS (1:1 TAB ALIGNMENT)
// =====================================================================

/**
 * 3.1 Member Dashboard Skeleton (1:1 match to MemberDashboard.tsx)
 */
export const MemberDashboardSkeleton: React.FC = () => (
  <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-200">
    {/* Welcome Bar with Name & 2 Action Buttons */}
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 sm:p-7 rounded-2xl border border-[#DCE3DE] shadow-xs">
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <Skeleton className="h-5 w-24 rounded-full" variant="emerald" />
          <Skeleton className="h-3 w-36 font-mono" />
        </div>
        <Skeleton className="h-8 w-56 rounded-lg" />
        <Skeleton className="h-3.5 w-96 max-w-full" />
      </div>
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
        <Skeleton className="h-9 w-48 rounded-xl" />
        <Skeleton className="h-9 w-36 rounded-xl" variant="emerald" />
      </div>
    </div>

    {/* 3 KPI Overview Cards */}
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
      <StatCardSkeleton highlight />
      <StatCardSkeleton />
      <StatCardSkeleton />
    </div>

    {/* Recent Transactions Card */}
    <div className="bg-white rounded-2xl border border-[#DCE3DE] shadow-xs p-6 space-y-4">
      <div className="flex justify-between items-center pb-3 border-b border-[#F0F3EF]">
        <Skeleton className="h-4 w-44" />
        <Skeleton className="h-3 w-20" />
      </div>
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex justify-between items-center py-2.5 border-b border-[#F0F3EF] last:border-none">
            <div className="flex items-center gap-3">
              <Skeleton className="w-10 h-10 rounded-xl" />
              <div className="space-y-1">
                <Skeleton className="h-3.5 w-36" />
                <Skeleton className="h-2.5 w-24" />
              </div>
            </div>
            <Skeleton className="h-4 w-28 tabular-nums" />
          </div>
        ))}
      </div>
    </div>
  </div>
)

/**
 * 3.2 Member Savings Page Skeleton
 */
export const MemberSavingsSkeleton: React.FC = () => (
  <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-200">
    <div className="flex justify-between items-center bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs">
      <div className="space-y-1.5">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-3.5 w-80" />
      </div>
      <Skeleton className="h-10 w-36 rounded-xl" variant="emerald" />
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <StatCardSkeleton highlight />
      <StatCardSkeleton />
      <StatCardSkeleton />
    </div>
    <div className="bg-white rounded-2xl border border-[#DCE3DE] p-6 space-y-3">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-32 w-full rounded-xl" />
    </div>
  </div>
)

/**
 * 3.3 Member Loan Page Skeleton
 */
export const MemberLoanSkeleton: React.FC = () => (
  <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-200">
    <div className="flex justify-between items-center bg-white p-6 rounded-2xl border border-[#DCE3DE] shadow-xs">
      <div className="space-y-1.5">
        <Skeleton className="h-7 w-60" />
        <Skeleton className="h-3.5 w-80" />
      </div>
      <Skeleton className="h-10 w-44 rounded-xl" variant="emerald" />
    </div>
    <div className="p-6 rounded-2xl bg-white border border-[#DCE3DE] space-y-4">
      <Skeleton className="h-5 w-48" />
      <Skeleton className="h-20 w-full rounded-xl" />
    </div>
  </div>
)

/**
 * 3.4 Member Transactions Page Skeleton
 */
export const MemberTransactionsSkeleton: React.FC = () => (
  <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-200">
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 sm:p-7 rounded-2xl border border-[#DCE3DE] shadow-xs">
      <div className="space-y-1.5">
        <Skeleton className="h-7 w-64" />
        <Skeleton className="h-3.5 w-96" />
      </div>
    </div>
    <div className="bg-white rounded-2xl border border-[#DCE3DE] shadow-xs p-6 space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <Skeleton className="h-10 w-full sm:w-72 rounded-xl" />
        <Skeleton className="h-10 w-36 rounded-xl" />
      </div>
      <div className="space-y-3 pt-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <TableRowSkeleton key={i} cols={5} />
        ))}
      </div>
    </div>
  </div>
)

// =====================================================================
// 4. PUBLIC PORTAL SKELETON (1:1 LANDING PAGE ALIGNMENT)
// =====================================================================

/**
 * Public Landing Page Skeleton (1:1 match to Navbar + Hero + TrustPillars)
 */
export const PublicLandingSkeleton: React.FC = () => (
  <div className="min-h-screen bg-[#F7F8F5] space-y-12 pb-16 animate-in fade-in duration-200">
    {/* Floating Navbar Pill */}
    <div className="fixed top-3 sm:top-4 left-0 right-0 z-50 px-4 sm:px-6 pointer-events-none">
      <div className="max-w-[1280px] mx-auto pointer-events-auto">
        <div className="rounded-full px-4 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between border bg-white/95 backdrop-blur-xl border-stone-300/80 shadow-md">
          <div className="flex items-center gap-3">
            <Skeleton className="w-8 h-8 rounded-full" />
            <div className="space-y-1">
              <Skeleton className="h-3.5 w-36" />
              <Skeleton className="h-2 w-20" />
            </div>
          </div>
          <div className="hidden lg:flex items-center gap-6">
            <Skeleton className="h-3.5 w-16" />
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-3.5 w-16" />
            <Skeleton className="h-3.5 w-24" />
          </div>
          <Skeleton className="h-9 w-28 rounded-full" variant="emerald" />
        </div>
      </div>
    </div>

    {/* Hero Section */}
    <div className="max-w-5xl mx-auto text-center px-4 pt-28 sm:pt-36 space-y-6">
      <Skeleton className="h-7 w-60 mx-auto rounded-full" variant="emerald" />
      <div className="space-y-3">
        <Skeleton className="h-10 sm:h-14 w-4/5 mx-auto rounded-2xl" />
        <Skeleton className="h-10 sm:h-14 w-3/5 mx-auto rounded-2xl" />
      </div>
      <Skeleton className="h-4 w-2/3 mx-auto" />
      <div className="flex justify-center gap-3 pt-3">
        <Skeleton className="h-12 w-40 rounded-2xl" variant="emerald" />
        <Skeleton className="h-12 w-40 rounded-2xl" />
      </div>
    </div>

    {/* 4 Trust Pillars */}
    <div className="max-w-6xl mx-auto px-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-8">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="bg-white p-6 rounded-3xl border border-[#DCE3DE] shadow-xs space-y-3">
          <Skeleton className="w-12 h-12 rounded-2xl" variant="emerald" />
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-4/5" />
        </div>
      ))}
    </div>
  </div>
)

export default Skeleton
