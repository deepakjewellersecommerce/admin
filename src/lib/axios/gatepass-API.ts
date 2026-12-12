import instance from "./instance";

export const GATE_PASS_FLOWS = ["STORE_DISPLAY_TRANSFER", "CUSTOMER_APPROVAL", "REPAIR_RETURN", "SUPER_ADMIN_RELEASE", "MOBILE_KART", "QUICK_COMMERCE", "ONLINE_ORDER"] as const;
export type GatePassFlow = (typeof GATE_PASS_FLOWS)[number];
export type GatePassPolicy = { _id: string; flow: GatePassFlow; isConfigured: boolean; slaMinutes?: number; reminderOffsetsMinutes?: number[]; overdueAction?: string; repeatEveryMinutes?: number; maxEscalations?: number; escalationRecipients?: Array<{ name?: string; channel?: string; address?: string; verifiedAt?: string; roleId?: string }>; extension?: { allowed?: boolean; minutes?: number; maxExtensions?: number }; [key: string]: any };
export type GatePass = { _id: string; passNumber?: string; flow?: GatePassFlow; type?: string; status?: string; items?: any[]; fromNode?: any; toParty?: any; dueAt?: string; expectedReturnAt?: string; approvals?: any[]; auditTrail?: any[]; invoice?: any; [key: string]: any };
export type Transfer = { _id: string; status?: string; fromNode?: any; toNode?: any; rfidCodes?: string[]; quantity?: number; reference?: any; reason?: string; approval?: any; createdAt?: string; [key: string]: any };

const gatepassAPI = {
  policies: (params?: Record<string, unknown>) => instance.get("/api/admin/gate-pass-policies", { params }),
  createPolicy: (payload: Partial<GatePassPolicy>) => instance.post("/api/admin/gate-pass-policies", payload),
  updatePolicy: (id: string, payload: Partial<GatePassPolicy>) => instance.patch(`/api/admin/gate-pass-policies/${id}`, payload),
  testSend: (id: string, payload: Record<string, unknown>) => instance.post(`/api/admin/gate-pass-policies/${id}/test-send`, payload),
  passes: (params?: Record<string, unknown>) => instance.get("/api/admin/gate-passes", { params }),
  overdue: (params?: Record<string, unknown>) => instance.get("/api/admin/gate-passes/overdue", { params }),
  pass: (id: string) => instance.get(`/api/admin/gate-passes/${id}`),
  issue: (payload: Record<string, unknown>) => instance.post("/api/admin/gate-passes", payload),
  action: (id: string, action: "approve" | "receive" | "return" | "close" | "convert-to-invoice" | "escalate", payload: Record<string, unknown> = {}) => instance.post(`/api/admin/gate-passes/${id}/${action}`, payload),
  transfers: (params?: Record<string, unknown>) => instance.get("/api/admin/inventory/transfers", { params }),
  createTransfer: (payload: Record<string, unknown>) => instance.post("/api/admin/inventory/transfers", payload),
  authorizeTransfer: (id: string, payload: Record<string, unknown>) => instance.post(`/api/admin/inventory/transfers/${id}/authorize`, payload),
  receiveTransfer: (id: string, payload: Record<string, unknown>) => instance.post(`/api/admin/inventory/transfers/${id}/receive`, payload),
  cancelTransfer: (id: string, payload: Record<string, unknown> = {}) => instance.post(`/api/admin/inventory/transfers/${id}/cancel`, payload),
  lifecycleConfig: () => instance.get("/api/admin/lifecycle/config"),
  saveLifecycleConfig: (payload: Record<string, unknown>) => instance.put("/api/admin/lifecycle/config", payload),
  publishLifecycle: (payload: Record<string, unknown> = {}) => instance.post("/api/admin/lifecycle/publish", payload),
  lifecycleEvents: (params?: Record<string, unknown>) => instance.get("/api/admin/lifecycle/events", { params }),
  transitionLifecycle: (payload: Record<string, unknown>) => instance.post("/api/admin/lifecycle/transition", payload),
};
export default gatepassAPI;
