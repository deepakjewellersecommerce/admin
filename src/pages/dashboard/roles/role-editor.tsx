import { useEffect, useMemo, useState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useCan } from "@/hooks/use-can";
import { useCreateRole, useUpdateRole } from "@/lib/react-query/admin-rbac-query";
import type {
  PermissionDefinition,
  PermissionScope,
  Role,
  RolePermission,
  ZoneAccessLevel,
  ZoneOption,
} from "@/lib/axios/admin-rbac-API";

type RoleEditorProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role: Role | null;
  catalog: PermissionDefinition[];
  zones: ZoneOption[];
};

function titleCase(value: string) {
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

export function RoleEditor({
  open,
  onOpenChange,
  role,
  catalog,
  zones,
}: RoleEditorProps) {
  const { isSuperAdmin } = useCan();
  const createRole = useCreateRole();
  const updateRole = useUpdateRole();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [requireTotp, setRequireTotp] = useState(false);
  const [zoneAccessMode, setZoneAccessMode] = useState<"ALL" | "GRANTED">("ALL");
  const [selected, setSelected] = useState<Record<string, PermissionScope>>({});
  const [zoneGrants, setZoneGrants] = useState<
    Record<string, ZoneAccessLevel | "NONE">
  >({});

  const catalogByKey = useMemo(
    () => new Map(catalog.map((definition) => [definition.key, definition])),
    [catalog]
  );

  const moduleGroups = useMemo(() => {
    const groups = new Map<
      string,
      { module: string; label: string; items: PermissionDefinition[] }
    >();
    for (const definition of catalog) {
      const entry = groups.get(definition.module) ?? {
        module: definition.module,
        label: definition.group || titleCase(definition.module),
        items: [],
      };
      entry.items.push(definition);
      groups.set(definition.module, entry);
    }
    return Array.from(groups.values()).sort((a, b) =>
      a.label.localeCompare(b.label)
    );
  }, [catalog]);

  useEffect(() => {
    if (!open) return;
    setName(role?.name ?? "");
    setDescription(role?.description ?? "");
    setRequireTotp(Boolean(role?.requireTotp));
    setZoneAccessMode(role?.zoneAccessMode === "GRANTED" ? "GRANTED" : "ALL");

    const nextSelected: Record<string, PermissionScope> = {};
    for (const permission of role?.permissions ?? []) {
      nextSelected[permission.key] = permission.scope ?? "ASSIGNED";
    }
    setSelected(nextSelected);

    const nextGrants: Record<string, ZoneAccessLevel | "NONE"> = {};
    for (const grant of role?.zoneGrants ?? []) {
      const zoneId = typeof grant.zone === "string" ? grant.zone : (grant.zone as any)?._id;
      if (zoneId) nextGrants[zoneId] = grant.level;
    }
    setZoneGrants(nextGrants);
  }, [open, role, catalog]);

  const isViewKey = (definition: PermissionDefinition) =>
    definition.key === `${definition.module}.view`;

  const togglePermission = (definition: PermissionDefinition, checked: boolean) => {
    setSelected((previous) => {
      const next = { ...previous };
      const viewKey = `${definition.module}.view`;
      const hasView = catalogByKey.has(viewKey);

      if (checked) {
        next[definition.key] = previous[definition.key] ?? "ASSIGNED";
        if (!isViewKey(definition) && hasView) {
          next[viewKey] = previous[viewKey] ?? "ASSIGNED";
        }
      } else {
        delete next[definition.key];
        // Unticking "view" removes the whole module, matching the backend rule.
        if (isViewKey(definition)) {
          for (const item of catalog) {
            if (item.module === definition.module) delete next[item.key];
          }
        }
      }

      return next;
    });
  };

  const toggleModule = (definitions: PermissionDefinition[], checked: boolean) => {
    setSelected((previous) => {
      const next = { ...previous };
      for (const definition of definitions) {
        if (checked) {
          next[definition.key] = previous[definition.key] ?? "ASSIGNED";
        } else {
          delete next[definition.key];
        }
      }
      return next;
    });
  };

  const setScope = (key: string, scope: PermissionScope) => {
    setSelected((previous) => ({ ...previous, [key]: scope }));
  };

  const setZoneLevel = (zoneId: string, level: ZoneAccessLevel | "NONE") => {
    setZoneGrants((previous) => ({ ...previous, [zoneId]: level }));
  };

  const busy = createRole.isPending || updateRole.isPending;

  const handleSave = () => {
    if (!name.trim()) return;

    const permissions: RolePermission[] = Object.entries(selected).map(
      ([key, scope]) => {
        const definition = catalogByKey.get(key);
        return definition?.locationBased ? { key, scope } : { key };
      }
    );

    const grants = Object.entries(zoneGrants)
      .filter(([, level]) => level === "READ" || level === "WRITE")
      .map(([zone, level]) => ({ zone, level: level as ZoneAccessLevel }));

    const payload: Partial<Role> = {
      name: name.trim(),
      description: description.trim() || undefined,
      permissions,
      requireTotp,
      zoneAccessMode,
      zoneGrants: grants,
    };

    const onSuccess = () => onOpenChange(false);

    if (role?._id) {
      updateRole.mutate({ id: role._id, payload }, { onSuccess });
    } else {
      createRole.mutate(payload, { onSuccess });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-5xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5" />
            {role ? `Edit role: ${role.name}` : "New role"}
          </DialogTitle>
          <DialogDescription>
            Ticking an action automatically grants that module&apos;s view
            permission. Zone grants only apply when zone access is restricted.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="role-name">Role name</Label>
              <Input
                id="role-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Warehouse manager"
              />
            </div>
            <div className="space-y-2">
              <Label>Role ID</Label>
              <Input value={role?._id ?? "Created on save"} disabled />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="role-description">Description</Label>
              <Textarea
                id="role-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="What this role is responsible for"
                rows={2}
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Label htmlFor="role-totp">Require TOTP for this role</Label>
              <p className="text-xs text-muted-foreground">
                Employees in this role must complete a TOTP challenge at login.
              </p>
            </div>
            <Switch
              id="role-totp"
              checked={requireTotp}
              onCheckedChange={setRequireTotp}
            />
          </div>

          <div className="space-y-3 rounded-lg border p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <Label>Zone access mode</Label>
                <p className="text-xs text-muted-foreground">
                  Restricted mode uses the gold/silver grants below.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={zoneAccessMode === "ALL" ? "green" : "outline"}>
                  {zoneAccessMode === "ALL" ? "All zones" : "Granted only"}
                </Badge>
                <Switch
                  checked={zoneAccessMode === "GRANTED"}
                  disabled={!isSuperAdmin}
                  onCheckedChange={(checked) =>
                    setZoneAccessMode(checked ? "GRANTED" : "ALL")
                  }
                />
              </div>
            </div>

            {zoneAccessMode === "GRANTED" ? (
              zones.length > 0 ? (
                <div className="overflow-hidden rounded-md border">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
                      <tr>
                        <th className="px-3 py-2">Zone</th>
                        <th className="px-3 py-2">Metal scope</th>
                        <th className="px-3 py-2">Access</th>
                      </tr>
                    </thead>
                    <tbody>
                      {zones.map((zone) => (
                        <tr key={zone._id} className="border-t">
                          <td className="px-3 py-2">{zone.name}</td>
                          <td className="px-3 py-2">{zone.metalScope ?? "MIXED"}</td>
                          <td className="px-3 py-2">
                            <Select
                              value={zoneGrants[zone._id] ?? "NONE"}
                              onValueChange={(value) =>
                                setZoneLevel(
                                  zone._id,
                                  value as ZoneAccessLevel | "NONE"
                                )
                              }
                            >
                              <SelectTrigger className="h-8 w-36">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="NONE">No access</SelectItem>
                                <SelectItem value="READ">Read</SelectItem>
                                <SelectItem value="WRITE">Read + write</SelectItem>
                              </SelectContent>
                            </Select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="rounded-md bg-amber-50 p-3 text-xs text-amber-800">
                  No zones were returned by the API. Create warehouse zones
                  before restricting a role.
                </p>
              )
            ) : (
              <p className="rounded-md bg-gray-50 p-3 text-xs text-gray-600">
                This role can access every zone, including zones added later.
              </p>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                Permission matrix
              </h3>
              <Badge variant="secondary">
                {Object.keys(selected).length} granted
              </Badge>
            </div>

            {catalog.length === 0 ? (
              <p className="rounded-md border p-4 text-sm text-muted-foreground">
                The permission catalog is unavailable.
              </p>
            ) : (
              <div className="grid gap-3 lg:grid-cols-2">
                {moduleGroups.map((group) => {
                  const allSelected = group.items.every(
                    (item) => selected[item.key] !== undefined
                  );
                  return (
                    <div
                      key={group.module}
                      className="rounded-lg border bg-white p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold">
                            {titleCase(group.module)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {group.label}
                          </p>
                        </div>
                        <label className="flex cursor-pointer items-center gap-2 text-xs text-gray-600">
                          <input
                            type="checkbox"
                            className="h-4 w-4 accent-gray-900"
                            checked={allSelected}
                            onChange={(event) =>
                              toggleModule(group.items, event.target.checked)
                            }
                          />
                          Select all
                        </label>
                      </div>

                      <div className="mt-3 space-y-2">
                        {group.items.map((definition) => {
                          const checked = selected[definition.key] !== undefined;
                          return (
                            <div
                              key={definition.key}
                              className="rounded-md px-2 py-1.5 hover:bg-gray-50"
                            >
                              <div className="flex items-start gap-2">
                                <input
                                  id={`perm-${definition.key}`}
                                  type="checkbox"
                                  className="mt-1 h-4 w-4 accent-gray-900"
                                  checked={checked}
                                  onChange={(event) =>
                                    togglePermission(
                                      definition,
                                      event.target.checked
                                    )
                                  }
                                />
                                <div className="min-w-0 flex-1">
                                  <label
                                    htmlFor={`perm-${definition.key}`}
                                    className="cursor-pointer text-sm font-medium"
                                  >
                                    {definition.label}
                                  </label>
                                  <p className="text-xs text-muted-foreground">
                                    {definition.description || definition.key}
                                  </p>
                                </div>
                                {definition.locationBased && checked ? (
                                  <Select
                                    value={selected[definition.key] ?? "ASSIGNED"}
                                    onValueChange={(value) =>
                                      setScope(
                                        definition.key,
                                        value as PermissionScope
                                      )
                                    }
                                  >
                                    <SelectTrigger className="h-7 w-28 text-xs">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="ASSIGNED">
                                        Assigned
                                      </SelectItem>
                                      <SelectItem value="ALL">All</SelectItem>
                                    </SelectContent>
                                  </Select>
                                ) : null}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {(role?.employeeCount ?? 0) > 0 ? (
            <p className="rounded-md bg-amber-50 p-3 text-xs text-amber-800">
              This role is assigned to {role?.employeeCount} employee(s).
              Changes apply to them on their next request.
            </p>
          ) : null}
        </div>

        <DialogFooter>
          {!name.trim() ? (
            <p id="role-save-hint" className="self-center text-xs text-muted-foreground sm:mr-auto">
              Enter a role name to continue
            </p>
          ) : null}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={busy || !name.trim()}
            aria-describedby={!name.trim() ? "role-save-hint" : undefined}
          >
            {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {role ? "Save changes" : "Create role"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default RoleEditor;
