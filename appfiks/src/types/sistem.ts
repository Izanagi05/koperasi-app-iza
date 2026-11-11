// Domain Type Definitions: Sistem, Audit Trail & CMS

import type { Role } from './auth';

export type RecordStatus = 'DRAFT' | 'APPROVED' | 'ACTIVE' | 'INACTIVE' | 'POSTED' | 'CANCELLED';

export interface LogAuditLog {
  id: string;
  timestamp: string;
  userName: string;
  userRole: Role;
  action:
    | 'CREATE'
    | 'UPDATE'
    | 'DELETE'
    | 'VERIFY'
    | 'APPROVE'
    | 'DISBURSE'
    | 'EXTEND'
    | 'POST'
    | 'CANCEL'
    | 'PAY'
    | 'CLOSE'
    | 'CALCULATE'
    | string;
  module:
    | 'ANGGOTA'
    | 'SIMPANAN'
    | 'PINJAMAN'
    | 'KAS'
    | 'PENGATURAN'
    | 'AKUNTANSI'
    | 'PERSEDIAAN'
    | 'INVENTARIS'
    | 'SHU'
    | 'KONTEN'
    | 'PENGGUNA'
    | string;
  entityId: string;
  description: string;
}

export interface LogAuditTrailRecord {
  id: string;
  userId?: string;
  action: string;
  module: string;
  tableName?: string;
  dataId?: string;
  previousData?: unknown;
  nextData?: unknown;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
}

export interface SystemSetting<T = unknown> {
  id: string;
  key: string;
  value: T;
  valueType: 'STRING' | 'INTEGER' | 'BOOLEAN' | 'DECIMAL' | 'JSON';
  description?: string;
  updatedBy: string;
  updatedAt: string;
}

export interface CmsPage {
  id: string;
  slug: string;
  title: string;
  status: 'DRAFT' | 'PUBLISHED';
  createdBy: string;
  updatedBy: string;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CmsContentBlock {
  id: string;
  pageId: string;
  code: string;
  type: string;
  title?: string;
  content: unknown;
  displayOrder: number;
  isActive: boolean;
  updatedBy: string;
  updatedAt: string;
}

export interface CmsMedia {
  id: string;
  filename: string;
  location: string;
  mimeType: string;
  altText?: string;
  uploadedBy: string;
  createdAt: string;
}

