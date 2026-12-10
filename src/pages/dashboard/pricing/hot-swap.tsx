/**
 * Hot-Swap Policies
 * /dashboard/pricing/hot-swap
 *
 * Manage GLOBAL / ITEM / CATEGORY / PRODUCT tolerance policies, simulate a
 * swap, and review the event log.
 */

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Plus, RefreshCw, ShieldCheck, Zap } from "lucide-react";
import { useCan } from "@/hooks/use-can";
import {
  useCreateHotSwapPolicy,
  useDeleteHotSwapPolicy,
  useGetHotSwapEvents,
  useGetHotSwapPolicies,
  useUpdateHotSwapPolicy,
} from "@/lib/react-query/pricing-configurator-query";
import type {
  HotSwapPolicy,
  HotSwapPolicyPayload,
} from "@/lib/axios/pricing-configurator-API";
import { HotSwapPolicyTable } from "./components/hot-swap-policy-table";
import { HotSwapPolicyDialog } from "./components/hot-swap-policy-dialog";
import { HotSwapSimulator } from "./components/hot-swap-simulator";
import { HotSwapEventTable } from "./components/hot-swap-event-table";

export default function HotSwapPoliciesPage() {
  const { can } = useCan();
  const canEdit = can("pricing.edit_components");

  const {
    data: policies = [],
    isLoading: policiesLoading,
    refetch: refetchPolicies,
    isFetching,
  } = useGetHotSwapPolicies({ includeInactive: true });
  const { data: events = [], isLoading: eventsLoading } = useGetHotSwapEvents({
    limit: 50,
  });

  const createPolicy = useCreateHotSwapPolicy();
  const updatePolicy = useUpdateHotSwapPolicy();
  const deletePolicy = useDeleteHotSwapPolicy();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState<HotSwapPolicy | null>(null);
  const [deactivatingPolicy, setDeactivatingPolicy] = useState<HotSwapPolicy | null>(null);

  const activePolicies = useMemo(
    () => policies.filter((policy) => policy.isActive),
    [policies]
  );

  const openCreate = () => {
    setEditingPolicy(null);
    setDialogOpen(true);
  };

  const openEdit = (policy: HotSwapPolicy) => {
    setEditingPolicy(policy);
    setDialogOpen(true);
  };

  const handleSubmit = (payload: HotSwapPolicyPayload) => {
    if (editingPolicy) {
      updatePolicy.mutate(
        { id: editingPolicy._id, data: payload },
        {
          onSuccess: () => {
            setDialogOpen(false);
            setEditingPolicy(null);
          },
        }
      );
    } else {
      createPolicy.mutate(payload, {
        onSuccess: () => {
          setDialogOpen(false);
          setEditingPolicy(null);
        },
      });
    }
  };

  const confirmDeactivate = () => {
    if (!deactivatingPolicy) return;
    deletePolicy.mutate(deactivatingPolicy._id, {
      onSuccess: () => setDeactivatingPolicy(null),
    });
  };

  const globalPolicy = policies.find((policy) => policy.scope === "GLOBAL" && policy.isActive);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Zap className="h-6 w-6" />
            Hot-Swap Policies
          </h1>
          <p className="text-sm text-muted-foreground">
            Control how sibling pieces may be swapped when the original piece is unavailable.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => refetchPolicies()}
            disabled={isFetching}
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          {canEdit && (
            <Button onClick={openCreate}>
              <Plus className="mr-2 h-4 w-4" />
              New policy
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active policies</CardDescription>
            <CardTitle className="text-3xl">{activePolicies.length}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Out of {policies.length} configured policies.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Global tolerance</CardDescription>
            <CardTitle className="text-3xl">
              {globalPolicy ? `${Number(globalPolicy.tolerancePercent).toFixed(2)}%` : "—"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              {globalPolicy
                ? `${Number(globalPolicy.toleranceMg).toLocaleString("en-IN")} mg fallback tolerance`
                : "No active global policy yet."}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Resolution order</CardDescription>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-primary" />
              Product → Category → Item → Global
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              The most specific active policy wins for each swap.
            </p>
          </CardContent>
        </Card>
      </div>

      <HotSwapPolicyTable
        policies={policies}
        isLoading={policiesLoading}
        isDeleting={deletePolicy.isPending}
        onEdit={openEdit}
        onDeactivate={setDeactivatingPolicy}
      />

      <HotSwapSimulator policies={activePolicies} />

      <HotSwapEventTable events={events} isLoading={eventsLoading} />

      <HotSwapPolicyDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditingPolicy(null);
        }}
        policy={editingPolicy}
        isSubmitting={createPolicy.isPending || updatePolicy.isPending}
        onSubmit={handleSubmit}
      />

      <AlertDialog
        open={Boolean(deactivatingPolicy)}
        onOpenChange={(open) => !open && setDeactivatingPolicy(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate hot-swap policy?</AlertDialogTitle>
            <AlertDialogDescription>
              The {deactivatingPolicy?.scope.toLowerCase()} policy will stop applying to new
              swaps. Existing events remain in the audit log.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletePolicy.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeactivate} disabled={deletePolicy.isPending}>
              {deletePolicy.isPending ? "Deactivating..." : "Deactivate"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
