import instance from "./instance";

export type AuditSettings = { schedule?: string; scheduledAt?: string; sealedSamplePercent: number; weightToleranceGrams: number; [key: string]: unknown };
export type AuditCycle = { _id: string; status?: string; startedAt?: string; completedAt?: string; boxesExpected?: number; boxesVerified?: number; boxesLocked?: number; piecesExpected?: number; piecesVerified?: number; weightDeltaGrams?: number; sealCount?: number; boxes?: AuditBox[]; stats?: Record<string, number>; [key: string]: unknown };
export type AuditBox = { _id: string; box?: string | { _id: string; code?: string; name?: string }; status?: string; result?: string; expectedCount?: number; verifiedCount?: number; weightDeltaGrams?: number; discrepancies?: Array<{ type?: string; tag?: string; message?: string }>; [key: string]: unknown };
export type Pouch = { _id: string; rfidCode?: string; lotNumber?: string; material?: string; quantity?: number; grossWeight?: number; netWeight?: number; status?: string; node?: string | { _id: string; code?: string; name?: string }; weighments?: PouchWeighment[]; [key: string]: unknown };
export type PouchWeighment = { _id?: string; quantity?: number; grossWeight?: number; netWeight?: number; weightCaptureId?: string; reason?: string; createdAt?: string; performedBy?: string | { name?: string } };
export type ListFilters = Record<string, string | number | boolean | undefined>;

const api = {
  cycles: (params: ListFilters = {}) => instance.get("/api/admin/audits/cycles", { params }),
  cycle: (id: string) => instance.get(`/api/admin/audits/cycles/${id}`),
  startCycle: (payload: Record<string, unknown>) => instance.post("/api/admin/audits/cycles", payload),
  scan: (id: string, payload: Record<string, unknown>) => instance.post(`/api/admin/audits/cycles/${id}/scan`, payload),
  lockBox: (boxId: string, payload: Record<string, unknown>) => instance.post(`/api/admin/audits/boxes/${boxId}/lock`, payload),
  unlockBox: (boxId: string, payload: Record<string, unknown>) => instance.post(`/api/admin/audits/boxes/${boxId}/unlock`, payload),
  resolveBox: (boxId: string, payload: Record<string, unknown>) => instance.post(`/api/admin/audits/boxes/${boxId}/resolve`, payload),
  pdf: (id: string) => instance.get(`/api/admin/audits/cycles/${id}/pdf`, { responseType: "blob" }),
  settings: () => instance.get("/api/admin/settings/audit"),
  updateSettings: (payload: Partial<AuditSettings>) => instance.patch("/api/admin/settings/audit", payload),
  pouches: (params: ListFilters = {}) => instance.get("/api/admin/inventory/pouches", { params }),
  pouch: (id: string) => instance.get(`/api/admin/inventory/pouches/${id}`),
  createPouch: (payload: Record<string, unknown>) => instance.post("/api/admin/inventory/pouches", payload),
  reweigh: (id: string, payload: Record<string, unknown>) => instance.post(`/api/admin/inventory/pouches/${id}/reweigh`, payload),
  split: (id: string, payload: Record<string, unknown>) => instance.post(`/api/admin/inventory/pouches/${id}/split`, payload),
  merge: (id: string, payload: Record<string, unknown>) => instance.post(`/api/admin/inventory/pouches/${id}/merge`, payload),
};
export default api;
