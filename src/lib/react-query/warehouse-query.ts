import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import warehouseAPI, {
  type BalanceFilters,
  type BoxCreatePayload,
  type InventoryNode,
  type MovementFilters,
  type NodeFilters,
  type ReceiptPayload,
  type SalePayload,
} from "../axios/warehouse-API";

const errorMessage = (error: any, fallback: string) =>
  error?.response?.data?.error?.message ||
  error?.response?.data?.error ||
  error?.response?.data?.message ||
  error?.message ||
  fallback;

/** Unwrap the common `{ status, data }` envelopes the backend uses. */
export const unwrapWarehousePayload = (response: any) => {
  const raw = response?.data?.data ?? response?.data ?? response;
  return raw;
};

export const unwrapWarehouseList = <T = any>(response: any): T[] => {
  const raw = unwrapWarehousePayload(response);
  if (Array.isArray(raw)) return raw as T[];
  if (Array.isArray(raw?.items)) return raw.items as T[];
  if (Array.isArray(raw?.nodes)) return raw.nodes as T[];
  if (Array.isArray(raw?.movements)) return raw.movements as T[];
  if (Array.isArray(raw?.balances)) return raw.balances as T[];
  if (Array.isArray(raw?.results)) return raw.results as T[];
  return [];
};

export const unwrapWarehousePagination = (response: any) => {
  const raw = unwrapWarehousePayload(response);
  return raw?.pagination ?? raw?.meta ?? {};
};

const invalidateWarehouse = (queryClient: ReturnType<typeof useQueryClient>) => {
  queryClient.invalidateQueries({ queryKey: ["warehouse"] });
  queryClient.invalidateQueries({ queryKey: ["inventoryNodes"] });
  queryClient.invalidateQueries({ queryKey: ["stockBalances"] });
  queryClient.invalidateQueries({ queryKey: ["stockMovements"] });
  queryClient.invalidateQueries({ queryKey: ["lowStockProducts"] });
  queryClient.invalidateQueries({ queryKey: ["products"] });
};

// ---------------------------------------------------------------------------
// Nodes
// ---------------------------------------------------------------------------

export const useGetInventoryNodes = (params: NodeFilters = {}, enabled = true) => {
  return useQuery({
    queryKey: ["warehouse", "nodes", params],
    queryFn: () => warehouseAPI.getNodes(params),
    enabled,
    staleTime: 30 * 1000,
  });
};

export const useGetInventoryNodeTree = (params: NodeFilters = {}, enabled = true) => {
  return useQuery({
    queryKey: ["warehouse", "nodeTree", params],
    queryFn: () => warehouseAPI.getNodeTree(params),
    enabled,
    staleTime: 30 * 1000,
  });
};

export const useGetInventoryNode = (id?: string) => {
  return useQuery({
    queryKey: ["warehouse", "node", id],
    queryFn: () => warehouseAPI.getNode(id as string),
    enabled: Boolean(id),
    staleTime: 30 * 1000,
  });
};

export const useCreateInventoryNode = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: BoxCreatePayload) => warehouseAPI.createNode(payload),
    onSuccess: (response) => {
      invalidateWarehouse(queryClient);
      const node = unwrapWarehousePayload(response) as InventoryNode | undefined;
      toast.success(node?.code ? `${node.code} created` : "Warehouse node created");
    },
    onError: (error: any) => toast.error(errorMessage(error, "Failed to create warehouse node")),
  });
};

export const useUpdateInventoryNode = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<BoxCreatePayload> }) =>
      warehouseAPI.updateNode(id, data),
    onSuccess: () => {
      invalidateWarehouse(queryClient);
      toast.success("Warehouse node updated");
    },
    onError: (error: any) => toast.error(errorMessage(error, "Failed to update warehouse node")),
  });
};

export const useMoveInventoryNode = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, parent, reason }: { id: string; parent: string | null; reason?: string }) =>
      warehouseAPI.moveNode(id, { parent, reason }),
    onSuccess: () => {
      invalidateWarehouse(queryClient);
      toast.success("Node moved");
    },
    onError: (error: any) => toast.error(errorMessage(error, "Failed to move node")),
  });
};

export const useDeleteInventoryNode = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => warehouseAPI.deleteNode(id),
    onSuccess: () => {
      invalidateWarehouse(queryClient);
      toast.success("Node deleted");
    },
    onError: (error: any) => toast.error(errorMessage(error, "Failed to delete node")),
  });
};

// ---------------------------------------------------------------------------
// Boxes / contents
// ---------------------------------------------------------------------------

