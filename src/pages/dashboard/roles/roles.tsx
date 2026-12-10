import { useState } from "react";
import { Loader2, Pencil, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PermissionGate } from "@/components/common/permission-gate";
import {
  useDeleteRole,
  usePermissionCatalog,
  useRoles,
  useZones,
} from "@/lib/react-query/admin-rbac-query";
import type { Role } from "@/lib/axios/admin-rbac-API";
import { RoleEditor } from "./role-editor";

export default function RolesPage() {
  const rolesQuery = useRoles();
  const catalogQuery = usePermissionCatalog();
  const zonesQuery = useZones();
  const deleteRole = useDeleteRole();

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);

  const openCreate = () => {
    setEditingRole(null);
    setEditorOpen(true);
  };

  const openEdit = (role: Role) => {
    setEditingRole(role);
    setEditorOpen(true);
  };

  const handleDelete = (role: Role) => {
    if ((role.employeeCount ?? 0) > 0) return;
    if (!window.confirm(`Delete role "${role.name}"?`)) return;
    deleteRole.mutate(role._id);
  };

  const roles = rolesQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Roles &amp; Permissions</h1>
          <p className="text-sm text-muted-foreground">
            Define what each employee can see and do. Super admins bypass all
            permission checks.
          </p>
        </div>
        <PermissionGate perm="roles.create">
          <Button onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" />
            New role
          </Button>
        </PermissionGate>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5" />
            Roles
          </CardTitle>
          <Badge variant="secondary">{roles.length}</Badge>
        </CardHeader>
        <CardContent>
          {rolesQuery.isLoading ? (
            <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading roles...
            </div>
          ) : rolesQuery.isError ? (
            <p className="py-8 text-center text-sm text-red-600">
              Could not load roles.
            </p>
          ) : roles.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No roles yet. Create the first role to start assigning
              permissions.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Employees</TableHead>
                  <TableHead>TOTP</TableHead>
                  <TableHead>Zone access</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {roles.map((role) => (
                  <TableRow key={role._id}>
                    <TableCell>
                      <div className="font-medium">{role.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {role.permissions?.length ?? 0} permissions
                        {role.isSystem ? " · system" : ""}
                      </div>
                    </TableCell>
                    <TableCell>{role.employeeCount ?? 0}</TableCell>
                    <TableCell>
                      <Badge variant={role.requireTotp ? "green" : "outline"}>
                        {role.requireTotp ? "Required" : "Optional"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          role.zoneAccessMode === "GRANTED"
                            ? "outline"
                            : "secondary"
                        }
                      >
                        {role.zoneAccessMode === "GRANTED"
                          ? `${role.zoneGrants?.length ?? 0} grants`
                          : "All zones"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={role.isActive === false ? "red" : "green"}
                      >
                        {role.isActive === false ? "Inactive" : "Active"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <PermissionGate perm="roles.edit">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEdit(role)}
                            title="Edit role"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                        </PermissionGate>
                        <PermissionGate perm="roles.delete">
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={
                              (role.employeeCount ?? 0) > 0 ||
                              deleteRole.isPending
                            }
                            title={
                              (role.employeeCount ?? 0) > 0
                                ? "Reassign employees before deleting"
                                : "Delete role"
                            }
                            onClick={() => handleDelete(role)}
                          >
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </Button>
                        </PermissionGate>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <RoleEditor
        open={editorOpen}
        onOpenChange={setEditorOpen}
        role={editingRole}
        catalog={catalogQuery.data ?? []}
        zones={zonesQuery.data ?? []}
      />
    </div>
  );
}
