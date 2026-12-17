export type WarrantyReason = 'CANNOT_LOGIN' | 'LOCKED' | 'WRONG_INFO' | 'OTHER';

export const WARRANTY_REASON_LABELS: Record<WarrantyReason, string> = {
  CANNOT_LOGIN: 'Không đăng nhập được',
  LOCKED: 'Tài khoản bị khóa',
  WRONG_INFO: 'Sai thông tin',
  OTHER: 'Khác',
};

export type WarrantyClaimStatus =
  | 'REQUESTED'
  | 'APPROVED'
  | 'REJECTED'
  | 'FULFILLED'
  | 'CANCELLED';

export type WarrantyStatus = WarrantyClaimStatus;

export interface AdminWarrantyClaim {
  id: string;
  accountId: string;
  orderItemId: string;
  originalInventoryItemId: string;
  replacementInventoryItemId: string | null;
  status: WarrantyClaimStatus;
  reason: string;
  adminNote: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminWarrantyClaimEnriched extends AdminWarrantyClaim {
  customerEmail?: string | null;
  customerName?: string | null;
}

export interface CreateWarrantyClaimRequest {
  orderItemId: string;
  reason: string;
}

export interface ResolveWarrantyClaimRequest {
  status: 'APPROVED' | 'REJECTED' | 'FULFILLED';
  reason?: string;
  replacementInventoryItemId?: string;
}

export interface AdminWarrantyClaimsQuery {
  page?: number;
  pageSize?: number;
  status?: WarrantyClaimStatus;
  accountId?: string;
}
