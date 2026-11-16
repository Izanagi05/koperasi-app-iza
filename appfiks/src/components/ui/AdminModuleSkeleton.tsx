import React from "react";
import {
  AdminDashboardSkeleton,
  MemberManagementSkeleton,
  SavingsManagementSkeleton,
  LoanManagementSkeleton,
  CashManagementSkeleton,
  InventoryManagementSkeleton,
  OfficerManagementSkeleton,
  FinancialReportsSkeleton,
  AuditTrailSkeleton,
  CmsManagementSkeleton,
} from "./Skeleton";

interface AdminModuleSkeletonProps {
  pathname?: string;
}

export const AdminModuleSkeleton: React.FC<AdminModuleSkeletonProps> = ({
  pathname = "",
}) => {
  const p = (pathname || "").toLowerCase();

  if (p.includes("/keanggotaan")) {
    return <MemberManagementSkeleton />;
  }
  if (p.includes("/simpanan")) {
    return <SavingsManagementSkeleton />;
  }
  if (p.includes("/pinjaman")) {
    return <LoanManagementSkeleton />;
  }
  if (p.includes("/keuangan")) {
    return <CashManagementSkeleton />;
  }
  if (p.includes("/persediaan")) {
    return <InventoryManagementSkeleton />;
  }
  if (p.includes("/inventaris-kantor")) {
    return <InventoryManagementSkeleton />;
  }
  if (p.includes("/akuntansi") || p.includes("/laporan") || p.includes("/shu")) {
    return <FinancialReportsSkeleton />;
  }
  if (
    p.includes("/pengguna") ||
    p.includes("/peran") ||
    p.includes("/hak-akses")
  ) {
    return <OfficerManagementSkeleton />;
  }
  if (p.includes("/konten") || p.includes("/cms")) {
    return <CmsManagementSkeleton />;
  }
  if (p.includes("/audit-log")) {
    return <AuditTrailSkeleton />;
  }

  return <AdminDashboardSkeleton />;
};

export default AdminModuleSkeleton;
