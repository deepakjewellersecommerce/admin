import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import gatepassAPI, { type GatePassPolicy } from "../axios/gatepass-API";

export const unwrapGatePass = (response: any) => response?.data?.data ?? response?.data ?? response;
export const unwrapGatePassList = <T = any>(response: any): T[] => {
  const raw = unwrapGatePass(response);
  return Array.isArray(raw) ? raw : raw?.items ?? raw?.passes ?? raw?.policies ?? raw?.transfers ?? raw?.events ?? [];
};
const reportError = (error: any, fallback: string) => toast.error(error?.response?.data?.error?.message || error?.response?.data?.message || error?.message || fallback);
const invalidate = (client: ReturnType<typeof useQueryClient>) => {
  client.invalidateQueries({ queryKey: ["gatepass"] });
  client.invalidateQueries({ queryKey: ["transfers"] });
  client.invalidateQueries({ queryKey: ["warehouse"] });
};
export const useGatePassPolicies = () => useQuery({ queryKey: ["gatepass", "policies"], queryFn: async () => unwrapGatePassList<GatePassPolicy>(await gatepassAPI.policies()) });
export const useGatePasses = (params: Record<string, unknown> = {}) => useQuery({ queryKey: ["gatepass", "passes", params], queryFn: async () => unwrapGatePassList(await gatepassAPI.passes(params)) });
export const useOverdueGatePasses = () => useQuery({ queryKey: ["gatepass", "overdue"], queryFn: async () => unwrapGatePassList(await gatepassAPI.overdue()) });
export const useGatePass = (id?: string) => useQuery({ queryKey: ["gatepass", "pass", id], queryFn: async () => { const raw = unwrapGatePass(await gatepassAPI.pass(id!)); return raw?.pass ?? raw; }, enabled: Boolean(id) });
export const useGatePassMutation = (success: string) => { const client = useQueryClient(); return useMutation({ mutationFn: (input: { id?: string; action?: "approve" | "receive" | "return" | "close" | "convert-to-invoice" | "escalate"; payload: Record<string, unknown> }) => input.id && input.action ? gatepassAPI.action(input.id, input.action, input.payload) : gatepassAPI.issue(input.payload), onSuccess: () => { invalidate(client); toast.success(success); }, onError: (e) => reportError(e, "Gate pass action failed") }); };
export const useSaveGatePassPolicy = () => { const client = useQueryClient(); return useMutation({ mutationFn: ({ id, payload }: { id?: string; payload: Partial<GatePassPolicy> }) => id ? gatepassAPI.updatePolicy(id, payload) : gatepassAPI.createPolicy(payload), onSuccess: () => { invalidate(client); toast.success("SLA policy saved"); }, onError: (e) => reportError(e, "Unable to save SLA policy") }); };
export const useTestGatePassRecipient = () => useMutation({ mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) => gatepassAPI.testSend(id, payload), onSuccess: () => toast.success("Test notification sent"), onError: (e) => reportError(e, "Test notification failed") });
export const useTransfers = (params: Record<string, unknown> = {}) => useQuery({ queryKey: ["transfers", params], queryFn: async () => unwrapGatePassList(await gatepassAPI.transfers(params)) });
export const useTransferMutation = (action: "create" | "authorize" | "receive" | "cancel") => { const client = useQueryClient(); return useMutation({ mutationFn: ({ id, payload }: { id?: string; payload: Record<string, unknown> }) => action === "create" ? gatepassAPI.createTransfer(payload) : action === "authorize" ? gatepassAPI.authorizeTransfer(id!, payload) : action === "receive" ? gatepassAPI.receiveTransfer(id!, payload) : gatepassAPI.cancelTransfer(id!, payload), onSuccess: () => { invalidate(client); toast.success(action === "create" ? "Transfer submitted for authorization" : `Transfer ${action}d`); }, onError: (e) => reportError(e, `Transfer ${action} failed`) }); };
export const useLifecycleConfig = () => useQuery({ queryKey: ["gatepass", "lifecycle", "config"], queryFn: async () => unwrapGatePass(await gatepassAPI.lifecycleConfig()) });
export const useLifecycleEvents = (params: Record<string, unknown> = {}) => useQuery({ queryKey: ["gatepass", "lifecycle", "events", params], queryFn: async () => unwrapGatePassList(await gatepassAPI.lifecycleEvents(params)) });
export const useLifecycleMutation = (action: "save" | "publish" | "transition") => { const client = useQueryClient(); return useMutation({ mutationFn: (payload: Record<string, unknown>) => action === "save" ? gatepassAPI.saveLifecycleConfig(payload) : action === "publish" ? gatepassAPI.publishLifecycle(payload) : gatepassAPI.transitionLifecycle(payload), onSuccess: () => { client.invalidateQueries({ queryKey: ["gatepass", "lifecycle"] }); toast.success(`Lifecycle ${action} successful`); }, onError: (e) => reportError(e, `Lifecycle ${action} failed`) }); };
