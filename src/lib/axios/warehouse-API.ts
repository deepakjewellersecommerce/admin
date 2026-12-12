import instance from "./instance";

export type InventoryNodeRole = "SOURCE" | "STORAGE" | "CHANNEL";
export type InventoryNodeType =
  | "PRODUCTION"
  | "VENDOR"
  | "WAREHOUSE"
  | "ZONE"
  | "BOX"
  | "WEBSITE"
  | "SHOP"
  | "MALL"
  | "COUNTER"
  | "MARKETPLACE";
export type MetalScope = "GOLD" | "SILVER" | "MIXED";
export type BoxKind = "PIECE" | "BULK";
export type AuditState = "OPEN" | "SEALED" | "LOCKED";
export type MovementType =
  | "RECEIPT"
  | "INITIAL_PLACEMENT"
  | "TRANSFER"
  | "SALE"
  | "RETURN"
  | "ADJUSTMENT"
  | "GATE_PASS_OUT"
  | "GATE_PASS_IN"
  | "AUDIT_CORRECTION";

export interface WeightBand {
  minGrams: number;
  maxGrams: number | null;
  label?: string;
}

export interface NodeCapacity {
  maxSlots: number;
  maxWeightGrams: number;
  slottingPolicy?: string;
  weightBands?: WeightBand[];
}

export interface NodePosition {
  aisle?: string;
  rack?: string;
  shelf?: string;
  bin?: string;
  gridRow?: number | string;
  gridColumn?: number | string;
}

export interface NodeSeal {
  sealId?: string;
  epcHash?: string;
  sealedAt?: string;
  sealedBy?: string;
  lastVerifiedAt?: string;
  movementWatermark?: string;
}

export interface NodeLock {
  isLocked?: boolean;
  reason?: string;
  lockedAt?: string;
  lockedBy?: string;
  releasedAt?: string;
}

export interface NodeOccupancy {
  usedSlots?: number;
  maxSlots?: number;
  usedWeightGrams?: number;
  maxWeightGrams?: number;
  percent?: number;
}

export interface NodeRollup {
  pieces?: number;
  quantity?: number;
  netWeight?: number;
  totalNetWeight?: number;
  totalGrossWeight?: number;
  occupancy?: NodeOccupancy;
}

export interface InventoryNode {
  _id: string;
  role: InventoryNodeRole;
  type: InventoryNodeType;
  name: string;
  code?: string;
  boxNumber?: number;
  legacyCodes?: string[];
  parent?: string | InventoryNode | null;
  ancestors?: string[];
  pathLabel?: string;
  holdsStock?: boolean;
  sellableOnline?: boolean;
  metalScope?: MetalScope;
  categoryId?: string | { _id: string; name?: string };
  subCategoryIds?: Array<string | { _id: string; name?: string }>;
  capacity?: NodeCapacity;
  position?: NodePosition;
  boxKind?: BoxKind;
  auditState?: AuditState;
  seal?: NodeSeal;
  lock?: NodeLock;
  isActive?: boolean;
  notes?: string;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
  children?: InventoryNode[];
  rollup?: NodeRollup;
  occupancy?: NodeOccupancy;
  lastAuditAt?: string;
  lastMovementAt?: string;
}

export interface StockBalance {
  _id: string;
  node: string | InventoryNode;
  product: string | { _id: string; productTitle?: string; skuNo?: string; productImageUrl?: string };
  variant?: string | { _id: string; size?: string; skuNo?: string };
  quantity: number;
  reserved?: number;
  totalNetWeight?: number;
  totalGrossWeight?: number;
  version?: number;
  updatedAt?: string;
}

export interface RfidTagLite {
  _id?: string;
  rfidCode: string;
  serialNumber?: number;
  status?: string;
  grossWeight?: number;
  netWeight?: number;
}

