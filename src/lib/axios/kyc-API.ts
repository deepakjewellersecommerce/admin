import instance from "./instance";

export type KycStatus = "PENDING" | "VERIFIED" | "REJECTED" | "EXPIRED" | "PURGED";
export type KycPurpose = "JANGAD" | "HIGH_VALUE_SALE" | "REGULATORY" | "OTHER";
export type KycDocumentType = "AADHAAR" | "PAN" | "PASSPORT" | "DRIVING_LICENSE" | "VOTER_ID" | "OTHER";

export interface KycDocument {
  _id: string;
  customer?: string | { _id: string; name?: string; email?: string };
  purpose: KycPurpose;
  documentType: KycDocumentType;
  maskedNumber?: string;
  documentNumberMasked?: string;
  status: KycStatus;
  files?: Array<{ name?: string; mime?: string; size?: number; uploadedAt?: string }>;
  consent?: { givenAt?: string; version?: string; capturedBy?: string };
  retention?: { retainUntil?: string; legalHold?: boolean; legalHoldReason?: string };
  verifiedBy?: string;
  verifiedAt?: string;
  rejectionReason?: string;
  createdAt?: string;
  [key: string]: unknown;
}

export interface KycAccessLog {
  _id: string;
  actor?: string | { name?: string; email?: string };
  action: string;
  purpose?: string;
  ip?: string;
  createdAt?: string;
}

export interface KycRetentionPolicy {
  scope?: "CUSTOMER_KYC";
  retentionMonths: number | null;
  purgeMode: "HARD_DELETE" | "ANONYMIZE";
  graceDays: number;
  requiresApproval: boolean;
  legalHoldSupported: boolean;
  isConfigured: boolean;
  confirmedBy?: string;
  confirmedAt?: string;
  version?: number;
  effectiveFrom?: string;
}

export interface KycListParams { page?: number; limit?: number; status?: string; search?: string; }
export interface KycUploadPayload {
  purpose: KycPurpose;
  documentType: KycDocumentType;
  documentNumber: string;
  consentGiven: boolean;
  consentVersion: string;
  files: File[];
}

export const kycAPI = {
  getCustomerDocuments: (customerId: string, params: KycListParams = {}) =>
    instance.get(`/api/admin/customers/${customerId}/kyc`, { params }),
  uploadDocument: (customerId: string, payload: KycUploadPayload) => {
    const body = new FormData();
    body.append("purpose", payload.purpose);
    body.append("documentType", payload.documentType);
    body.append("documentNumber", payload.documentNumber);
    body.append("consentGiven", String(payload.consentGiven));
    body.append("consentVersion", payload.consentVersion);
    payload.files.forEach((file) => body.append("files", file));
    return instance.post(`/api/admin/customers/${customerId}/kyc`, body);
  },
  getDocument: (id: string) => instance.get(`/api/admin/kyc/${id}`),
  revealDocument: (id: string, reason: string) => instance.post(`/api/admin/kyc/${id}/reveal`, { reason }),
  verifyDocument: (id: string) => instance.post(`/api/admin/kyc/${id}/verify`),
  rejectDocument: (id: string, reason: string) => instance.post(`/api/admin/kyc/${id}/reject`, { reason }),
  setLegalHold: (id: string, payload: { legalHold: boolean; reason?: string }) => instance.post(`/api/admin/kyc/${id}/legal-hold`, payload),
  purgeDocument: (id: string, payload: { reason: string; approvalId?: string }) => instance.delete(`/api/admin/kyc/${id}`, { data: payload }),
  getExpiring: (params: { withinDays?: number; page?: number; limit?: number } = {}) => instance.get("/api/admin/kyc/expiring", { params }),
  getAccessLogs: (params: { customerId?: string; documentId?: string; page?: number; limit?: number } = {}) => instance.get("/api/admin/kyc/access-logs", { params }),
  getRetentionPolicy: () => instance.get("/api/admin/settings/kyc-retention"),
  updateRetentionPolicy: (payload: KycRetentionPolicy) => instance.put("/api/admin/settings/kyc-retention", payload),
  previewPurge: () => instance.post("/api/admin/kyc/purge/preview"),
  executePurge: (payload: { approvalId?: string; reason: string }) => instance.post("/api/admin/kyc/purge", payload),
};

export default kycAPI;
