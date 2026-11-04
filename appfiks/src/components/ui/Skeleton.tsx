// Loading Skeleton Component for data-driven pages
// Provides visual loading feedback without blank screens

import React from 'react'

interface SkeletonProps {
  className?: string
  width?: string
  height?: string
}

export const Skeleton: React.FC<SkeletonProps> = ({ className = '', width, height }) => (
  <div
    className={`animate-pulse rounded-lg bg-[#E8ECE9] ${className}`}
    style={{ width, height }}
  />
)

// Pre-built skeleton patterns
export const StatCardSkeleton: React.FC = () => (
  <div className="rounded-2xl p-5 border border-[#DCE3DE] bg-white">
    <div className="flex items-center justify-between mb-3">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-8 w-8 rounded-xl" />
    </div>
    <Skeleton className="h-7 w-32 mb-1.5" />
    <Skeleton className="h-3 w-40" />
  </div>
)

export const TableRowSkeleton: React.FC<{ cols?: number }> = ({ cols = 5 }) => (
  <tr className="border-b border-[#F0F3EF]">
    {Array.from({ length: cols }).map((_, i) => (
      <td key={i} className="py-3 px-2">
        <Skeleton className="h-4" width={`${60 + Math.random() * 40}%`} />
      </td>
    ))}
  </tr>
)

export const PageSkeleton: React.FC = () => (
  <div className="space-y-6">
    <div className="flex items-center justify-between">
      <div>
        <Skeleton className="h-8 w-48 mb-2" />
        <Skeleton className="h-4 w-72" />
      </div>
      <Skeleton className="h-10 w-32 rounded-xl" />
    </div>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
      <StatCardSkeleton />
      <StatCardSkeleton />
      <StatCardSkeleton />
    </div>
    <div className="bg-white rounded-2xl p-6 border border-[#DCE3DE]">
      <Skeleton className="h-5 w-40 mb-4" />
      <div className="space-y-2">
        <TableRowSkeleton />
        <TableRowSkeleton />
        <TableRowSkeleton />
        <TableRowSkeleton />
      </div>
    </div>
  </div>
)
