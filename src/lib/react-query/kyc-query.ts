import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import kycAPI, { type KycListParams, type KycRetentionPolicy } from "../axios/kyc-API";

export const unwrapKyc = (response: any): any => {
  const body = response?.data ?? response;
  return body && typeof body === "object" && "data" in body ? body.data : body;
};

export const kycRows = <T,>(response: any, keys: string[] = ["documents", "kycDocuments", "items", "logs", "expiring", "candidates", "results"]): T[] => {
  const body = unwrapKyc(response);
  if (Array.isArray(body)) return body as T[];
  for (const key of keys) if (Array.isArray(body?.[key])) return body[key] as T[];
  return [];
};

const errorText = (error: any, fallback: string) => error?.response?.data?.error?.message || error?.response?.data?.message || error?.message || fallback;
const invalidateKyc = (client: ReturnType<typeof useQueryClient>) => {
  client.invalidateQueries({ queryKey: ["kyc"] });
  client.invalidateQueries({ queryKey: ["kyc-retention"] });
};

export const useCustomerKyc = (customerId?: string, params: KycListParams = {}) => useQuery({
  queryKey: ["kyc", "customer", customerId, params],
  queryFn: async () => kycRows(await kycAPI.getCustomerDocuments(customerId as string, params)),
  enabled: Boolean(customerId),
});

export const useKycAccessLogs = (params: { customerId?: string; documentId?: string; page?: number; limit?: number } = {}) => useQuery({
  queryKey: ["kyc", "access-logs", params],
  queryFn: async () => kycRows(await kycAPI.getAccessLogs(params)),
});

export const useKycExpiring = (params: { withinDays?: number; page?: number; limit?: number } = {}) => useQuery({
  queryKey: ["kyc", "expiring", params],
  queryFn: async () => kycRows(await kycAPI.getExpiring(params)),
});

export const useKycRetentionPolicy = () => useQuery({
  queryKey: ["kyc-retention"],
  queryFn: async () => {
    const payload = unwrapKyc(await kycAPI.getRetentionPolicy());
    return (payload?.policy ?? payload?.retentionPolicy ?? payload) as KycRetentionPolicy;
  },
});

export const useKycMutation = <T,>(action: (payload: T) => Promise<unknown>, success: string) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: action,
    onSuccess: () => { invalidateKyc(client); toast.success(success); },
    onError: (error: any) => toast.error(errorText(error, "KYC request failed")),
  });
};

export const useUploadKyc = () => useKycMutation(({ customerId, payload }: { customerId: string; payload: Parameters<typeof kycAPI.uploadDocument>[1] }) => kycAPI.uploadDocument(customerId, payload), "KYC document uploaded");
export const useVerifyKyc = () => useKycMutation(({ id }: { id: string }) => kycAPI.verifyDocument(id), "KYC document verified");
export const useRejectKyc = () => useKycMutation(({ id, reason }: { id: string; reason: string }) => kycAPI.rejectDocument(id, reason), "KYC document rejected");
export const useLegalHoldKyc = () => useKycMutation(({ id, legalHold, reason }: { id: string; legalHold: boolean; reason?: string }) => kycAPI.setLegalHold(id, { legalHold, reason }), "Legal hold updated");
export const useRevealKyc = () => useKycMutation(({ id, reason }: { id: string; reason: string }) => kycAPI.revealDocument(id, reason), "Reveal request recorded");
export const useSaveKycRetention = () => useKycMutation((policy: KycRetentionPolicy) => kycAPI.updateRetentionPolicy(policy), "Retention policy saved");
export const usePreviewKycPurge = () => useKycMutation(() => kycAPI.previewPurge(), "Purge preview ready");
export const useExecuteKycPurge = () => useKycMutation((payload: { approvalId?: string; reason: string }) => kycAPI.executePurge(payload), "Purge job submitted");
