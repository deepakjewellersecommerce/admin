import type { InventoryNode } from "@/lib/axios/warehouse-API";
import { NodeFormDialog } from "./node-form-dialog";

type BoxCreateDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  parent?: InventoryNode | null;
};

/**
 * Box creation uses the full node form (Q5): box number, name, metal/parent zone,
 * category/sub-categories, capacity, position, slotting policy, weight bands,
 * online-sellable toggle and box kind.
 */
export function BoxCreateDialog({ open, onOpenChange, parent }: BoxCreateDialogProps) {
  return <NodeFormDialog open={open} onOpenChange={onOpenChange} parent={parent} defaultType="BOX" />;
}

export default BoxCreateDialog;