export const useGetBoxContents = (
  id?: string,
  params: { page?: number; limit?: number; includeTags?: boolean } = {}
) => {
  return useQuery({
    queryKey: ["warehouse", "boxContents", id, params],
    queryFn: () => warehouseAPI.getBoxContents(id as string, params),
    enabled: Boolean(id),
    staleTime: 15 * 1000,
  });
};

export const useOpenBox = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason, sealId }: { id: string; reason: string; sealId?: string }) =>
      warehouseAPI.openBox(id, { reason, sealId }),
    onSuccess: () => {
      invalidateWarehouse(queryClient);
      toast.success("Box opened. Remember to re-seal after verification.");
    },
    onError: (error: any) => toast.error(errorMessage(error, "Failed to open box")),
  });
};

export const useResealBox = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      sealId,
      epcHash,
      reason,
      notes,
    }: {
      id: string;
      sealId?: string;
      epcHash?: string;
      reason?: string;
      notes?: string;
    }) => warehouseAPI.resealBox(id, { sealId, epcHash, reason, notes }),
    onSuccess: () => {
      invalidateWarehouse(queryClient);
      toast.success("Box re-sealed");
    },
    onError: (error: any) => toast.error(errorMessage(error, "Failed to re-seal box")),
  });
};

// ---------------------------------------------------------------------------
// Balances / movements
// ---------------------------------------------------------------------------

export const useGetStockBalances = (params: BalanceFilters = {}, enabled = true) => {
  return useQuery({
    queryKey: ["warehouse", "balances", params],
    queryFn: () => warehouseAPI.getBalances(params),
    enabled,
    staleTime: 30 * 1000,
  });
};

export const useGetStockMovements = (params: MovementFilters = {}, enabled = true) => {
  return useQuery({
    queryKey: ["warehouse", "movements", params],
    queryFn: () => warehouseAPI.getMovements(params),
    enabled,
    staleTime: 15 * 1000,
  });
};

export const useGetStockMovement = (id?: string) => {
  return useQuery({
    queryKey: ["warehouse", "movement", id],
    queryFn: () => warehouseAPI.getMovement(id as string),
    enabled: Boolean(id),
  });
};

export const useCreateReceipt = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ReceiptPayload) => warehouseAPI.createReceipt(payload),
    onSuccess: () => {
      invalidateWarehouse(queryClient);
      toast.success("Receipt posted");
    },
    onError: (error: any) => toast.error(errorMessage(error, "Failed to post receipt")),
  });
};

export const useCreateSale = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SalePayload) => warehouseAPI.createSale(payload),
    onSuccess: () => {
      invalidateWarehouse(queryClient);
      toast.success("Sale posted");
    },
    onError: (error: any) => toast.error(errorMessage(error, "Failed to post sale")),
  });
};

export const useReverseSale = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason, quantity }: { id: string; reason: string; quantity?: number }) =>
      warehouseAPI.reverseSale(id, { reason, quantity }),
    onSuccess: () => {
      invalidateWarehouse(queryClient);
      toast.success("Sale reversed");
    },
    onError: (error: any) => toast.error(errorMessage(error, "Failed to reverse sale")),
  });
};

// ---------------------------------------------------------------------------
// Search / reporting
// ---------------------------------------------------------------------------

export const useFindInventory = (q: string, enabled = true) => {
  return useQuery({
    queryKey: ["warehouse", "find", q],
    queryFn: () => warehouseAPI.findInventory({ q }),
    enabled: enabled && q.trim().length >= 2,
    staleTime: 30 * 1000,
  });
};

export const useGetWarehouseLowStock = (params: { threshold?: number; page?: number; limit?: number } = {}) => {
  return useQuery({
    queryKey: ["warehouse", "lowStock", params],
    queryFn: () => warehouseAPI.getLowStock(params),
    staleTime: 60 * 1000,
  });
};

export const useGetInventoryReport = (params: Record<string, unknown> = {}) => {
  return useQuery({
    queryKey: ["warehouse", "report", params],
    queryFn: () => warehouseAPI.getReport(params),
    staleTime: 60 * 1000,
  });
};

export const useReconcileInventory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { node?: string; product?: string; variant?: string; dryRun?: boolean } = {}) =>
      warehouseAPI.reconcile(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["warehouse"] });
      toast.success("Reconciliation report generated");
    },
    onError: (error: any) => toast.error(errorMessage(error, "Failed to reconcile inventory")),
  });
};