export interface StockMovement {
  _id: string;
  type: MovementType | string;
  from?: string | InventoryNode | null;
  to?: string | InventoryNode | null;
  product?: string | { _id: string; productTitle?: string; skuNo?: string };
  variant?: string | { _id: string; size?: string };
  quantity: number;
  direction?: string;
  rfidCodes?: string[];
  tags?: RfidTagLite[];
  pouches?: unknown[];
  reference?: {
    kind?: string;
    id?: string;
    number?: string;
    billNo?: string;
    orderNo?: string;
  };
  unitCost?: number;
  reason?: string;
  performedBy?: string | { _id: string; name?: string; email?: string };
  approvalId?: string | { _id: string; status?: string };
  weightCaptureId?: string;
  hashPrev?: string;
  hash?: string;
  reverses?: string | StockMovement;
  reversedBy?: string | StockMovement;
  status?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Pagination {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
  hasNextPage?: boolean;
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination?: Pagination;
  [key: string]: unknown;
}

export interface NodeFilters {
  role?: string;
  type?: string;
  parent?: string;
  metalScope?: string;
  categoryId?: string;
  auditState?: string;
  sellableOnline?: boolean;
  search?: string;
  includeInactive?: boolean;
  boxNumber?: number;
  page?: number;
  limit?: number;
}

export interface MovementFilters {
  type?: string;
  node?: string;
  box?: string;
  product?: string;
  channel?: string;
  billNo?: string;
  orderNo?: string;
  employee?: string;
  from?: string;
  to?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface BalanceFilters {
  node?: string;
  product?: string;
  variant?: string;
  search?: string;
  includeZero?: boolean;
  page?: number;
  limit?: number;
}

export interface BoxCreatePayload {
  role?: InventoryNodeRole;
  type?: InventoryNodeType;
  name: string;
  code?: string;
  boxNumber?: number;
  parent?: string | null;
  metalScope?: MetalScope;
  categoryId?: string;
  subCategoryIds?: string[];
  capacity?: NodeCapacity;
  position?: NodePosition;
  boxKind?: BoxKind;
  sellableOnline?: boolean;
  holdsStock?: boolean;
  notes?: string;
  [key: string]: unknown;
}

export interface ReceiptPayload {
  from?: string | null;
  to: string;
  product: string;
  variant?: string;
  quantity: number;
  rfidCodes?: string[];
  reference?: StockMovement["reference"];
  reason?: string;
  unitCost?: number;
  [key: string]: unknown;
}

export interface SalePayload {
  from: string;
  to?: string | null;
  product: string;
  variant?: string;
  quantity: number;
  rfidCodes?: string[];
  reference?: StockMovement["reference"];
  reason?: string;
  [key: string]: unknown;
}

export const warehouseAPI = {
  // ---------------------------------------------------------------------
  // Nodes
  // ---------------------------------------------------------------------
  getNodes: async (params: NodeFilters = {}) => {
    return instance.get("/api/admin/inventory/nodes", { params });
  },

  getNodeTree: async (params: NodeFilters = {}) => {
    return instance.get("/api/admin/inventory/nodes/tree", { params });
  },

  getNode: async (id: string) => {
    return instance.get(`/api/admin/inventory/nodes/${id}`);
  },

  createNode: async (payload: BoxCreatePayload) => {
    return instance.post("/api/admin/inventory/nodes", payload);
  },

  updateNode: async (id: string, payload: Partial<BoxCreatePayload>) => {
    return instance.patch(`/api/admin/inventory/nodes/${id}`, payload);
  },

  moveNode: async (id: string, payload: { parent: string | null; reason?: string }) => {
    return instance.post(`/api/admin/inventory/nodes/${id}/move`, payload);
  },

  deleteNode: async (id: string) => {
    return instance.delete(`/api/admin/inventory/nodes/${id}`);
  },

  // ---------------------------------------------------------------------
  // Boxes
  // ---------------------------------------------------------------------
  getBoxContents: async (id: string, params: { page?: number; limit?: number; includeTags?: boolean } = {}) => {
    return instance.get(`/api/admin/inventory/boxes/${id}/contents`, { params });
  },

  openBox: async (id: string, payload: { reason: string; sealId?: string }) => {
    return instance.post(`/api/admin/inventory/boxes/${id}/open`, payload);
  },

  resealBox: async (id: string, payload: { sealId?: string; epcHash?: string; reason?: string; notes?: string } = {}) => {
    return instance.post(`/api/admin/inventory/boxes/${id}/reseal`, payload);
  },

  // ---------------------------------------------------------------------
  // Balances / ledger
  // ---------------------------------------------------------------------
  getBalances: async (params: BalanceFilters = {}) => {
    return instance.get("/api/admin/inventory/balances", { params });
  },

  getMovements: async (params: MovementFilters = {}) => {
    return instance.get("/api/admin/inventory/movements", { params });
  },

  getMovement: async (id: string) => {
    return instance.get(`/api/admin/inventory/movements/${id}`);
  },

  createReceipt: async (payload: ReceiptPayload) => {
    return instance.post("/api/admin/inventory/receipts", payload);
  },

  createSale: async (payload: SalePayload) => {
    return instance.post("/api/admin/inventory/sales", payload);
  },

  reverseSale: async (id: string, payload: { reason: string; quantity?: number; [key: string]: unknown }) => {
    return instance.post(`/api/admin/inventory/sales/${id}/reverse`, payload);
  },

  // ---------------------------------------------------------------------
  // Search / reporting
  // ---------------------------------------------------------------------
  findInventory: async (params: { q: string; page?: number; limit?: number }) => {
    return instance.get("/api/admin/inventory/find", { params });
  },

  getLowStock: async (params: { threshold?: number; page?: number; limit?: number } = {}) => {
    return instance.get("/api/admin/inventory/low-stock", { params });
  },

  getReport: async (params: { node?: string; categoryId?: string; metalScope?: string; [key: string]: unknown } = {}) => {
    return instance.get("/api/admin/inventory/report", { params });
  },

  reconcile: async (payload: { node?: string; product?: string; variant?: string; dryRun?: boolean } = {}) => {
    return instance.post("/api/admin/inventory/reconcile", payload);
  },
};

export default warehouseAPI;
