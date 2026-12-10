import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { InventoryNode } from "@/lib/axios/warehouse-API";
import { useGetInventoryNodeTree, useMoveInventoryNode } from "@/lib/react-query/warehouse-query";
import { asNodeList, flattenNodes, parentIdOf, pathOf } from "./warehouse-helpers";

type NodeMoveDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  node?: InventoryNode | null;
};

export function NodeMoveDialog({ open, onOpenChange, node }: NodeMoveDialogProps) {
  const [parent, setParent] = useState("");
  const [reason, setReason] = useState("");
  const moveNode = useMoveInventoryNode();

  const { data: treeData } = useGetInventoryNodeTree({ includeInactive: false });
  const nodes = useMemo(() => flattenNodes(asNodeList(treeData)), [treeData]);

  const subtreeIds = useMemo(() => {
    const ids = new Set<string>();
    if (!node) return ids;
    const walk = (current: InventoryNode) => {
      ids.add(current._id);
      (current.children ?? []).forEach(walk);
    };
    walk(node);
    return ids;
  }, [node]);

  const options = nodes.filter(
    (item) =>
      !subtreeIds.has(item._id) &&
      item.type !== "BOX" &&
      item.holdsStock !== true
  );

  useEffect(() => {
    if (!open) return;
    setParent(parentIdOf(node));
    setReason("");
  }, [open, node]);

  const currentParent = nodes.find((item) => item._id === parentIdOf(node));

  const submit = () => {
    if (!node) return;
    moveNode.mutate(
      { id: node._id, parent: parent || null, reason: reason || undefined },
      { onSuccess: () => onOpenChange(false) }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Move {node?.code || node?.name || "node"}</DialogTitle>
          <DialogDescription>
            Moving rewrites the ancestors and path label for the whole subtree in one transaction.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-md border bg-muted/40 p-3 text-sm">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Current path</p>
            <p className="font-medium">{pathOf(node) || "—"}</p>
            {currentParent && <p className="mt-1 text-xs text-muted-foreground">Parent: {currentParent.code || currentParent.name}</p>}
          </div>

          <div>
            <Label htmlFor="move-parent">New parent</Label>
            <select
              id="move-parent"
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              value={parent}
              onChange={(event) => setParent(event.target.value)}
            >
              <option value="">No parent (root)</option>
              {options.map((item) => (
                <option key={item._id} value={item._id}>
                  {"— ".repeat(item.depth)}
                  {item.code ? `${item.code} · ` : ""}
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="move-reason">Reason</Label>
            <Input
              id="move-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Rack reorganisation"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={moveNode.isPending || !node}>
            Move node
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default NodeMoveDialog;
