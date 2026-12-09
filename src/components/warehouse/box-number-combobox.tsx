import { useMemo, useState } from "react";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { InventoryNode } from "@/lib/axios/warehouse-API";
import { useCreateInventoryNode, useGetInventoryNodes } from "@/lib/react-query/warehouse-query";
import { asNodeList, boxCode } from "./warehouse-helpers";

type BoxNumberComboboxProps = {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  id?: string;
};

export function BoxNumberCombobox({ value, onChange, disabled, id }: BoxNumberComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const { data: nodesRaw, isLoading } = useGetInventoryNodes({ type: "BOX", includeInactive: false });
  const createNode = useCreateInventoryNode();

  const boxes = useMemo(() => {
    const list = asNodeList(nodesRaw) as InventoryNode[];
    const byNumber = new Map<number, InventoryNode>();
    list.forEach((node) => {
      if (node.boxNumber != null) byNumber.set(Number(node.boxNumber), node);
    });
    return Array.from(byNumber.values()).sort((a, b) => Number(a.boxNumber) - Number(b.boxNumber));
  }, [nodesRaw]);

  const query = search.trim().toLowerCase();
  const filtered = boxes.filter((box) => {
    if (!query) return true;
    return (
      String(box.boxNumber).includes(query) ||
      boxCode(box).toLowerCase().includes(query) ||
      box.name?.toLowerCase().includes(query)
    );
  });

  const typedNumber = Number(search.replace(/[^0-9]/g, ""));
  const typedExists = typedNumber > 0 && boxes.some((box) => Number(box.boxNumber) === typedNumber);
  const canCreate = typedNumber > 0 && !typedExists;

  const select = (boxNumber: number) => {
    onChange(boxNumber);
    setSearch("");
    setOpen(false);
  };

  const createBox = () => {
    if (!canCreate) return;
    const boxNumber = typedNumber;
    createNode.mutate(
      {
        role: "STORAGE",
        type: "BOX",
        name: `Box ${boxNumber}`,
        code: `BOX${boxNumber}`,
        boxNumber,
        holdsStock: true,
        sellableOnline: true,
        metalScope: "MIXED",
        boxKind: "PIECE",
        capacity: {
          maxSlots: 50,
          maxWeightGrams: 10000,
          slottingPolicy: "CATEGORY_PURE",
        },
      },
      {
        onSuccess: () => {
          onChange(boxNumber);
          setSearch("");
          setOpen(false);
        },
      }
    );
  };

  const triggerLabel = value > 0 ? `BOX${value}` : "Select box";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className="w-full justify-between font-normal"
        >
          <span className={cn(value > 0 ? "font-mono font-semibold" : "text-muted-foreground")}>{triggerLabel}</span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[320px] p-0" align="start">
        <div className="border-b p-2">
          <Input
            autoFocus
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search or type a box number…"
            className="h-8"
          />
        </div>
        <div className="max-h-64 overflow-y-auto p-1">
          {isLoading ? (
            <p className="px-2 py-3 text-sm text-muted-foreground">Loading boxes…</p>
          ) : filtered.length === 0 ? (
            <p className="px-2 py-3 text-sm text-muted-foreground">No matching boxes.</p>
          ) : (
            filtered.map((box) => (
              <button
                key={box._id}
                type="button"
                onClick={() => select(Number(box.boxNumber))}
                className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-muted"
              >
                <Check
                  className={cn(
                    "h-4 w-4",
                    Number(box.boxNumber) === value ? "opacity-100" : "opacity-0"
                  )}
                />
                <span className="font-mono font-semibold">{boxCode(box)}</span>
                <span className="truncate text-muted-foreground">{box.name}</span>
              </button>
            ))
          )}
        </div>
        {canCreate && (
          <div className="border-t p-2">
            <Button
              type="button"
              variant="secondary"
              className="w-full justify-start"
              onClick={createBox}
              disabled={createNode.isPending}
            >
              <Plus className="mr-2 h-4 w-4" />
              Create BOX{typedNumber} with warehouse defaults
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

export default BoxNumberCombobox;
