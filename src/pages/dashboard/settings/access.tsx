import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Loader2, MapPinned, Save, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCan } from "@/hooks/use-can";
import {
  useAccessSettings,
  useUpdateAccessSettings,
} from "@/lib/react-query/admin-rbac-query";
import type { LocationOption } from "@/lib/axios/admin-rbac-API";

type AccessLocation = LocationOption & { allowed?: boolean; access?: string };

function flattenLocations(nodes: AccessLocation[]): AccessLocation[] {
  return nodes.flatMap((node) => [
    node,
    ...(node.children ? flattenLocations(node.children as AccessLocation[]) : []),
  ]);
}

export default function AccessSettingsPage() {
  const accessQuery = useAccessSettings();
  const updateAccess = useUpdateAccessSettings();
  const { can } = useCan();
  const canEdit = can("settings.edit_security");

  const locations = useMemo(
    () => flattenLocations(accessQuery.data?.locations ?? []),
    [accessQuery.data]
  );
  const zones = accessQuery.data?.zones ?? [];
  const unassigned = accessQuery.data?.unassignedEmployees ?? 0;

  const [allowed, setAllowed] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const next: Record<string, boolean> = {};
    for (const location of locations) {
      next[location._id] = location.allowed !== false;
    }
    setAllowed(next);
  }, [locations]);

  const toggle = (id: string) => {
    setAllowed((previous) => ({ ...previous, [id]: !previous[id] }));
  };

  const save = () => {
    updateAccess.mutate({
      locations: locations.map((location) => ({
        _id: location._id,
        allowed: allowed[location._id] !== false,
      })),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Access Settings</h1>
          <p className="text-sm text-muted-foreground">
            Review which locations are enabled and which metal zones each role
            can reach.
          </p>
        </div>
        <Button onClick={save} disabled={!canEdit || updateAccess.isPending}>
          {updateAccess.isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          Save access settings
        </Button>
      </div>

      {unassigned > 0 ? (
        <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-medium">
              {unassigned} employee(s) have no work location
            </p>
            <p className="text-xs">
              They cannot access location-scoped data until a location is
              assigned on the Employees screen.
            </p>
          </div>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPinned className="h-5 w-5" />
              Location access
            </CardTitle>
            <CardDescription>
              Turn a location off to block it for all non-super-admin roles.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {accessQuery.isLoading ? (
              <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading locations...
              </div>
            ) : locations.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No zone nodes exist yet. Create them under Warehouse &gt; Warehouse Tree.
              </p>
            ) : (
              <div className="space-y-2">
                {locations.map((location) => (
                  <div
                    key={location._id}
                    className="flex items-center justify-between rounded-lg border p-3"
                  >
                    <div>
                      <p className="text-sm font-medium">{location.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {location.code || location._id}
                        {location.metalScope ? ` · ${location.metalScope}` : ""}
                      </p>
                    </div>
                    <Switch
                      checked={allowed[location._id] !== false}
                      disabled={!canEdit}
                      onCheckedChange={() => toggle(location._id)}
                    />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5" />
              Zone access summary
            </CardTitle>
            <CardDescription>
              Gold, silver, and mixed zones. Grant access per role on the Roles
              screen.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {zones.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No zone nodes exist yet. Create them under Warehouse &gt; Warehouse Tree.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Zone</TableHead>
                    <TableHead>Metal scope</TableHead>
                    <TableHead>Boxes</TableHead>
                    <TableHead>Access</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {zones.map((zone) => (
                    <TableRow key={zone._id}>
                      <TableCell className="font-medium">{zone.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {zone.metalScope ?? "MIXED"}
                        </Badge>
                      </TableCell>
                      <TableCell>{zone.boxCount ?? "—"}</TableCell>
                      <TableCell>{zone.access ?? "Role grants"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
