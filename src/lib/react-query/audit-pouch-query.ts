import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import api, { type AuditCycle, type AuditSettings, type ListFilters, type Pouch } from "../axios/audit-pouch-API";

export const unwrapAuditPouch = <T = any>(r: any): T => (r?.data?.data ?? r?.data ?? r) as T;
export const unwrapAuditPouchList = <T = any>(r: any): T[] => { const x = unwrapAuditPouch<any>(r); return Array.isArray(x) ? x : x?.items ?? x?.cycles ?? x?.pouches ?? []; };
const invalidate = (client: ReturnType<typeof useQueryClient>) => { client.invalidateQueries({ queryKey: ["audits"] }); client.invalidateQueries({ queryKey: ["pouches"] }); client.invalidateQueries({ queryKey: ["warehouse"] }); };
const mutate = <T,>(fn: (payload: T) => Promise<unknown>, message: string) => { const client = useQueryClient(); return useMutation({ mutationFn: fn, onSuccess: () => { invalidate(client); toast.success(message); }, onError: (e: any) => toast.error(e?.response?.data?.error?.message || e?.response?.data?.message || e?.message || "Request failed") }); };
export const useAuditCycles = (params: ListFilters = {}) => useQuery({ queryKey: ["audits", "cycles", params], queryFn: async () => unwrapAuditPouchList<AuditCycle>(await api.cycles(params)) });
export const useAuditCycle = (id?: string) => useQuery({ queryKey: ["audits", "cycle", id], queryFn: async () => unwrapAuditPouch<AuditCycle>(await api.cycle(id as string)), enabled: Boolean(id) });
export const useStartAudit = () => mutate((p: Record<string, unknown>) => api.startCycle(p), "Audit cycle started");
export const useSubmitAuditScan = () => mutate(({ id, ...payload }: { id: string } & Record<string, unknown>) => api.scan(id, payload), "Audit scan submitted");
export const useAuditBoxAction = (action: "lock" | "unlock" | "resolve") => mutate(({ boxId, ...payload }: { boxId: string } & Record<string, unknown>) => action === "lock" ? api.lockBox(boxId, payload) : action === "unlock" ? api.unlockBox(boxId, payload) : api.resolveBox(boxId, payload), `Box ${action} request submitted`);
export const useAuditPdf = () => useMutation({ mutationFn: async (id: string) => unwrapAuditPouch<Blob>(await api.pdf(id)) });
export const useAuditSettings = () => useQuery({ queryKey: ["audits", "settings"], queryFn: async () => unwrapAuditPouch<AuditSettings>(await api.settings()) });
export const useUpdateAuditSettings = () => mutate((p: Partial<AuditSettings>) => api.updateSettings(p), "Audit settings saved");
export const usePouches = (params: ListFilters = {}) => useQuery({ queryKey: ["pouches", params], queryFn: async () => unwrapAuditPouchList<Pouch>(await api.pouches(params)) });
export const usePouch = (id?: string) => useQuery({ queryKey: ["pouches", "detail", id], queryFn: async () => unwrapAuditPouch<Pouch>(await api.pouch(id as string)), enabled: Boolean(id) });
export const usePouchMutation = (action: "create" | "reweigh" | "split" | "merge") => mutate((args: Record<string, unknown>) => { const { id, ...payload } = args; return action === "create" ? api.createPouch(payload) : action === "reweigh" ? api.reweigh(String(id), payload) : action === "split" ? api.split(String(id), payload) : api.merge(String(id), payload); }, `Pouch ${action} successful`);
